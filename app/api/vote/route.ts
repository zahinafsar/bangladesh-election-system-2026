import { NextRequest, NextResponse } from "next/server";
import { castVote, checkRateLimit, getResults, getTotalVotes } from "@/lib/db";
import { parties } from "@/lib/parties";
import { verifyFace } from "@/lib/face-verify";

// Max image size: 2MB base64 (~1.5MB raw image)
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

// Valid data URL prefix for images
const BASE64_IMAGE_PREFIX = /^data:image\/(jpeg|png|webp);base64,/;

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);

    // Rate limit check (before parsing body to save resources)
    const allowed = await checkRateLimit(ip);
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    // Validate content type
    const contentType = request.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      return NextResponse.json(
        { error: "Invalid content type" },
        { status: 400 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body" },
        { status: 400 }
      );
    }

    const { partyId, faceImage } = body as Record<string, unknown>;

    // Validate partyId
    if (typeof partyId !== "string" || !parties.find((p) => p.id === partyId)) {
      return NextResponse.json({ error: "Invalid party" }, { status: 400 });
    }

    // Validate faceImage type and size
    if (typeof faceImage !== "string" || faceImage.length < 100) {
      return NextResponse.json(
        { error: "Invalid face image" },
        { status: 400 }
      );
    }

    if (faceImage.length > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "Image too large" },
        { status: 400 }
      );
    }

    // Validate base64 format (must be a proper data URL)
    if (!BASE64_IMAGE_PREFIX.test(faceImage)) {
      return NextResponse.json(
        { error: "Invalid image format" },
        { status: 400 }
      );
    }

    // Server-side face detection — extracts descriptor from the actual image
    const { descriptor, error } = await verifyFace(faceImage);

    if (error || !descriptor) {
      return NextResponse.json(
        { error: error || "Face verification failed" },
        { status: 400 }
      );
    }

    // Cast vote with serializable transaction (prevents race conditions)
    const result = await castVote(partyId, descriptor, ip);

    if (!result.success) {
      return NextResponse.json(
        { error: result.message, alreadyVoted: true },
        { status: 409 }
      );
    }

    return NextResponse.json({ message: result.message });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const [results, totalVotes] = await Promise.all([
    getResults(),
    getTotalVotes(),
  ]);

  return NextResponse.json(
    { results, totalVotes },
    {
      headers: {
        "Cache-Control": "public, s-maxage=5, stale-while-revalidate=10",
      },
    }
  );
}
