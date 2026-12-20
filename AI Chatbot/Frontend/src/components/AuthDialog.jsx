import { useState, useRef, useLayoutEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { actions as a } from "../store/chatSlice.js";
import { api, start } from "../services/chat.js";

export default function AuthDialog({ onSuccess }) {
  const mode = useSelector(s => s.chat.auth);
  const signup = mode === "register";
  const dispatch = useDispatch();
  const dialog = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    setError("");
    if (!mode) return;
    const el = dialog.current;
    if (!el.open) el.showModal();
    el.querySelector(signup ? '[name="firstName"]' : '[name="email"]').focus();
  }, [mode]);
  async function submit(event) {
    event.preventDefault();
    const { firstName, lastName, email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      const { user } = await api("auth/" + mode, { email, password, fullName: { firstName, lastName } });
      dialog.current.close();
      onSuccess();
      await dispatch(start(user));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} onClose={() => {
    dialog.current.querySelector("form").reset();
    dispatch(a.authMode(null));
  }}>
    <button id="dismiss" onClick={() => dialog.current.close()} className="icon" aria-label="Close">×</button>
    <svg className="mark"><use href="#bloom"/></svg>
    <h1 id="heading">{signup ? "Create your account" : "Welcome back"}</h1>
    <form id="auth" onSubmit={submit}>
      <fieldset id="names" disabled={!signup} hidden={!signup}>
        <input name="firstName" placeholder="First name" aria-label="First name" autoComplete="given-name" required maxLength="60"/>
        <input name="lastName" placeholder="Last name" aria-label="Last name" autoComplete="family-name" required maxLength="60"/>
      </fieldset>
      <input name="email" type="email" placeholder="Email address" aria-label="Email address" required autoComplete="username"/>
      <input name="password" type="password" placeholder="Password (8+ characters)" aria-label="Password" required minLength="8" maxLength="72" autoComplete={signup ? "new-password" : "current-password"}/>
      <div id="error" role="alert">{error}</div>
      <button id="submit" disabled={busy}>{signup ? "Create account" : "Sign in"}</button>
    </form>
    <button id="switch" disabled={busy} onClick={() => dispatch(a.authMode(signup ? "login" : "register"))}>{signup ? "Already registered? Sign in" : "Create an account"}</button>
  </dialog>;
}
