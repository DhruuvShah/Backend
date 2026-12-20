import Modal from "./Modal";
import { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ListMusic,
  Shuffle,
  Repeat2,
} from "lucide-react";
import Lens from "./Lens";

function time(n) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}

function Cover({ song }) {
  return (
    <img
      className="cover"
      src={song.albumArt || "/lake.webp"}
      onError={(event) => {
        if (event.currentTarget.getAttribute("src") !== "/lake.webp")
          event.currentTarget.src = "/lake.webp";
      }}
      alt=""
      style={{ filter: "hue-rotate(" + (song.color || 0) + "deg)" }}
    />
  );
}

export default function MoodSongs({
  songs,
  startIndex,
  volume,
  setVolume,
  loading,
  queue,
  open,
  close,
  showPlaylist,
}) {
  const audio = useRef();
  const playlist = useRef(null);
  const queueList = useRef(null);
  const [index, setIndex] = useState(startIndex);
  const [playing, setPlaying] = useState(false);
  const [position, seek] = useState(0);
  const [duration, setDuration] = useState(0);
  const initialVolume = useRef(volume);
  const [shuffle, mix] = useState(false);
  const [repeat, loop] = useState(false);
  const [error, setError] = useState(false);
  const song = songs[index];
  const Toggle = playing ? Pause : Play;
  useEffect(() => {
    if (loading) return;
    const list = queue ? queueList.current : playlist.current;
    const row = list?.children[index];
    if (!row) return;
    row.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [index, loading, queue, playing]);
  useEffect(() => {
    const el = audio.current;
    el.volume = initialVolume.current;
    if (showPlaylist && !loading) {
      el.play().catch((e) => {
        if (e.name !== "AbortError")
          setError(
            e.name === "NotAllowedError"
              ? "Press play to start"
              : "Playback failed",
          );
      });
    }
    return () => el.pause();
  }, [showPlaylist, loading]);
  function play(i) {
    const el = audio.current;
    setError(false);
    if (i !== index || el.error) {
      setIndex(i);
      seek(0);
      setDuration(0);
      el.src = songs[i].audio || songs[i].url;
    }
    el.play().catch((e) => {
      if (e.name !== "AbortError") setError("Playback failed");
    });
  }
  function next() {
    const step = shuffle
      ? 1 + Math.floor(Math.random() * (songs.length - 1))
      : 1;
    play((index + step) % songs.length);
  }
  const rows =
    (showPlaylist || queue) &&
    songs.map((s, i) => {
      const active = index === i && playing;
      const Icon = active ? Pause : Play;
      return (
        <button
          className="row"
          key={s._id || i}
          aria-current={index === i}
          data-playing={active}
          aria-label={`${active ? "Pause" : "Play"} ${s.title} by ${s.artist}`}
          onClick={() => {
            if (active) audio.current.pause();
            else play(i);
            if (queue) close();
          }}
        >
          <Cover song={s} />
          <div>
            {s.title || "Untitled"}
            <small>{s.artist || "Unknown artist"}</small>
          </div>
          <Icon size={16} fill="currentColor" />
        </button>
      );
    });
  return (
    <>
      {showPlaylist && (
        <section
          ref={playlist}
          className="playlist"
          aria-label="Mood playlist"
          aria-busy={loading}
        >
          {!loading && rows}
        </section>
      )}
      <footer aria-label="Music player" inert={loading}>
        <Lens />
        <div className="track">
          {loading ? (
            <span className="cover placeholder" />
          ) : (
            <Cover song={song} />
          )}
          <div>
            <strong>
              {loading ? "Loading music…" : song.title || "Untitled"}
            </strong>
            <small role="status">
              {!loading && (error || song.artist || "Unknown artist")}
            </small>
          </div>
        </div>
        <div className="transport">
          <button
            aria-label="Shuffle"
            aria-pressed={shuffle}
            onClick={() => mix(!shuffle)}
          >
            <Shuffle />
          </button>
          <button
            aria-label="Previous"
            onClick={() => {
              if (index === 0 && songs.length === 1)
                audio.current.currentTime = 0;
              play((index + songs.length - 1) % songs.length);
            }}
          >
            <SkipBack fill="currentColor" />
          </button>
          <button
            className="play"
            aria-label={playing ? "Pause" : "Play"}
            onClick={() => (playing ? audio.current.pause() : play(index))}
          >
            <Toggle fill="currentColor" />
          </button>
          <button aria-label="Next" onClick={next}>
            <SkipForward fill="currentColor" />
          </button>
          <button
            aria-label="Repeat track"
            aria-pressed={repeat}
            onClick={() => loop(!repeat)}
          >
            <Repeat2 />
          </button>
        </div>
        <div className="timeline">
          {time(position)}
          <input
            type="range"
            aria-label="Seek"
            min="0"
            max={duration}
            step="0.1"
            value={position}
            style={{ "--progress": (100 * position) / (duration || 1) + "%" }}
            onChange={(e) =>
              seek((audio.current.currentTime = Number(e.target.value)))
            }
          />
          {time(duration)}
        </div>
        <div className="tools">
          <button
            aria-label={volume ? "Mute" : "Unmute"}
            onClick={() => setVolume((audio.current.volume = volume ? 0 : 1))}
          >
            {volume ? <Volume2 /> : <VolumeX />}
          </button>
          <input
            type="range"
            aria-label="Volume"
            min="0"
            max="1"
            step=".01"
            value={volume}
            style={{ "--progress": volume * 100 + "%" }}
            onChange={(e) =>
              setVolume((audio.current.volume = Number(e.target.value)))
            }
          />
          <button aria-label="Open queue" onClick={open}>
            <ListMusic />
          </button>
        </div>
        <audio
          ref={audio}
          preload="metadata"
          src={
            loading
              ? undefined
              : songs[startIndex].audio || songs[startIndex].url
          }
          loop={repeat}
          onLoadedMetadata={(e) => setDuration(e.target.duration || 0)}
          onTimeUpdate={(e) => seek(e.target.currentTime)}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            setPlaying(false);
            setError("Playback failed");
          }}
          onEnded={() => {
            if (shuffle || index < songs.length - 1) next();
            else setPlaying(false);
          }}
        />
      </footer>
      {queue && (
        <Modal close={close}>
          <h2 id="heading">Play queue</h2>
          <div ref={queueList}>{rows}</div>
        </Modal>
      )}
    </>
  );
}
