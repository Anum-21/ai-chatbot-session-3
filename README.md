# Anum — AI Chatbot SaaS

A NestJS-powered AI chatbot with a polished web UI, conversation memory, email summaries via Resend, interactive Swagger docs, and Sentry error monitoring.

## Project overview

**Anum Chat** is a full-stack starter that serves a static chat frontend from NestJS and talks to Google Gemini on the backend. Users can chat with context retained for the session, email a conversation summary, and explore the API through Swagger. Secrets stay in environment variables — never in source code.

## Features

- AI chat powered by **Google Gemini** (`POST /chat`)
- In-session **conversation memory** (frontend history sent with each request)
- Markdown-friendly chat UI (dark glassmorphism design)
- **Email conversation summaries** with Resend (`POST /email/summary`)
- Interactive **Swagger** API docs at `/api`
- **Sentry** error monitoring (optional; disabled when DSN is empty)
- Health check at `GET /health`
- Sentry connectivity test at `GET /debug/sentry-test`
- Unit and e2e tests with Jest / Supertest

## Technologies used

| Layer | Stack |
| --- | --- |
| Backend | NestJS 11, TypeScript, Express |
| AI | Google Gemini (`@google/generative-ai`) |
| Email | Resend |
| Monitoring | Sentry (`@sentry/nestjs`) |
| API docs | Swagger (`@nestjs/swagger`) |
| Validation | `class-validator`, `class-transformer` |
| Config | `@nestjs/config` + `.env` |
| Frontend | Static HTML / CSS / JS in `public/` |
| Tests | Jest, Supertest |

## Project architecture

```
ai-chatbot/
├── public/                 # Chat UI (served as static assets)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── main.ts             # Bootstrap, static assets, Swagger
│   ├── instrument.ts       # Sentry init (loaded first)
│   ├── app.module.ts       # Root module wiring
│   ├── chatbot/            # Gemini chat API
│   ├── email/              # Resend summary emails
│   └── debug/              # Sentry test endpoint
├── test/                   # e2e tests
├── .env.example            # Placeholder env vars (safe to commit)
└── package.json
```

**Request flow (chat):**

1. Browser UI (`public/app.js`) keeps local message history.
2. `POST /chat` sends `{ message, history }` to NestJS.
3. `ChatbotService` calls Gemini with that history and returns `{ reply }`.
4. UI renders the reply (including basic Markdown).

**Email flow:** UI opens a modal → `POST /email/summary` → Resend sends an HTML summary.

## How to install and run

### Prerequisites

- Node.js 18+ (recommended: current LTS)
- npm
- API keys for Gemini (required for chat), Resend (required for email), and optionally Sentry

### Install

```bash
npm install
```

### Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in your real keys (see [Environment variables](#environment-variables-required)).

### Run

```bash
# development (watch mode)
npm run start:dev

# production build + start
npm run build
npm run start:prod
```

Open the UI at [http://localhost:3000](http://localhost:3000).

## Environment variables required

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Server port (default `3000`) |
| `GEMINI_API_KEY` | Yes (for chat) | Google AI Studio API key |
| `GEMINI_MODEL` | No | Model id (default `gemini-3.6-flash`) |
| `RESEND_API_KEY` | Yes (for email) | Resend API key |
| `RESEND_FROM_EMAIL` | No | From address (default Resend onboarding sender) |
| `SENTRY_DSN` | No | Sentry DSN; leave empty to disable Sentry |

Copy from `.env.example`. **Never commit `.env`.**

## How to run tests

```bash
# unit tests
npm test

# e2e tests
npm run test:e2e

# coverage
npm run test:cov

# lint
npm run lint
```

## Swagger documentation

With the server running, open:

[http://localhost:3000/api](http://localhost:3000/api)

Documented endpoints include chat, email summary, health, and the Sentry debug route.

## AI chatbot usage

1. Start the server and open [http://localhost:3000](http://localhost:3000).
2. Type a message and send it.
3. The UI keeps prior turns and sends them as `history` so Gemini has conversation context.
4. Or call the API directly:

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Hello\",\"history\":[]}"
```

Response shape: `{ "reply": "..." }`.

## Resend email feature

From the chat UI, use **Send Summary** to email the current conversation.

API:

```bash
curl -X POST http://localhost:3000/email/summary \
  -H "Content-Type: application/json" \
  -d "{\"to\":\"you@example.com\",\"messages\":[{\"role\":\"user\",\"content\":\"Hi\"},{\"role\":\"assistant\",\"content\":\"Hello!\"}]}"
```

Requires a valid `RESEND_API_KEY`. With Resend’s free onboarding sender, delivery is typically limited to your account email / Resend test addresses until you verify a domain.

## Sentry monitoring

Sentry is initialized in `src/instrument.ts` before the Nest app boots.

- Set `SENTRY_DSN` in `.env` to enable reporting.
- Leave it empty to run with Sentry disabled.
- Trigger a test error: [http://localhost:3000/debug/sentry-test](http://localhost:3000/debug/sentry-test)

No DSN or API keys are hard-coded in the repository.

## Security notes for GitHub

- `.env` is listed in `.gitignore` and must never be committed.
- Commit `.env.example` only (placeholders, no real secrets).
- `node_modules/`, `dist/`, logs, and coverage output are ignored.

## License

UNLICENSED / private — update as needed for your repository.
