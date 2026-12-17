# RADPAIR

A radiology reporting workspace: worklist, TipTap report editor, key images in the document, autosave, and sign.

**Deployed:** [Web](https://radpair.vercel.app) · [API](https://radpair-api.onrender.com) (`GET /health` when Postgres is up). Neon Postgres; Vercel `VITE_API_URL` → Render; CI on push.

## Run locally

Node.js 24, pnpm 11, two Neon projects (dev + test), direct connection strings (`sslmode=require`, no `-pooler`).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/api/.env.test.example apps/api/.env.test
cp apps/web/.env.example apps/web/.env
pnpm db:migrate && pnpm db:seed
APP_ENV=test pnpm --filter api db:migrate && APP_ENV=test pnpm --filter api db:seed
pnpm dev
```

After the one-time setup above, **`pnpm dev`** starts the API and web together (Turbo). Web: port 5173. API: port 3001. Swagger UI: [http://localhost:3001/documentation](http://localhost:3001/documentation).

Optional **Sentry** (production errors): set `SENTRY_DSN` on Render and `VITE_SENTRY_DSN` on Vercel (see `.env.example` files; leave blank locally if you do not need it). The API still logs with **Pino** (`LOG_LEVEL` in `apps/api/.env`).

Quality: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:integration` (test DB must differ from dev; see `apps/api/.env.test`). After `pnpm install`, **git commit** runs a pre-commit hook that formats and lints staged files with Biome (`lint-staged`).

## Decisions

**Key images.** Drag from the filmstrip into the report (or Insert image / Shift+⌘K / Shift+Ctrl+K at the cursor). One instance per image. Drag inside the report or Up/Down to move; Remove deletes the block. Caption on the block; document stores `imageId`, study payload supplies URLs.

**Two tabs.** Saves send `expectedVersion`. Stale save → 409 with server document; editor keeps local text; **Load latest** and **Overwrite with mine** sit on one row. No silent retry on 409. A save in another tab or a refetch with a newer version does not replace the editor; it shows **Conflict** and keeps local text until you choose. Tabs stay in sync via `BroadcastChannel` (other tabs only).

**API outages.** Worklist and study chrome stay up; failed reads show a message and **Try again**. The editor loads only when study, images, and report all succeed.

**Text around key images.** Key image is its own block. Deleting a neighbouring paragraph leaves it. Backspace/Delete at paragraph edge selects the block first; removal only when that block is deleted or Remove is used.

**Narrow layout.** ≥1024px: worklist table, filmstrip beside editor. Below: cards, horizontal filmstrip, sticky save/Sign bar. Large image: dialog at both widths.

**API and data.** Postgres: studies, images, one report per study. Body is editor JSON; key image `{ "type": "keyImage", "attrs": { "imageId", "caption" } }`. Saves bump version and store revisions; first save → draft; sign → `signed` + server rejects further writes. Study page uses three reads (`/studies/:id`, `…/images`, `…/report`) on purpose.

## Go further: laterality check

Deterministic, no model. When **body part** starts with Left or Right, the client scans report text and key-image **captions** for the opposite side word. An amber warning appears in the editor and sign dialog; **signing is not blocked**.

**Try on deploy:** unread **Jonah Hale** (Right hip) or **Elena Voss** (Left shoulder) and type the opposite side. **Nora Kim** (Left knee) seed draft includes conflicting sample text (warning also shows on signed, read-only reports). Tests: `apps/web/src/lib/laterality.test.ts`.

## Go further: operations

| Piece                 | What we did                                                                                                                                                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **One-command dev**   | `pnpm dev` runs API + web via Turborepo after the setup block above.                                                                                                                                                                      |
| **Full UI flow test** | `apps/web/src/pages/worklist-page.integration.test.tsx` and `study-page.integration.test.tsx` (integration suite with the API tests in CI): worklist filters/search, open a study, partial API failure; mocked fetch, not a live browser. |
| **Logs**              | API **Pino** logs (`LOG_LEVEL`); structured JSON in production on Render.                                                                                                                                                                 |
| **Error tracking**    | **Sentry** on web (`apps/web/src/config/sentry.ts`, React error boundary) and API (`apps/api/src/config/sentry.ts`, 5xx in the error handler). Disabled when DSN is empty or in API tests.                                                |

Editor and cross-tab behaviour: `apps/web/src/components/report/editor/editor.test.tsx` (unit `pnpm test`). Page flows: `*.integration.test.tsx` under `pnpm test:integration`.

## With another day

Instead of LLM impression drafting, I would add **review report with AI before signing**. A **Review** button would send study context and the current report text to an LLM on the server. The model would return short suggestions (clarity, consistency with the study, obvious gaps), not a replacement report. The radiologist would read them, edit the draft if needed, then save and sign as today, so the signed document stays their work. Sign would stay available without running the review; the first slice would be advisory bullets only, with optional “apply this edit” only after explicit accept.

## Left out

Report revision **history UI** (the API route exists), **offline** editing, **dictation**, full **keyboard-only** reporting, and **LLM impression** drafting. Those were deliberate scope cuts so the baseline stayed solid.

## Agents

The take-home brief and `AGENTS.md` were the source of truth. Cursor project rules under `.cursor/rules/` encode architecture, workflow, and read-only review habits. I drove the work in **milestones**, one prompt at a time, and did not start the next until the current one passed checks.

**How the work was split.** (1) Monorepo, Turbo, Biome, health check, empty web shell. (2) Postgres schema, seed, studies/images/report API. (3) Worklist and study page wiring. (4) TipTap editor, key images, filmstrip, sign. (5) Autosave, version conflicts, read-only signed state. (6) Deploy (Vercel + Render + Neon) and CI. (7) Go further: laterality, then operations (Sentry, resilient fetches, cross-tab `BroadcastChannel`, expanded tests). Cleanup that did not change product behaviour (API `config`/`db` layout, report `editor/` + `images/` folders, Swagger, Vitest watch scripts) waited until the baseline was solid.

**How I verified.** Before edits I kept the relevant Vitest **watch** suite running (`pnpm test:watch` / integration watch when the API or DB was in play). After each milestone: `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm test:integration` when the API changed. GitHub Actions runs the same on push. I also clicked through the app for reload, second-tab conflict, sign, and narrow width. For larger diffs I asked an agent to **review vs `main`** (bugs, races, contracts, missing tests only — no file edits), then skimmed the same diff myself before commit.

**Where I corrected the agent.** The important rejection was **silent merge on refetch**: an early build called `replaceDocument` when React Query saw a newer `report.version`, which could wipe local text if another tab had saved. I rejected that and required **Conflict** plus **Load latest** / **Overwrite with mine**, with `BroadcastChannel` so other tabs learn about saves without merging silently. Smaller corrections included Backspace selecting a neighbouring key-image block before delete, and steering key-image UI to a compact figure card instead of layouts that fought the brief.

Agents typed most of the code; I owned contracts, milestone order, test runs, and any behaviour that had to match the brief word for word.
