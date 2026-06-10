---
name: Kent AI Stack
description: Tech decisions for Kent AI — OpenAI key, packages, and integration approach
---

**Rule:** Use `OPENAI_API_KEY` environment variable directly. The Replit AI Integration proxy (`AI_INTEGRATIONS_OPENAI_BASE_URL` / `AI_INTEGRATIONS_OPENAI_API_KEY`) is NOT provisioned.

**Why:** User is on free tier; Replit AI Integrations declined. The `lib/integrations-openai-ai-server/src/client.ts` will throw on import if the proxy vars are missing — do NOT import that file.

**How to apply:** Create a direct client in api-server (`src/lib/openai-client.ts`) using `new OpenAI({ apiKey: process.env.OPENAI_API_KEY })`. Add `openai` as a direct dependency of `@workspace/api-server`.

Frontend uses `react-markdown` + `remark-gfm` for message rendering (installed in kent-ai).
