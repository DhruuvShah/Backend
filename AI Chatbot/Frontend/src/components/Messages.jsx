import { memo, useLayoutEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { renderReply } from "./reply.js";
import { reveal } from "./motion.js";

async function copy(event) {
  const button = event.target.closest(".copy");
  if (!button) return;
  try {
    const block = button.closest(".code-block");
    if (block) {
      await navigator.clipboard.writeText(block.querySelector("code").textContent);
    } else {
      const reply = button.closest("article").querySelector(".reply");
      const bars = reply.querySelectorAll(".code-bar");
      bars.forEach(bar => bar.hidden = true);
      const text = reply.innerText;
      bars.forEach(bar => bar.hidden = false);
      await navigator.clipboard.writeText(text);
    }
    button.textContent = "Copied";
  } catch { button.textContent = "Copy unavailable"; }
  setTimeout(() => { button.textContent = button.closest(".code-block") ? "Copy code" : "Copy response"; }, 1800);
}

// React owns the message shell. The formatter updates only changed blocks
// so code scrolling and selections survive incoming words.
function Reply({ content }) {
  const ref = useRef(null);
  const cache = useRef(new Map());
  useLayoutEffect(() => {
    const old = ref.current;
    const next = renderReply(content, cache.current);
    for (let i = 0; i < next.children.length; i++) {
      const previous = old.children[i];
      if (previous?.isEqualNode(next.children[i])) continue;
      const updated = next.children[i].cloneNode(true);
      if (previous) previous.replaceWith(updated);
      else old.append(updated);
    }
    while (old.children.length > next.children.length) old.lastElementChild.remove();
  }, [content]);
  return <div className="reply" ref={ref} />;
}

const Message = memo(function Message({ message, pending, animate }) {
  const ref = useRef(null);
  useLayoutEffect(() => { if (animate) reveal(ref.current); }, [animate]);
  if (message.role === "user") return <article ref={ref} className="user">{message.content}</article>;
  const status = pending ? (message.content ? "streaming" : "thinking") : "";
  return <article ref={ref} className={"model " + status}>
    <div className="row"><svg><use href="#bloom"/></svg>Echo{message.stopped && " · Stopped"}</div>
    <Reply content={message.content || "Thinking…"} />
    {!pending && <button className="copy">Copy response</button>}
  </article>;
});

export default function Messages() {
  const messages = useSelector(s => s.chat.messages);
  const turn = useSelector(s => s.chat.turn);
  const view = useSelector(s => s.chat.view);
  const ref = useRef(null);
  const follow = useRef(true);
  const sent = turn?.sent;
  useLayoutEffect(() => {
    follow.current = true;
    if (view && !ref.current.hidden) reveal(ref.current);
  }, [view]);
  useLayoutEffect(() => {
    if (sent) follow.current = true;
  }, [sent]);
  useLayoutEffect(() => {
    const log = ref.current;
    if (follow.current) log.scrollTop = log.scrollHeight;
  }, [messages, turn, view]);
  return <section ref={ref} id="messages" aria-live="polite" hidden={!messages.length}
    className={sent ? "generating" : ""} aria-busy={sent || undefined}
    onClick={copy} onScroll={({currentTarget: el}) => {
      follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    }}>
    {messages.map((message, i) => <Message key={view + ":" + i} message={message}
      animate={!!sent && i === messages.length - 1} />)}
    {sent && <Message key={turn.id} pending message={{role:"model",content:turn.output}} />}
  </section>;
}
