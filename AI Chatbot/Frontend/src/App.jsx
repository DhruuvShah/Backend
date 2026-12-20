import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { listen, start, selectChat } from "./services/chat.js";
import { mountLens, paintWave } from "./components/glass.js";
import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import AuthDialog from "./components/AuthDialog.jsx";
import Composer from "./components/Composer.jsx";
import Messages from "./components/Messages.jsx";

const media = matchMedia("(max-width:760px)");

export default function App() {
  const dispatch = useDispatch();
  const input = useRef(null);
  const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");
  const [mobile, setMobile] = useState(media.matches);
  const [open, setOpen] = useState(!media.matches);
  const focusSide = useRef(false);

  useEffect(() => {
    const cleanup = dispatch(listen());
    dispatch(start());
    return cleanup;
  }, [dispatch]);

  useLayoutEffect(() => mountLens(), []);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
    paintWave();
  }, [dark]);

  function toggleSide(value) {
    focusSide.current = true;
    setOpen(value);
  }
  useLayoutEffect(() => {
    document.body.classList.toggle("mobile", mobile && open);
    document.body.classList.toggle("closed", !mobile && !open);
    if (focusSide.current) document.getElementById(open ? "closeSide" : "openSide").focus({ preventScroll:true });
    focusSide.current = false;
  }, [mobile, open]);
  useEffect(() => {
    function resize() { setMobile(media.matches); setOpen(!media.matches); }
    function escape(e) {
      if (mobile && open && e.key === "Escape" && !document.querySelector("dialog").open) toggleSide(false);
    }
    media.addEventListener("change", resize);
    document.addEventListener("keydown", escape);
    return () => {
      media.removeEventListener("change", resize);
      document.removeEventListener("keydown", escape);
    };
  }, [mobile, open]);

  async function select(chat) {
    if (mobile) setOpen(false);
    await dispatch(selectChat(chat));
    if (!mobile) input.current.focus();
  }

  return <>
    <Sidebar open={open} close={() => toggleSide(false)} select={select} />
    <main inert={mobile && open}>
      <Header open={open} show={() => toggleSide(true)} dark={dark} toggle={() => setDark(!dark)} select={select} />
      <Messages />
      <Composer input={input} />
      <footer>Echo can make mistakes. Check important information.</footer>
    </main>
    <AuthDialog onSuccess={() => {
      setOpen(!mobile);
      requestAnimationFrame(() => input.current?.focus());
    }} />
  </>;
}
