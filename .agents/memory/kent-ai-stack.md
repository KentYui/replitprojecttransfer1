---
name: Kent AI Stack
description: Tech decisions for Kent AI — OpenAI key, packages, auth, proxy, and integration approach
---

**Rule:** Use `OPENAI_API_KEY` environment variable directly. The Replit AI Integration proxy (`AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY`) is NOT provisioned.

**Why:** User is on free tier; Replit AI Integrations declined. The `lib/integrations-openai-ai-server/src/client.ts` will throw on import if the proxy vars are missing — do NOT import that file.

**How to apply:** Create a direct client in api-server (`src/lib/openai-client.ts`) using `new OpenAI({ apiKey: process.env.OPENAI_API_KEY })`. Add `openai` as a direct dependency of `@workspace/api-server`.

**Vite Proxy (CRITICAL):** The kent-ai Vite dev server has no built-in API routes. Without a proxy, all `/api/*` fetch calls hit the frontend server (wrong port) and fail silently. Fix: add `proxy: { '/api': { target: 'http://localhost:8080' } }` in `vite.config.ts`.

**Clerk Auth:** Provisioned (not_configured → managed). Google + email/password. `VITE_CLERK_PUBLISHABLE_KEY` auto-set. IntroAnimation must be `export default` (not named export) for App.tsx import. `queryClient.ts` must exist at `src/lib/queryClient.ts` — not created by scaffolding.

**Custom Model Names:** Kent Apex (gpt-4o), Kent Swift (gpt-4o-mini), Kent Reason (o1-mini), Kent Flash (gpt-3.5-turbo). Labels are UI-only; actual OpenAI model IDs are sent in requests.

**Clerk CSS Layer (Tailwind v4):** Prepend `@layer theme, base, clerk, components, utilities;` before `@import "tailwindcss"` and pass `tailwindcss({ optimize: false })` in vite.config.ts.

Frontend uses `react-markdown` + `remark-gfm` for message rendering (installed in kent-ai).
