import Brand from "./Brand";
import { Caption } from "./Caption";
import { Sparkles, RefreshCw } from "lucide-react";
import { useState, useContext } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
} from "lucide-react";
import { AuthContext } from "../context/auth";

export default function Login({ register = false }) {
  const { authenticate } = useContext(AuthContext);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const credentials = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError("");
    try {
      await authenticate(register ? "register" : "login", credentials);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Cannot reach Stillnote. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }
  const [example, setExample] = useState(0);
  const captions = [
    "Behind every great shot is a cat with a camera.",
    "Golden hour, through a cat’s eyes.",
    "Paws on the shutter. Eyes on the prize.",
  ];
  return (
    <main className="welcome">
      <section className="access">
        <Brand />
        <form onSubmit={submit}>
          <h1>
            {register ? "Create an account" : "Welcome back"}
            <span>.</span>
          </h1>
          <p>
            {register
              ? "Start turning photos into captions."
              : "Sign in to create and save photo captions."}
          </p>
          <label htmlFor="username">Username</label>
          <div className="field">
            <UserRound />
            <input
              id="username"
              name="username"
              autoComplete="username"
              placeholder="Username"
              required
              pattern=".*\S.*"
            />
          </div>
          <label htmlFor="password">Password</label>
          <div className="field">
            <LockKeyhole />
            <input
              id="password"
              type={visible ? "text" : "password"}
              name="password"
              autoComplete={register ? "new-password" : "current-password"}
              placeholder={register ? "At least 8 characters" : "Password"}
              minLength={register ? 8 : 1}
              required
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={pending}>
            {pending ? (
              <>
                <LoaderCircle className="spin" />
                Please wait
              </>
            ) : (
              <>
                {register ? "Create account" : "Sign in"}
                <ArrowRight />
              </>
            )}
          </button>
          <p className="switch">
            {register ? "Already a member?" : "New to Stillnote?"}{" "}
            <Link to={register ? "/login" : "/register"}>
              {register ? "Sign in" : "Create account"}
            </Link>
          </p>
        </form>
      </section>
      <aside className="poster" aria-label="Example caption">
        <img
          src="/miso.svg"
          alt="A black cat taking a picture among flowers at sunset"
        />
        <div className="sample glass">
          <div>
            <small>
              <Sparkles size={15} />
              Sample caption
            </small>
            <div aria-live="polite">
              <Caption key={example} text={captions[example]} />
            </div>
          </div>
          <button
            type="button"
            aria-label="Next sample caption"
            title="Next sample"
            onClick={() => setExample((example + 1) % captions.length)}
          >
            <RefreshCw />
          </button>
        </div>
      </aside>
    </main>
  );
}
