import { useContext } from "react";
import Brand from "./Brand";
import { Caption, Writing } from "./Caption";
import { AuthContext } from "../context/auth";
import { useEffect, useState, useRef } from "react";
import {
  ImagePlus,
  Sparkles,
  Copy,
  Trash2,
  LogOut,
  PenLine,
  RefreshCw,
  History,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Caption copied");
  } catch {
    toast.error("Select the text to copy it manually.");
  }
}

export default function Home() {
  const [library, setLibrary] = useState(false);
  const { user, logout } = useContext(AuthContext);
  const [file, setFile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState("Loading captions…");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef(null);
  const image = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/posts", { signal: controller.signal })
      .then(({ data }) => {
        setPosts((current) => [
          ...current,
          ...data.filter((p) => !current.some((c) => c._id === p._id)),
        ]);
        setHistory("");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setHistory("Could not load history. Refresh to try again.");
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function select(next) {
    if (loading) return;
    setResult(null);
    setError("");
    if (
      next &&
      (!["image/jpeg", "image/png", "image/webp"].includes(next.type) ||
        next.size > 5242880)
    ) {
      setFile(null);
      setError("Choose a JPG, PNG or WebP up to 5 MB.");
      return;
    }
    setFile(next);
  }
  async function generate() {
    setLoading(true);
    setError("");
    const body = new FormData();
    body.append("image", file);
    try {
      const {
        data: { post },
      } = await api.post("/posts", body);
      setResult(post);
      setPosts((current) => [
        post,
        ...current.filter((p) => p._id !== post._id),
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not generate a caption. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  async function remove(id) {
    if (!window.confirm("Delete this caption from history?")) return;
    try {
      await api.delete("/posts/" + id);
      setPosts((current) => current.filter((p) => p._id !== id));
      setResult((current) => (current?._id === id ? null : current));
    } catch {
      toast.error("Could not delete caption.");
    }
  }
  return (
    <div className="studio">
      <header>
        <Brand />
        <nav aria-label="Workspace">
          <button aria-pressed={!library} onClick={() => setLibrary(false)}>
            <PenLine />
            Create
          </button>
          <button aria-pressed={library} onClick={() => setLibrary(true)}>
            <History />
            History
          </button>
        </nav>
        <button
          className="account"
          onClick={logout}
          title="Sign out"
          aria-label="Sign out"
        >
          <span>{user.username}</span>
          <LogOut />
        </button>
      </header>
      <main hidden={library}>
        <h1>
          Caption studio<span>.</span>
        </h1>
        <div className="desk">
          <div className="photo">
            <input
              hidden
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                if (e.target.files.length) select(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <button
              className={"drop " + (drag ? "active" : "")}
              disabled={loading}
              aria-label="Choose photo"
              onClick={() => input.current.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                select(e.dataTransfer.files[0]);
              }}
            >
              {file ? (
                <img
                  ref={image}
                  alt="Selected photo"
                  onError={() => {
                    select(null);
                    setError("This image could not be read.");
                  }}
                />
              ) : (
                <>
                  <div className="prints">
                    <img src="/miso.svg" alt="" />
                    <ImagePlus />
                  </div>
                  <strong>Drop a photo or browse</strong>
                  <small>JPG, PNG or WebP · 5 MB max</small>
                </>
              )}
            </button>
            {file && (
              <button
                className="clear"
                disabled={loading}
                aria-label="Clear photo"
                onClick={() => select(null)}
              >
                <X />
              </button>
            )}
          </div>
          <section className="paper">
            <small>
              <Sparkles />
              Your caption
            </small>
            <div className="output" aria-live="polite">
              {loading ? (
                <Writing />
              ) : result ? (
                <Caption key={result._id} text={result.caption} />
              ) : (
                <p className="placeholder">Add a photo to get started.</p>
              )}
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              <button
                className="primary"
                disabled={!file || loading}
                onClick={generate}
              >
                {loading ? (
                  <>
                    <RefreshCw className="spin" />
                    Generating…
                  </>
                ) : result ? (
                  <>
                    <RefreshCw />
                    Regenerate
                  </>
                ) : (
                  <>
                    <Sparkles />
                    Generate caption
                  </>
                )}
              </button>
              {result && !loading && (
                <button className="copy" onClick={() => copy(result.caption)}>
                  <Copy />
                  Copy
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
      <main className="library" hidden={!library}>
        <h1>
          History<span>.</span>
        </h1>
        <div className="archive">
          {history ? (
            <p role="status">{history}</p>
          ) : (
            !posts.length && (
              <div className="empty">
                <History size={32} />
                Your saved captions will appear here.
              </div>
            )
          )}
          {posts.map((post) => (
            <article key={post._id}>
              <img src={post.image} alt="" loading="lazy" />
              <Caption text={post.caption}/>
              <button
                aria-label="Copy caption"
                onClick={() => copy(post.caption)}
              >
                <Copy />
              </button>
              <button
                aria-label="Delete caption"
                onClick={() => remove(post._id)}
              >
                <Trash2 />
              </button>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
