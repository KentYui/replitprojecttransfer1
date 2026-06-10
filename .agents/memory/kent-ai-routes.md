---
name: Kent AI Routes
description: API route structure and SSE streaming pattern for Kent AI backend
---

**Rule:** All routes are in `artifacts/api-server/src/routes/` and mounted in `routes/index.ts`. The Express body limit is 50mb (for base64 audio).

**Routes:** conversations, messages, folders, settings (Drizzle: use `eq(settings.id, existing.id)`, not `.equals()`), dashboard, saved_prompts, openai.

**SSE streaming:** POST `/api/openai/conversations/:id/messages` — streams `data: {"content":"..."}` chunks, ends with `data: {"done":true,...}`. Frontend reads via `fetch` + `ReadableStream`, NOT generated hooks.

**Image gen:** POST `/api/openai/generate-image` — returns `{ b64_json: string }`.

**Auto-title:** Fires on first exchange using gpt-4o-mini with max 20 tokens.
