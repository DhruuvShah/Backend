import { useState, useEffect } from "react";
import {
  AudioLines,
  CircleHelp,
  Sun,
  Moon,
  ScanFace,
  Sparkle,
  Music2,
  Music,
} from "lucide-react";
import Modal from "./components/Modal";
import FacialExpression from "./components/FacialExpression";
import MoodSongs from "./components/MoodSongs";

const moods = [
  ["happy", "#ffdb74", "M7 13Q12 21 17 13"],
  ["sad", "#8acfff", "M7 17Q12 10 17 17"],
  ["angry", "#ff9288", "M7 17Q12 12 17 17M6 7l4 2m4 0 4-2"],
  ["surprised", "#e6afff", "M12 13a2 2 0 1 0 .01 0"],
  ["neutral", "#9cf4d4", "M8 15h8"],
  ["fearful", "#ffb5d4", "M8 16q4-6 8 0zM6 8l3-2m6 0 3 2"],
  ["disgusted", "#c1ee82", "M7 15q2-2 5 0t5 0M6 8h4m4 0h4"],
];
const tracks = [
  "Violet Hour",
  "Sunlit Steps",
  "After the Rain",
  "Static Rush",
  "Prism",
  "Quiet Shores",
  "New Leaves",
].map((title, i) => ({
  title,
  artist: "Moody Sessions",
  audio: "/mix" + i + ".mp3",
  color: i * 47,
}));

export default function App() {
  const [day, setDay] = useState(() => localStorage.theme === "light");
  const [modal, setModal] = useState("");
  const [selection, select] = useState(null);
  const [songs, setSongs] = useState(tracks);
  const [startIndex, setStartIndex] = useState(0);
  const [volume, setVolume] = useState(1);
  const [loading, setLoading] = useState(true);
  const mood = selection?.mood;

  function choose(value, confidence) {
    setModal("");
    select({ mood: value, confidence });
    setLoading(true);
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    let current = true;
    async function load() {
      let list = tracks;
      try {
        const base = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
        const response = await fetch(
          base + "/songs?mood=" + (selection?.mood ?? "neutral"),
          {
            signal: controller.signal,
          },
        );
        if (!response.ok) throw Error();
        const matches = (await response.json()).songs.filter(
          (s) => s.audio || s.url,
        );
        if (matches.length) list = matches;
      } catch {
        // The local sessions keep playback available offline.
      } finally {
        clearTimeout(timer);
        if (current) {
          setStartIndex(Math.floor(Math.random() * list.length));
          setSongs(list);
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      current = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [selection]);

  const close = () => setModal("");
  return (
    <div className={`app${day ? " day" : ""}${mood ? " selected" : ""}`}>
      <header>
        <button
          className="brand"
          aria-label="MoodyPlayer home"
          onClick={() => {
            if (!selection) return;
            select(null);
            setLoading(true);
          }}
        >
          <AudioLines size={34} strokeWidth={2.8} />
          MoodyPlayer
        </button>
        <button
          className="glass help"
          aria-label="How it works"
          onClick={() => setModal("help")}
        >
          <CircleHelp size={18} />
          <span>How it works</span>
        </button>
        <button
          className="glass theme"
          aria-label={day ? "Night mode" : "Day mode"}
          onClick={() => {
            localStorage.theme = day ? "dark" : "light";
            setDay(!day);
          }}
        >
          {day ? <Moon /> : <Sun />}
        </button>
      </header>
      <main>
        <div className="mascot" aria-hidden="true">
          <Music />
          <Sparkle />
          <Music2 />
          <Sparkle />
          <img src="/moody.webp" alt="" />
        </div>
        <h1 aria-live="polite">
          {mood
            ? "Your mood is " + mood[0].toUpperCase() + mood.slice(1)
            : "How are you feeling?"}
        </h1>
        <p role="status">
          {loading && mood
            ? "Finding your music…"
            : mood
              ? (selection.confidence
                  ? "Expression match " + selection.confidence + "% · "
                  : "") +
                (songs[0].audio?.startsWith("/mix")
                  ? "Library unavailable · Showing Moody Sessions"
                  : songs.length +
                    (songs.length === 1 ? " song" : " songs") +
                    " matched to your mood")
              : "Scan your face or choose a mood to find your music."}
        </p>
        <button className="scan" onClick={() => setModal("scan")}>
          <ScanFace size={24} />
          {selection?.confidence ? "Scan again" : "Scan my mood"}
        </button>
        <div className="divider">or choose manually</div>
        <div className="moods" role="group" aria-label="Choose a mood">
          {moods.map(([name, color, path]) => (
            <button
              className="glass"
              key={name}
              aria-pressed={mood === name}
              onClick={() => choose(name)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke={color}
                strokeWidth="1.85"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d={"M8.5 10.5v.35M15.5 10.5v.35" + path} />
              </svg>
              {name}
            </button>
          ))}
        </div>
      </main>
      <MoodSongs
        key={loading ? "loading" : mood || "start"}
        songs={songs}
        startIndex={loading ? 0 : startIndex}
        volume={volume}
        setVolume={setVolume}
        showPlaylist={Boolean(mood)}
        loading={loading}
        open={() => setModal("queue")}
        queue={modal === "queue"}
        close={close}
      />
      {modal === "scan" && (
        <Modal close={close}>
          <FacialExpression choose={choose} />
        </Modal>
      )}
      {modal === "help" && (
        <Modal close={close}>
          <h2 id="heading">How it works</h2>
          <p>
            Choose a mood or scan your face. The scan estimates your expression
            on this device. Camera images stay here, and the camera stops after
            the scan.
          </p>
          <p>
            Only the mood label goes to the music server. If no songs are
            available, you’ll hear our built-in Moody Sessions.
          </p>
          <p>
            A random song starts when your mood is matched. Pick another track
            or change your mood anytime.
          </p>
        </Modal>
      )}
    </div>
  );
}
