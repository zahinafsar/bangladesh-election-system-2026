import { prisma } from "./prisma";

function euclideanDistance(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, val, i) => sum + (val - b[i]) ** 2, 0));
}

const FACE_MATCH_THRESHOLD = 0.5;

export async function castVote(
  partyId: string,
  faceDescriptor: number[],
  ipAddress?: string
): Promise<{ success: boolean; message: string }> {
  // Use a serializable transaction to prevent race conditions
  // where two identical faces submit simultaneously
  return prisma.$transaction(async (tx) => {
    const existingVotes = await tx.vote.findMany({
      select: { faceDescriptor: true },
    });

    const alreadyVoted = existingVotes.some(
      (vote) => euclideanDistance(vote.faceDescriptor, faceDescriptor) < FACE_MATCH_THRESHOLD
    );

    if (alreadyVoted) {
      return { success: false, message: "You have already voted!" };
    }

    await tx.vote.create({
      data: {
        partyId,
        faceDescriptor,
        ipAddress,
      },
    });

    return { success: true, message: "Vote recorded successfully!" };
  }, {
    isolationLevel: "Serializable",
  });
}

export async function getResults(): Promise<Record<string, number>> {
  const votes = await prisma.vote.groupBy({
    by: ["partyId"],
    _count: { partyId: true },
  });

  const results: Record<string, number> = {};
  for (const v of votes) {
    results[v.partyId] = v._count.partyId;
  }
  return results;
}

export async function getTotalVotes(): Promise<number> {
  return prisma.vote.count();
}

// Rate limiting using atomic upsert to prevent race conditions
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 5; // max 5 requests per minute per IP

export async function checkRateLimit(ipAddress: string): Promise<boolean> {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);

  // Clean old entries periodically (non-blocking, fire and forget)
  prisma.rateLimit.deleteMany({
    where: { updatedAt: { lt: windowStart } },
  }).catch(() => { /* ignore cleanup errors */ });

  // Atomic upsert: create if not exists, increment if exists
  const record = await prisma.rateLimit.upsert({
    where: { id: ipAddress },
    create: { id: ipAddress, count: 1 },
    update: { count: { increment: 1 } },
  });

  // If the record was from a previous window, reset it
  if (record.updatedAt < windowStart) {
    await prisma.rateLimit.update({
      where: { id: ipAddress },
      data: { count: 1 },
    });
    return true;
  }

  return record.count <= RATE_LIMIT_MAX;
}
