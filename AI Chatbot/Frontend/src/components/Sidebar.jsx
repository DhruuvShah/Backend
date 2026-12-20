import { useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { actions as a } from "../store/chatSlice.js";
import { api } from "../services/chat.js";

export default function Sidebar({ open, close, select }) {
  const dispatch = useDispatch();
  const search = useRef(null);
  const { user, chats, filter, current } = useSelector(s => s.chat);
  const query = filter.trim().toLowerCase();
  const visible = chats.filter(chat => chat.title.toLowerCase().includes(query));
  async function session() {
    if (!user) return dispatch(a.authMode("login"));
    try {
      await api("auth/logout", {});
      location.reload();
    } catch { dispatch(a.notice("Sign out failed. Try again.")); }
  }
  return <>
    <button id="shade" onClick={close} aria-label="Close sidebar"></button>
  <aside id="sidebar" inert={!open}>
    <div className="row brand"><svg className="mark"><use href="#bloom"/></svg>Echo
      <button className="icon end" id="closeSide" onClick={close} aria-label="Hide sidebar"><svg><use href="#panel"/></svg></button>
    </div>
    <button id="newChat" onClick={() => select(null)} className="row"><svg><use href="#plus"/></svg>New chat</button>
    <div className="row search" role="search">
      <label htmlFor="filter" className="row">
        <svg aria-hidden="true"><use href="#search"/></svg>
        <input id="filter" ref={search} value={filter} type="search" autoComplete="off"
          onChange={e => dispatch(a.filter(e.target.value))}
          placeholder="Search chats" aria-label="Search chats" aria-controls="history"/>
      </label>
      {filter && <button type="button" className="icon" aria-label="Clear search" onClick={() => {
        dispatch(a.filter(""));
        search.current.focus();
      }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button>}
    </div>
    <h2>Recent chats</h2>
    <nav id="history" aria-label="Chat history">
      {visible.map(chat => {
        const active = current?._id === chat._id;
        return <button key={chat._id} title={chat.title} className={active ? "active" : ""}
          aria-current={active || undefined} onClick={() => select(chat)}>{chat.title}</button>;
      })}
      {!visible.length && <p>{!user ? "Sign in to save your chats." : query ? "No matching chats." : "Your chats will appear here."}</p>}
    </nav>
    <div className="row profile"><b id="avatar">{user?.fullName.firstName[0].toUpperCase() || "G"}</b><span id="name">{user?.fullName.firstName || "Guest"}</span><button className="end" id="session" onClick={session}>{user ? "Sign out" : "Sign in"}</button></div>
  </aside>
  </>;
}
