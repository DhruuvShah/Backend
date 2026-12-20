# Echo

Run from the AI Chatbot directory with Node.js 22.12+ and MongoDB. Use a separate development database and a dedicated Pinecone index if enabling memory.

The Express API, database, services and sockets live in `Backend/`. The React app starts at `Frontend/src/main.jsx`. UI components, Redux Toolkit state, and network calls live under `Frontend/src/components/`, `Frontend/src/store/`, and `Frontend/src/services/`. The local fonts in `Frontend/public/fonts/` are excluded from Git. System fonts provide a fallback.

1. For a fresh checkout, run `npm --prefix Backend ci` and `npm --prefix Frontend ci` from the project root. Skip these steps if dependencies are already installed.
2. Set these environment variables privately in your shell or the project root's `.env`. The server resolves this path from its own location. Replace all angle-bracket placeholders before running. Keep credentials out of source control.

```text
MONGO_URI=<MongoDB connection URI with database name>
JWT_SECRET=<long random signing secret>
GEMINI_API_KEY=<Google Gemini API key>
PORT=3000
```

3. The default chat model is `gemini-3.1-flash-lite`. An explicit `GEMINI_MODEL` overrides it. Optionally set both `PINECONE_API_KEY` and `PINECONE_INDEX` for semantic memory across the same user's chats. Use a 768-dimensional cosine index. The default embedding model is `gemini-embedding-001`. Override with `GEMINI_EMBEDDING_MODEL` if needed. Leave both Pinecone settings unset to skip embeddings.
4. Run `npm start` at the project root. This builds the frontend with Vite, then starts Express. Open http://127.0.0.1:3000 and choose Sign up. A guest draft stays in the composer through sign-in. Press Send after signing in.
5. Try a follow-up, reload and select the thread from the sidebar. Sign out and register a second account to check separation.

## Development

For hot reload, run `npm --prefix Backend run dev` in one terminal and `npm run dev` in another, both from the project root. Open the Vite URL printed by the second terminal. Vite proxies API calls, Socket.IO traffic and the Highlight.js bundle to port 3000. If your backend uses a custom port, set the matching PORT in the frontend terminal before starting Vite.

Run `npm run build` to refresh `Frontend/dist/` without starting the server. Keep this directory alongside Backend when deploying. Never place secrets in frontend assets.

## Design

Express serves the compiled React client. Redux Toolkit keeps chat history, drafts, the signed-in account and the pending response in memory. The Socket.IO client sends events to the same origin. The Cohort-style endpoints are POST /api/auth/register, /login and /logout under the auth prefix, GET /api/auth/me, GET and POST /api/chat, and GET /api/chat/messages/:id. Registration accepts fullName with firstName and lastName, email and password.

The browser sends ai-message with chat, content and a request ID. The server checks the JWT and chat owner, reads up to 20 recent messages and optionally retrieves three related excerpts. It streams Gemini output through ai-delta events, saves the exchange, then emits ai-response. Stop sends ai-stop for the current request. Interrupted replies are marked as stopped and excluded from vector indexing. If no words arrived, the draft returns to the editor. Highlight.js runs locally on fenced code blocks. MongoDB stores chat text. Gemini receives the prompt and context. Optional Pinecone storage uses per-user namespaces with vectors and message IDs. External providers may charge for usage.

Run `npm test` at the root for both offline test suites, or inside either folder to run its own suite. They do not connect to services. For a public deployment use HTTPS with NODE_ENV=production, add rate limits and provider spending controls, and review data retention. The per-chat busy guard is local to one server process.
