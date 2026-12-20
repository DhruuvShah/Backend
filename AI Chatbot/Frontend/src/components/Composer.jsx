import { useState, useRef, useLayoutEffect, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { actions as a } from "../store/chatSlice.js";
import { send, stop } from "../services/chat.js";
import { submitOnEnter } from "./keyboard.js";
import { reveal } from "./motion.js";

export default function Composer({ input }) {
  const dispatch = useDispatch();
  const { draft, loading, notice, view, messages } = useSelector(s => s.chat);
  const pending = useSelector(s => !!s.chat.turn);
  const stopping = useSelector(s => !!s.chat.turn?.stopping);
  const [expanded, setExpanded] = useState(false);
  const dock = useRef(null);
  const hidden = messages.length > 0;
  const label = expanded ? "Collapse editor" : "Expand editor";
  useLayoutEffect(() => {
    const el = input.current;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }, [draft, expanded]);
  useLayoutEffect(() => {
    setExpanded(false);
    if (view && !hidden) reveal(dock.current);
  }, [view]);
  useEffect(() => {
    const el = input.current;
    function beforeInput(e) {
      if (e.inputType === "insertParagraph" && !e.isComposing) {
        e.preventDefault();
        el.form.requestSubmit();
      }
    }
    el.addEventListener("beforeinput", beforeInput);
    return () => el.removeEventListener("beforeinput", beforeInput);
  }, [input]);
  function submit(e) {
    e.preventDefault();
    dispatch(send());
  }
  useLayoutEffect(() => { if (pending) setExpanded(false); }, [pending]);
  return <div id="dock" ref={dock}>
      <div id="welcome" hidden={hidden}>
        <canvas id="wave" width="600" height="180" aria-hidden="true"></canvas>
        <h1>How can I help?</h1>
      </div>
      <form id="composer" onSubmit={submit} className={expanded ? "expanded" : ""}>
        <textarea id="prompt" ref={input} value={draft} readOnly={pending}
          onChange={e => dispatch(a.draft(e.target.value))} onKeyDown={submitOnEnter}
          rows="2" enterKeyHint="send" maxLength="8000" aria-label="Message Echo" placeholder="Ask Echo anything…"></textarea>
        <div className="row">
          <span className="hint">Shift + Enter for a new line</span>
          <button type="button" id="expand" className="icon" aria-label={label} title={label} onClick={() => { setExpanded(!expanded); input.current.focus(); }}><svg viewBox="0 0 24 24"><path d="M14 4h6v6M4 14v6h6M20 4l-7 7M4 20l7-7"/></svg></button>
          <button className="icon end" id="send" aria-label="Send message" disabled={pending || loading || !draft.trim()} hidden={pending}><svg><use href="#arrow"/></svg></button>
          <button type="button" className="icon" id="stop" title="Stop generating" aria-label="Stop generating" hidden={!pending} disabled={stopping} onClick={() => dispatch(stop())}><svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg></button>
        </div>
      </form>
      <div id="ideas" hidden={hidden} onClick={e => {
        const button = e.target.closest("button");
        if (button) {
          dispatch(a.draft(button.dataset.text + draft));
          input.current.focus();
        }
      }}>
        <button data-text="Help me brainstorm ideas for "><svg viewBox="0 0 24 24"><path d="M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 22h4"/></svg>Brainstorm</button>
        <button data-text="Help me write "><svg viewBox="0 0 24 24"><path d="M4 20l1-5L17 3l4 4L9 19ZM14 6l4 4"/></svg>Write</button>
        <button data-text="Help me debug this code and explain the fix. "><svg viewBox="0 0 24 24"><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/></svg>Code</button>
        <button data-text="Summarize the key points of this text in plain language. "><svg viewBox="0 0 24 24"><path d="M4 5h16M4 10h12M4 15h16M4 20h9"/></svg>Summarize</button>
      </div>
      <div id="notice" role="status">{notice}</div>
    </div>;
}
