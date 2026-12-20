import { useEffect, useRef, useState } from "react";

let models;
const cameraErrors = {
  NotAllowedError: "Camera access is blocked. Allow camera access for this site in your browser, then try again.",
  NotFoundError: "No camera detected. Connect a webcam and try again.",
  NotReadableError: "The camera could not start. Close other apps using your camera and try again.",
};
async function loadDetector() {
  const api = await import("face-api.js");
  models ??= Promise.all(
    [
      api.nets.tinyFaceDetector,
      api.nets.faceLandmark68Net,
      api.nets.faceExpressionNet,
    ].map((net) => net.loadFromUri("/models")),
  ).catch((error) => {
    models = null;
    throw error;
  });
  await models;
  return api;
}

export default function FacialExpression({ choose }) {
  const video = useRef();
  const [message, setMessage] = useState("Allow camera access to begin.");
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const onResult = useRef(choose);
  useEffect(() => {
    let stream,
      stopped = false,
      timer;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    async function scan() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 480 },
        });
        if (stopped) return stop();
        video.current.srcObject = stream;
        setMessage("Preparing the scanner…");
        await video.current.play();
        const api = await loadDetector();
        for (let i = 0; i < 16 && !stopped; i++) {
          setMessage(
            i < 3
              ? "Center your face in the frame."
              : "Looking for a face. Try brighter light.",
          );
          await new Promise((resolve) => {
            timer = setTimeout(resolve, 400);
          });
          if (stopped) return;
          const result = await api
            .detectSingleFace(video.current, new api.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceExpressions();
          if (stopped) return;
          if (result) {
            const [name, score] = Object.entries(result.expressions).sort(
              (a, b) => b[1] - a[1],
            )[0];
            stop();
            onResult.current(name, Math.round(score * 100));
            return;
          }
        }
        if (!stopped) setMessage("No face found. Try again in brighter light.");
      } catch (error) {
        if (!stopped) {
          if (stream) {
            console.error("Expression scanner failed", error.name, error.message);
            setMessage("The expression scanner could not start. Reload the page and try again.");
          } else {
            setMessage(cameraErrors[error.name] ?? "Camera unavailable. Open this page in a browser with camera support.");
          }
        }
      }
      stop();
      if (!stopped) setFailed(true);
    }
    // Cancel the initial development-mode effect before it requests a second stream.
    timer = setTimeout(scan, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
      stop();
    };
  }, [attempt]);
  return (
    <>
      <h2 id="heading">Mood scan</h2>
      <video ref={video} muted playsInline hidden={failed} />
      <p role="status">{message}</p>
      {failed && (
        <button
          className="scan"
          onClick={() => {
            setFailed(false);
            retry(attempt + 1);
          }}
        >
          Try again
        </button>
      )}
      <p>Processed on your device. Your video stays private.</p>
    </>
  );
}
