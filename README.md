# LearnWise AI — Socratic Learning Companion

**Tagline:** Don't just get the answer. Understand why.

LearnWise AI is a full-stack Socratic learning companion built for the **"Teach, Don't Tell"** challenge. Rather than acting as an immediate answer generator, it guides learners through structured Concept Cards with strict server-enforced tutoring rules:

- **3 Learner Turns Maximum** (`READY` -> `ACTIVE` -> `COMPLETED` / `EXHAUSTED`)
- **2 Progressive Hints Maximum** (delivered only when helpful, never bypassing limits)
- **Neutral Clarification Flow** (`WAITING_FOR_CLARIFICATION` / `POST /clarification` without consuming turns)
- **Show Solution Exit** (`SOLUTION_REVEALED` ends the tutoring run and rejects further attempts with HTTP `409`)
- **Multiple Concept Cards** (Binary Search, Two Pointers, Recursion & Base Cases, plus instructor-authored custom cards in Concept Studio)
- **Interactive Trace Visualizers & Client-Side Web Worker Sandbox** (1.5s timeout isolation, zero server code execution)
- **Prompt Injection Defense** (untrusted input isolation + strict Zod output validation + server-owned permissions)
- **Zero Mandatory Registration** (ephemeral sessions bound to cryptographic Bearer tokens held in client memory)

## Architecture

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Zod, isolated Web Worker code sandbox
- **Backend:** Node.js, Express, TypeScript (`server.ts`), Helmet, CORS, Express Rate Limit, Zod
- **Session Store:** Single-process in-memory store by default, or Redis (`RedisSessionStore` via `REDIS_URL`) for multi-instance horizontal scaling
- **AI Engine:** Official `@google/genai` SDK called exclusively on the server (`gemini-4-hydrogen` by default, configurable via `GEMINI_MODEL`)

## Environment Variables

Copy `.env.example` or configure these variables in your runtime environment:

- `GEMINI_API_KEY`: Server-side Gemini API key (configured via Secrets)
- `GEMINI_MODEL`: Optional model identifier (defaults to `gemini-4-hydrogen`)
- `APP_URL`: Hosted application URL
- `ALLOWED_ORIGINS`: Comma-separated allowed CORS origins for production
- `SESSION_TTL_MS`: Ephemeral session expiration window in milliseconds (default `1800000`)
- `REDIS_URL`: Optional Redis URL (`redis://...` or `rediss://...`) for shared session storage across instances
- `ADMIN_ACCESS_CODE`: Optional server-side instructor passcode for Concept Studio card management

## Running Locally & Testing

```bash
# Development (Express API + Vite middleware on port 3000)
npm run dev

# Run backend, Redis-adapter, security & frontend UI tests
npm test

# Type-check & production build
npm run lint
npm run build
npm start
```

## Container / Cloud Run Deployment

A multi-stage `Dockerfile` is included for Node 22 production deployment on Cloud Run or container platforms.

## Vercel Deployment

The Vite build serves the frontend. `vercel.json` rewrites `/api/v1/*` requests to the Express function in `api/index.ts`. Configure `GEMINI_API_KEY` in the Vercel project environment variables to enable AI tutoring and evaluation scenarios. Set `REDIS_URL` for reliable session sharing across serverless instances; the in-memory store is not shared between instances. Redeploy after changing environment variables.
