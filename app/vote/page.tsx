"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import Image from "next/image";
import { parties } from "@/lib/parties";

type FaceApi = typeof import("@vladmandic/face-api");

type VerificationState =
  | "loading"
  | "camera"
  | "detecting"
  | "blink"
  | "turn_left"
  | "smile"
  | "processing"
  | "submitting"
  | "success"
  | "already_voted"
  | "error";

const STEPS: { state: VerificationState; label: string; labelBn: string }[] = [
  { state: "detecting", label: "Detect Face", labelBn: "মুখ শনাক্ত" },
  { state: "blink", label: "Blink Eyes", labelBn: "চোখ পিটপিট" },
  { state: "turn_left", label: "Turn Head", labelBn: "মাথা ঘোরান" },
  { state: "smile", label: "Smile", labelBn: "হাসুন" },
];

function VotePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const partyId = searchParams.get("party");
  const party = parties.find((p) => p.id === partyId);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceapiRef = useRef<FaceApi | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [state, setState] = useState<VerificationState>("loading");
  const [message, setMessage] = useState("Loading face detection models...");
  const [blinkCount, setBlinkCount] = useState(0);
  const [, setHeadTurnDetected] = useState(false);
  const [, setSmileDetected] = useState(false);
  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const eyeClosedRef = useRef(false);
  const blinkCountRef = useRef(0);
  const headBaseRef = useRef<number | null>(null);
  const headTurnRef = useRef(false);
  const smileRef = useRef(false);

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  // Capture snapshot from video to base64 JPEG
  const captureSnapshot = useCallback(() => {
    const video = videoRef.current;
    if (!video) return null;
    const offscreen = document.createElement("canvas");
    offscreen.width = video.videoWidth;
    offscreen.height = video.videoHeight;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0);
    return offscreen.toDataURL("image/jpeg", 0.8);
  }, []);

  // Load models — skip faceRecognitionNet (descriptor computed server-side)
  useEffect(() => {
    if (!party) return;

    let cancelled = false;

    async function loadModels() {
      const faceapi = await import("@vladmandic/face-api");
      if (cancelled) return;
      faceapiRef.current = faceapi;

      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
        faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
        faceapi.nets.faceExpressionNet.loadFromUri("/models"),
      ]);

      if (cancelled) return;
      setState("camera");
      setMessage("Starting camera...");
    }

    loadModels().catch(() => {
      if (!cancelled) {
        setState("error");
        setErrorMsg("Failed to load face detection models.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [party]);

  // Start camera
  useEffect(() => {
    if (state !== "camera") return;

    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setState("detecting");
        setMessage("Position your face in the frame");
      } catch {
        if (!cancelled) {
          setState("error");
          setErrorMsg(
            "Camera access denied. Please allow camera access and refresh.",
          );
        }
      }
    }

    startCamera();

    return () => {
      cancelled = true;
    };
  }, [state]);

  // Face detection loop — throttled to ~7fps, staged pipeline
  useEffect(() => {
    if (
      !["detecting", "blink", "turn_left", "smile"].includes(state) ||
      !faceapiRef.current
    )
      return;

    const faceapi = faceapiRef.current;
    const video = videoRef.current;
    if (!video) return;

    let running = true;
    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224 });

    async function detect() {
      if (!running || !video) return;

      try {
        if (state === "smile") {
          // Smile step: need landmarks + expressions
          const result = await faceapi
            .detectSingleFace(video, options)
            .withFaceLandmarks()
            .withFaceExpressions();

          if (!running) return;

          if (!result) {
            scheduleNext();
            return;
          }

          const happy = result.expressions.happy;
          if (happy > 0.7 && !smileRef.current) {
            smileRef.current = true;
            setSmileDetected(true);
            // Capture snapshot for server-side verification
            const snapshot = captureSnapshot();
            setFaceImage(snapshot);
            setState("processing");
            setMessage("All checks passed! Processing your vote...");
          }
        } else {
          // Detecting / blink / turn_left: only need landmarks
          const result = await faceapi
            .detectSingleFace(video, options)
            .withFaceLandmarks();

          if (!running) return;

          if (!result) {
            if (state === "detecting") {
              setMessage("No face detected — please look at the camera");
            }
            scheduleNext();
            return;
          }

          const landmarks = result.landmarks;

          // Draw detection box only (skip landmarks for perf)
          const canvas = canvasRef.current;
          if (canvas && video) {
            const displaySize = {
              width: video.videoWidth,
              height: video.videoHeight,
            };
            faceapi.matchDimensions(canvas, displaySize);
            const resized = faceapi.resizeResults(result, displaySize);
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              faceapi.draw.drawDetections(canvas, resized);
            }
          }

          if (state === "detecting") {
            setState("blink");
            setMessage("Face detected! Now please BLINK your eyes 👁️");
            blinkCountRef.current = 0;
            setBlinkCount(0);
          }

          if (state === "blink") {
            const leftEye = landmarks.getLeftEye();
            const rightEye = landmarks.getRightEye();
            const leftEAR = getEAR(leftEye);
            const rightEAR = getEAR(rightEye);
            const avgEAR = (leftEAR + rightEAR) / 2;

            if (avgEAR < 0.25 && !eyeClosedRef.current) {
              eyeClosedRef.current = true;
            } else if (avgEAR > 0.26 && eyeClosedRef.current) {
              eyeClosedRef.current = false;
              blinkCountRef.current += 1;
              setBlinkCount(blinkCountRef.current);

              if (blinkCountRef.current >= 1) {
                setState("turn_left");
                setMessage("Blink verified! Now TURN your head to the LEFT ←");
                headBaseRef.current = null;
                headTurnRef.current = false;
              }
            }
          }

          if (state === "turn_left") {
            const nose = landmarks.getNose();
            const noseX = nose[0].x;

            if (headBaseRef.current === null) {
              headBaseRef.current = noseX;
            } else {
              const delta = noseX - headBaseRef.current;
              if (delta > 30 && !headTurnRef.current) {
                headTurnRef.current = true;
                setHeadTurnDetected(true);
                setState("smile");
                setMessage("Head turn verified! Now please SMILE 😊");
                smileRef.current = false;
              }
            }
          }
        }
      } catch {
        // Detection can occasionally throw on bad frames — ignore and retry
      }

      scheduleNext();
    }

    function scheduleNext() {
      if (running) {
        timerRef.current = setTimeout(detect, 150);
      }
    }

    timerRef.current = setTimeout(detect, 150);

    return () => {
      running = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [state, captureSnapshot]);

  // Submit vote — triggered when faceImage is set after liveness passes
  const submittingRef = useRef(false);
  useEffect(() => {
    if (!faceImage || !partyId || submittingRef.current) return;
    submittingRef.current = true;

    setState("submitting");
    stopCamera();

    async function submit() {
      try {
        const res = await fetch("/api/vote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ partyId, faceImage }),
        });
        const data = await res.json();

        if (res.ok) {
          setState("success");
          setMessage("Your vote has been recorded!");
        } else if (data.alreadyVoted) {
          setState("already_voted");
          setMessage("You have already voted!");
        } else {
          setState("error");
          setErrorMsg(data.error || "Failed to submit vote.");
        }
      } catch {
        setState("error");
        setErrorMsg("Network error. Please try again.");
      }
    }

    submit();
  }, [faceImage, partyId, stopCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  if (!party) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <p className="mb-4 text-xl text-gray-600">No party selected</p>
          <a href="/" className="text-bd-green underline">
            Go back to select a party
          </a>
        </div>
      </div>
    );
  }

  const currentStep = STEPS.findIndex((s) => s.state === state);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {/* Selected party banner */}
      <div className="mb-6 flex items-center gap-3 rounded-xl border border-bd-green/20 bg-bd-green/5 p-4">
        <Image
          src={party.symbol}
          alt={party.name}
          width={32}
          height={32}
          className="h-8 w-8 object-contain"
        />
        <div>
          <p className="text-sm text-gray-500">Voting for</p>
          <p className="font-bold text-bd-green">{party.name}</p>
        </div>
      </div>

      {/* Progress steps — full width */}
      <div className="mb-6">
        <div className="flex w-full items-center">
          {STEPS.map((step, i) => {
            const completed =
              currentStep > i ||
              ["success", "submitting", "processing"].includes(state);
            const active = currentStep === i;
            const notLastStep = i < STEPS.length - 1;
            return (
              <div
                key={step.state}
                className={`flex items-center ${notLastStep ? "flex-1" : ""}`}
              >
                {/* Circle */}
                <div className="flex shrink-0 flex-col items-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all ${
                      completed
                        ? "bg-bd-green text-white shadow-sm"
                        : active
                          ? "animate-pulse-glow bg-bd-green text-white shadow-md"
                          : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {completed ? "✓" : i + 1}
                  </div>
                  <p
                    className={`mt-1.5 w-max text-center text-xs ${
                      completed
                        ? "font-medium text-bd-green"
                        : active
                          ? "font-semibold text-bd-green"
                          : "text-gray-400"
                    }`}
                  >
                    {step.label}
                  </p>
                </div>
                {/* Connector line */}
                {notLastStep && (
                  <div className="relative mx-1 h-0.5 flex-1 overflow-hidden rounded-full bg-gray-200 sm:mx-2">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-bd-green transition-all duration-500"
                      style={{ width: completed ? "100%" : "0%" }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Camera view */}
      {!["success", "already_voted", "error", "submitting"].includes(state) && (
        <div className="relative mx-auto mb-6 overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} className="h-auto w-full" playsInline muted />
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute left-0 top-0 h-full w-full"
            style={{ transform: "scaleX(-1)" }}
          />
          {/* Overlay message */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4">
            <p className="text-center text-lg font-semibold text-white">
              {message}
            </p>
            {state === "blink" && (
              <p className="mt-1 text-center text-sm text-green-300">
                Blinks detected: {blinkCount}/1
              </p>
            )}
          </div>
          {state === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
              <div className="text-center">
                <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
                <p className="text-white">{message}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Submitting state */}
      {state === "submitting" && (
        <div className="animate-fade-in rounded-2xl border-2 border-gray-200 bg-white p-10 text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-bd-green border-t-transparent" />
          <h3 className="mb-2 text-xl font-bold text-gray-800">
            Submitting Your Vote
          </h3>
          <p className="text-gray-500">
            Verifying face and recording your vote securely...
          </p>
          <p className="mt-1 text-sm text-gray-400">
            আপনার ভোট জমা দেওয়া হচ্ছে...
          </p>
        </div>
      )}

      {/* Success state */}
      {state === "success" && (
        <div className="animate-fade-in space-y-4">
          <div className="rounded-2xl border-2 border-bd-green bg-gradient-to-b from-bd-green/10 to-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-bd-green/10">
              <span className="text-5xl">✅</span>
            </div>
            <h3 className="mb-1 text-2xl font-bold text-bd-green">
              Vote Recorded Successfully!
            </h3>
            <p className="mb-1 text-sm text-gray-400">
              ভোট সফলভাবে গৃহীত হয়েছে
            </p>
          </div>

          {/* Vote receipt */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Vote Receipt
            </p>
            <div className="flex items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl p-2"
                style={{ backgroundColor: party.color + "15" }}
              >
                <Image
                  src={party.symbol}
                  alt={party.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 object-contain"
                />
              </div>
              <div>
                <p className="font-bold text-gray-800">{party.name}</p>
                <p className="text-sm text-gray-500">{party.nameBn}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-400">
              <span>🔒</span>
              <span>
                Your identity has been verified. No personal data is stored.
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => router.push("/results")}
              className="rounded-full bg-bd-green px-8 py-3 font-semibold text-white shadow-sm hover:bg-bd-green-light"
            >
              View Live Results
            </button>
            <a
              href="/"
              className="rounded-full border-2 border-gray-200 px-8 py-3 font-semibold text-gray-600 hover:bg-gray-50"
            >
              Back to Home
            </a>
          </div>
        </div>
      )}

      {/* Already voted state */}
      {state === "already_voted" && (
        <div className="animate-fade-in space-y-4">
          <div className="rounded-2xl border-2 border-bd-red bg-gradient-to-b from-bd-red/10 to-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-bd-red/10">
              <span className="text-5xl">🚫</span>
            </div>
            <h3 className="mb-1 text-2xl font-bold text-bd-red">
              Already Voted
            </h3>
            <p className="text-gray-600">
              This face has already been used to cast a vote.
            </p>
            <p className="mt-1 text-sm text-gray-400">
              আপনি ইতিমধ্যে ভোট দিয়েছেন
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="font-semibold text-amber-800">
              Why am I seeing this?
            </p>
            <p className="mt-1 text-amber-700">
              Our facial recognition system detected that a vote has already
              been submitted with your face. Each person can only vote once to
              ensure election integrity.
            </p>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button
              onClick={() => router.push("/results")}
              className="rounded-full bg-bd-red px-8 py-3 font-semibold text-white shadow-sm hover:opacity-90"
            >
              View Results
            </button>
            <a
              href="/"
              className="rounded-full border-2 border-gray-200 px-8 py-3 font-semibold text-gray-600 hover:bg-gray-50"
            >
              Back to Home
            </a>
          </div>
        </div>
      )}

      {/* Error state */}
      {state === "error" && (
        <div className="animate-fade-in space-y-4">
          <div className="rounded-2xl border-2 border-red-200 bg-gradient-to-b from-red-50 to-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
              <span className="text-5xl">⚠️</span>
            </div>
            <h3 className="mb-2 text-2xl font-bold text-red-600">
              Something Went Wrong
            </h3>
            <p className="text-gray-600">{errorMsg}</p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
            <p className="font-semibold text-gray-700">What can you do?</p>
            <ul className="mt-2 space-y-1 text-gray-500">
              <li>- Make sure your camera is working and well-lit</li>
              <li>- Position your face clearly in the frame</li>
              <li>- Check your internet connection</li>
              <li>- Try refreshing the page</li>
            </ul>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <a
              href={`/vote?party=${partyId}`}
              className="rounded-full bg-bd-green px-8 py-3 font-semibold text-white shadow-sm hover:bg-bd-green-light"
            >
              Try Again
            </a>
            <a
              href="/"
              className="rounded-full border-2 border-gray-200 px-8 py-3 font-semibold text-gray-600 hover:bg-gray-50"
            >
              Back to Home
            </a>
          </div>
        </div>
      )}

      {/* Info box */}
      {!["success", "already_voted", "error", "submitting"].includes(state) && (
        <div className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
          <p className="mb-1 font-semibold text-gray-700">
            🔒 Secure Verification
          </p>
          <p>
            We verify your identity through facial liveness detection. Your face
            data is used only to ensure one vote per person and is not stored as
            an image.
          </p>
        </div>
      )}
    </div>
  );
}

// Eye Aspect Ratio calculation for blink detection
function getEAR(eye: { x: number; y: number }[]): number {
  const v1 = dist(eye[1], eye[5]);
  const v2 = dist(eye[2], eye[4]);
  const h = dist(eye[0], eye[3]);
  return (v1 + v2) / (2 * h);
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

export default function VotePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-bd-green border-t-transparent" />
        </div>
      }
    >
      <VotePageContent />
    </Suspense>
  );
}
