import { configureStore } from "@reduxjs/toolkit";
import chat from "./chatSlice.js";
export const store = configureStore({ reducer: { chat } });
