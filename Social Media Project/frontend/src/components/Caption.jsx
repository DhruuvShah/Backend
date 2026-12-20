import { useEffect, useState } from "react";

export function Caption({ text }) {
  // Older posts may have inline hashtags. Only separate a trailing group.
  const tags = text.match(/(?:\s+#[\p{L}\p{N}\p{M}_]+)+\s*$/u);
  const body = tags ? text.slice(0, tags.index) : text;
  return (
    <p className="caption">
      {body.split(/(\s+)/).map((word, i) => (
        <span key={i} style={{ animationDelay: Math.min(i * 17, 850) + "ms" }}>
          {word}
        </span>
      ))}
      {tags && (
        <span className="tags" style={{ animationDelay: "450ms" }}>
          {tags[0]
            .trim()
            .split(/\s+/)
            .map((tag, i) => (
              <span key={i}>{tag}</span>
            ))}
        </span>
      )}
    </p>
  );
}

export function Writing() {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(
      () => setElapsed(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="writing">
      <div className="progress">
        <span role="status">
          {elapsed < 3
            ? "Reading your photo"
            : elapsed < 20
              ? "Writing your caption"
              : "Still working on it"}
          <span className="dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </span>
        <time>{elapsed}s</time>
      </div>
      <div className="line" />
      <div className="line" />
      <div className="line" />
    </div>
  );
}
