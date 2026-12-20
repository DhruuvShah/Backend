import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const target = "http://127.0.0.1:" + (process.env.PORT || 3000);
const proxy = {
  "/api": target,
  "/highlight.min.js": target,
  "/socket.io": { target, ws: true }
};

export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", proxy },
  preview: { host: "127.0.0.1", proxy }
});
