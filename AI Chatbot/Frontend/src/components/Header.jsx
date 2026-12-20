import { useDispatch, useSelector } from "react-redux";
import { actions as a } from "../store/chatSlice.js";

export default function Header({ open, show, dark, toggle, select }) {
  const dispatch = useDispatch();
  const { user, current } = useSelector(s => s.chat);
  return <header className="row">
      <button className="icon" id="openSide" onClick={show} aria-expanded={open} aria-label="Show sidebar" aria-controls="sidebar"><svg><use href="#panel"/></svg></button>
      <strong id="title">{current?.title || "Echo"}</strong>
      <button id="theme" className="end" aria-label="Dark mode" role="switch" aria-checked={dark} onClick={toggle}>
        <span className="track"><svg><use href="#day"/></svg><svg><use href="#moon"/></svg></span>
        <span className="lens" aria-hidden="true"></span>
      </button>
      <button id="account" hidden={!!user} onClick={() => dispatch(a.authMode("register"))}>Sign up</button>
      <button id="fresh" className="icon" aria-label="New chat" hidden={!user} onClick={() => select(null)}><svg><use href="#plus"/></svg></button>
    </header>;
}
