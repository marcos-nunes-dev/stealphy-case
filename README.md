## Stealphy Case

<img width="2547" height="936" alt="image" src="https://github.com/user-attachments/assets/90b930cf-bb87-45d0-83a6-6c478c9dcc63" />
<img width="1252" height="1042" alt="image" src="https://github.com/user-attachments/assets/da110190-f8ff-44c4-aa99-3f23e272f8c7" />



Short documentation for architecture, stack, design decisions, and setup.

### Architecture overview

- **App Router (Next.js)**: The UI and API live together under `src/app`.
  - **Pages**: `src/app/page.tsx`, layout in `src/app/layout.tsx`.
  - **API routes**:
    - `src/app/api/chat/route.ts`: Server endpoint for the AI chat, streams responses via Server‑Sent Events (SSE).
    - `src/app/api/products/route.ts`: Product CRUD/search endpoints (Prisma + PostgreSQL).
    - `src/app/api/cart/route.ts`: Cart operations scoped by `sessionId`.
- **Domain/logic layer**:
  - `src/lib/chatAgent.ts`: LangChain agent wired to OpenAI with tool functions for product and cart operations.
  - `src/lib/cartTools.ts`: Tooling bound to a given `sessionId` to read/write cart and product data.
  - `src/lib/types.ts`: Shared types.
- **Data layer**:
  - Prisma schema in `prisma/schema.prisma` targeting PostgreSQL. Models: `Product`, `Cart`, `CartItem` and enum `ProductStatus`.
  - Seeding script `prisma/seed.ts` for local development data.
- **UI components**: `src/components/**` includes `chat/ChatPanel.tsx`, `cart/CartPanel.tsx`, `header/AppHeader.tsx`, `HeroLanding.tsx`.
- **State**: Lightweight client state in hooks like `src/hooks/useChatState.ts`.
- **Containerization**: `docker-compose.yml` runs Postgres and the app for local dev.

### Stack and AI tools used

- **Framework**: Next.js 16 (App Router), React 19.
- **Styling**: Tailwind CSS v4 (via `@tailwindcss/postcss`).
- **Database/ORM**: PostgreSQL + Prisma 5.
- **AI**:
  - OpenAI via `@langchain/openai` and `langchain` with `ChatOpenAI` (model: `gpt-4o-mini`).
  - Agent created with LangChain `createAgent`, using an in‑memory store and domain tools from `createCartTools`.
- **Types/validation**: TypeScript 5, Zod where applicable.
- **Dev tooling**: ESLint 9, Tailwind v4, TSX for running the seed script.

### Key design decisions and trade‑offs

- **Server‑Sent Events for chat streaming**: Chosen over WebSockets for simplicity and compatibility with serverless/edge‑like runtimes. Trade‑off: one‑way streaming; if you need bi‑directional signaling, WebSockets would be more flexible.
- **LangChain agent with domain tools**: The agent is restricted to product and cart tools for safer, goal‑oriented actions. Trade‑off: Less generality vs. better control and reliability.
- **Prisma `db push` workflow for dev**: Fast schema iteration without migrations in early stages. Trade‑off: For production, prefer migrations to ensure deterministic schema history.
- **`sessionId`‑scoped cart**: No auth layer is required for the case study; cart state is keyed by a client `sessionId`. Trade‑off: Not suitable for multi‑device identity without an auth system.
- **PostgreSQL via Docker**: Reproducible local environment. Trade‑off: Requires Docker for the smoothest setup; native installs work too.
- **Seeding only in development**: Seeds are intended for local development and should not run in production.

### Setup / run instructions

Prerequisites:
- Node.js 20+
- Docker (optional but recommended for local Postgres)
- An OpenAI API key

1) Clone and install

```bash
# install dependencies
npm install
# or (if you use yarn)
yarn install
```

2) Environment variables

Create a `.env` file in the project root with at least:

```bash
OPENAI_API_KEY=sk-...your-key...
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/stealphy?schema=public
```

3) Start PostgreSQL (choose one)

- Using Docker Compose (recommended):

```bash
docker compose up -d db
```

- Or use the full stack (app + db) with Docker Compose:

```bash
docker compose up -d
```

4) Generate Prisma client and push schema

```bash
npx prisma generate
npm run prisma:push
```

5) Seed local database (development only)

```bash
npm run prisma:seed
```

6) Run the app (hot reload)

```bash
npm run dev
# or
yarn dev
```

The app will be available at `http://localhost:3000`.

#### Notes

- The chat endpoint streams responses from the agent at `src/app/api/chat/route.ts` using `text/event-stream`.
- Ensure `OPENAI_API_KEY` is set before starting the app; the chat features require it.
- When using `docker-compose` service `app`, it boots with `npx prisma generate && npm run dev` and connects to the internal `db` service automatically.

### Observability with LangSmith (LLM tracing)

This project is ready to send traces to LangSmith.

Enable by setting the following environment variables (locally in `.env`, and in Vercel Project Settings → Environment Variables):

```bash
LANGCHAIN_TRACING_V2=true
LANGCHAIN_API_KEY=ls_...your_langsmith_key...
# Optional, for project separation in LangSmith
LANGCHAIN_PROJECT=stealphy-case
```

Notes:
- No code changes are required beyond these env vars; LangChain will emit traces automatically.
- This code adds tags and metadata to runs (e.g., `sessionId`) for easier investigation in LangSmith.
