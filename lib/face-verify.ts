import path from "path";

type FaceApi = typeof import("@vladmandic/face-api");

let faceapi: FaceApi | null = null;
let modelsLoaded = false;

async function ensureModels() {
  if (modelsLoaded && faceapi) return faceapi;

  // Dynamic require to use the Node.js build (CJS, uses @tensorflow/tfjs-node)
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fa: FaceApi = require("@vladmandic/face-api");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const canvas = require("canvas");

  fa.env.monkeyPatch({
    Canvas: canvas.Canvas,
    Image: canvas.Image,
    ImageData: canvas.ImageData,
  });

  const modelPath = path.join(process.cwd(), "public", "models");
  await fa.nets.tinyFaceDetector.loadFromDisk(modelPath);
  await fa.nets.faceLandmark68Net.loadFromDisk(modelPath);
  await fa.nets.faceRecognitionNet.loadFromDisk(modelPath);

  faceapi = fa;
  modelsLoaded = true;
  return fa;
}

export async function verifyFace(
  base64Image: string
): Promise<{ descriptor?: number[]; error?: string }> {
  try {
    const fa = await ensureModels();

    // Strip data URL prefix if present
    const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const canvas = require("canvas");
    const img = await canvas.loadImage(buffer);

    const detection = await fa
      .detectSingleFace(
        img as unknown as HTMLImageElement,
        new fa.TinyFaceDetectorOptions({ inputSize: 416 })
      )
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) {
      return { error: "No face detected in the submitted image." };
    }

    return { descriptor: Array.from(detection.descriptor) };
  } catch (e) {
    console.error("Face verification error:", e);
    return { error: "Failed to process face image." };
  }
}
