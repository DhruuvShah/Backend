import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null, chats: [], current: null, messages: [], draft: "", filter: "",
  loading: true, turn: null, notice: "", view: 0, auth: null
};

function matches(state, data) {
  return state.turn && state.turn.id === data.requestId && state.current?._id === data.chat;
}

const slice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    account(state, { payload }) { state.user = payload; state.auth = null; },
    authMode(state, { payload }) { state.auth = payload; },
    historyLoaded(state, { payload }) { state.chats = payload; },
    loading(state, { payload }) { state.loading = payload; },
    notice(state, { payload }) { state.notice = payload; },
    draft(state, { payload }) { state.draft = payload; },
    filter(state, { payload }) { state.filter = payload; },
    selected(state, { payload }) {
      state.current = payload.chat;
      state.messages = payload.messages;
      state.draft = "";
      state.view++;
    },
    begin(state, { payload }) {
      state.turn = { id: payload, text: state.draft.trim(), sent: false, output: "", stopping: false };
      state.draft = "";
      state.notice = "";
    },
    sent(state, { payload }) {
      state.current = payload;
      state.chats = [payload, ...state.chats.filter(c => c._id !== payload._id)];
      state.filter = "";
      state.turn.sent = true;
      state.messages.push({ role: "user", content: state.turn.text });
    },
    stopping(state) {
      state.turn.stopping = true;
      state.notice = "Stopping…";
    },
    delta(state, { payload }) {
      if (matches(state, payload) && !state.turn.stopping) state.turn.output += payload.text;
    },
    finish(state, { payload }) {
      if (!matches(state, payload)) return;
      if (payload.content) {
        state.messages.push({ role: "model", content: payload.content, stopped: payload.stopped });
        state.notice = "";
      } else {
        if (state.turn.sent) state.messages.pop();
        state.draft = state.turn.text;
        state.notice = payload.message || "Stopped before the first word.";
      }
      state.turn = null;
    }
  }
});

export const actions = slice.actions;
export default slice.reducer;
