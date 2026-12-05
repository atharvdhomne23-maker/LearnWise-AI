# LearnWise AI — Socratic Learning Companion

**Tagline:** Don't just get the answer. Understand why.

LearnWise AI is a full-stack Socratic learning companion built for the **"Teach, Don't Tell"** challenge. Rather than acting as an immediate answer generator, it guides learners through a structured Binary Search Concept Card with strict server-enforced tutoring rules:

- **3 Learner Turns Maximum** (`READY` -> `ACTIVE` -> `COMPLETED` / `EXHAUSTED`)
- **2 Progressive Hints Maximum** (delivered only when helpful, never bypassing limits)
- **Neutral Clarification Flow** (`WAITING_FOR_CLARIFICATION` / `POST /clarification` without consuming turns)
- **Show Solution Exit** (`SOLUTION_REVEALED` ends the tutoring run and rejects further attempts with HTTP `409`)
- **Prompt Injection Defense** (untrusted input isolation + strict Zod output validation + server-owned permissions)
- **Zero Mandatory Registration** (ephemeral sessions bound to cryptographic Bearer tokens held in client memory)

## Architecture

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Zod
- **Backend:** Node.js, Express, TypeScript (`server.ts`), Helmet, CORS, Express Rate Limit, Zod
- **AI Engine:** Official `@google/genai` SDK called exclusively on the server (`gemini-4-hydrogen` by default, configurable via `GEMINI_MODEL`)

## Environment Variables

Copy `.env.example` or configure these variables in your runtime environment:

- `GEMINI_API_KEY`: Server-side Gemini API key (configured via Secrets)
- `GEMINI_MODEL`: Optional model identifier (defaults to `gemini-4-hydrogen`)
- `SESSION_TTL_MS`: Ephemeral session expiration window in milliseconds (default `1800000`)
- `ALLOWED_ORIGINS`: Comma-separated allowed CORS origins for production
- `APP_URL`: Hosted application URL

## Running Locally & Testing

```bash
# Development (Express API + Vite middleware on port 3000)
npm run dev

# Run automated evaluation scenarios & security tests
npm test

# Type-check & production build
npm run lint
npm run build
npm start
```
