import { io } from "socket.io-client";
import { actions as a } from "../store/chatSlice.js";

export async function api(path, body) {
  const response = await fetch("/api/" + path, body ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  } : {});
  if (response.status === 401 && path === "auth/me") return {};
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Request failed.");
  return result;
}

// Keep transport objects outside the serializable Redux state.
const socket = io({ autoConnect: false });
let timeout;

function active(getState) {
  const { current, turn } = getState().chat;
  return { chat: current?._id, requestId: turn?.id };
}
function fail(dispatch, getState, message) {
  clearTimeout(timeout);
  dispatch(a.finish({ ...active(getState), message }));
}
function watch(dispatch, getState) {
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    fail(dispatch, getState, "Reply timed out. Check history before resending.");
    socket.disconnect().connect();
  }, 150000);
}

export const listen = () => (dispatch, getState) => {
  function relevant(data) {
    const { requestId, chat } = active(getState);
    return requestId && data.requestId === requestId && data.chat === chat;
  }
  function done(data) {
    if (!relevant(data)) return;
    clearTimeout(timeout);
    dispatch(a.finish(data));
  }
  socket.on("connect", () => dispatch(a.notice("")));
  socket.on("connect_error", () => dispatch(a.notice("Unable to connect. Refresh or sign in again.")));
  socket.on("disconnect", () => fail(dispatch, getState, "Disconnected. Check chat history before resending."));
  socket.on("ai-delta", data => {
    if (!relevant(data)) return;
    watch(dispatch, getState);
    dispatch(a.delta(data));
  });
  socket.on("ai-response", done);
  socket.on("ai-error", done);
  return () => {
    clearTimeout(timeout);
    socket.off();
    socket.disconnect();
  };
};

export const start = account => async dispatch => {
  dispatch(a.loading(true));
  try {
    const user = account || (await api("auth/me")).user;
    if (!user) return;
    dispatch(a.account(user));
    socket.connect();
    dispatch(a.historyLoaded((await api("chat")).chats));
  } catch (error) { dispatch(a.notice(error.message)); }
  finally { dispatch(a.loading(false)); }
};

export const selectChat = chat => async (dispatch, getState) => {
  const { turn, loading } = getState().chat;
  if (turn || loading) return dispatch(a.notice("Wait for the current request to finish."));
  dispatch(a.loading(true));
  dispatch(a.notice(""));
  try {
    const messages = chat ? (await api("chat/messages/" + chat._id)).messages : [];
    dispatch(a.selected({ chat, messages }));
  } catch (error) { dispatch(a.notice(error.message)); }
  finally { dispatch(a.loading(false)); }
};

export const send = () => async (dispatch, getState) => {
  const { user, draft, loading, turn, current } = getState().chat;
  const text = draft.trim();
  if (!text || loading || turn) return;
  if (!user) return dispatch(a.authMode("login"));
  if (!socket.connected) return dispatch(a.notice("Waiting for the server. Try again in a moment."));
  const requestId = crypto.randomUUID();
  dispatch(a.begin(requestId));
  try {
    const chat = current || (await api("chat", { title: text.slice(0,64) })).chat;
    if (getState().chat.turn?.id !== requestId) return;
    if (!socket.connected) return fail(dispatch, getState, "Reconnect and try again.");
    dispatch(a.sent(chat));
    watch(dispatch, getState);
    socket.emit("ai-message", { chat: chat._id, content: text, requestId });
  } catch (error) {
    if (getState().chat.turn?.id === requestId) fail(dispatch, getState, error.message);
  }
};

export const stop = () => (dispatch, getState) => {
  const { turn } = getState().chat;
  if (!turn || turn.stopping) return;
  if (!turn.sent) return fail(dispatch, getState);
  dispatch(a.stopping());
  socket.emit("ai-stop", { requestId: turn.id });
};
