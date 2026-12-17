# RADPAIR walkthrough

A short architecture story for the interview: what the product is, how the monorepo is cut, how data flows through DB → API → UI, how tests are organized, and how agents were used.

**Deployed:** [Web](https://radpair.vercel.app) · [API](https://radpair-api.onrender.com)

---

## 1. Intro

RADPAIR is a **radiology reporting workspace**: a worklist of studies, a study page with a filmstrip, and a TipTap report editor where key images live inside the document. Saves are versioned; signing locks the report.

**Goal of the baseline:** a small product a reviewer can open, reload, and try to break — not every adjacent idea (history UI, full offline, keyboard-first reporting, LLM impressions).

**One sentence for the room:**  
“Shared Zod contracts between a Fastify API and a React editor, with optimistic concurrency on report saves and an explicit conflict UX instead of silent merges.”

---

## 2. Tools and decisions (monorepo architecture)

### Layout

![Tools and monorepo](./public/tools.png)

| Path                     | Role                                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| `apps/web`               | Vite, React, TipTap, TanStack Query, Tailwind, Radix                         |
| `apps/api`               | Fastify, Drizzle, Neon Postgres, Swagger                                     |
| `packages/contracts`     | Shared Zod schemas — single source of truth for HTTP + TipTap-shaped content |
| `packages/config-*`      | TypeScript + Biome shared config                                             |
| `packages/vitest-config` | Vitest projects for unit and integration                                     |

`@/` is **app-local** (`apps/api/src` vs `apps/web/src`). Shared code goes through `@repo/...`, never one shared `@` path.

### Why these tools

| Decision                        | Why                                                                            |
| ------------------------------- | ------------------------------------------------------------------------------ |
| pnpm workspaces + Turborepo     | One install; `pnpm dev` / `test` / `typecheck` across apps                     |
| `@repo/contracts` in the middle | API validators and web parsers share one Zod version and one shape             |
| Biome (not ESLint + Prettier)   | One linter/formatter; includes a11y rules useful for keyboard hygiene          |
| Vitest                          | Fast unit tests; API integration via Fastify `inject`; web page flows in jsdom |
| Drizzle                         | Schema-as-code next to the API; migrations under `apps/api/src/db/migrations`  |
| TipTap JSON in Postgres         | Report is a structured document; key images are block nodes                    |
| No auth / Redis / DICOM         | Out of scope so the baseline stays shippable                                   |

### Runtime topology

```mermaid
flowchart LR
  browser[Browser] --> vercel[Vercel · web]
  vercel --> render[Render · API]
  render --> neon[Neon · Postgres]
```

Local: `APP_ENV=dev` loads `apps/api/.env`. Tests: `APP_ENV=test` + `.env.test` (must not share host+database with dev).

---

## 3. Schemas

Three layers of “schema”: **database**, **API contracts**, **UI / document**.

### 3.1 Database

<img src="./public/db.png" alt="Database schema" width="360" />

| Table              | Purpose                                                                 |
| ------------------ | ----------------------------------------------------------------------- |
| `studies`          | Patient, modality, body part, exam date                                 |
| `study_images`     | Filmstrip assets (`url`, `thumbnailUrl`, `position`)                    |
| `reports`          | One report per study: TipTap `content`, `version`, `status`, `signedAt` |
| `report_revisions` | Snapshot per version — concurrency + future history UI                  |

**Invariants worth saying:**

- Seed creates an empty report at **version 1** so the editor always has something to load.
- First successful save moves status **unread → draft**.
- **Sign** sets `signed` + `signed_at`; further writes return **403**.
- Key image in JSON stores **`imageId` only**; URLs come from `study_images`.

File: `apps/api/src/db/schema.ts`

### 3.2 API schema (Zod contracts + routes)

Zod in `@repo/contracts` is the API schema. Fastify validates with the same schemas; Swagger at `/documentation` is generated from them.

![API schema](./public/api.png)

| Contract                          | Used for                                                |
| --------------------------------- | ------------------------------------------------------- |
| `studySchema` / `studyListSchema` | Worklist + study header                                 |
| `studyImageListSchema`            | Filmstrip                                               |
| `reportSchema`                    | Editor load / save / sign response                      |
| `updateReportBodySchema`          | Save body (strict)                                      |
| `signReportBodySchema`            | Sign body (strict)                                      |
| `apiErrorSchema`                  | Uniform errors (`version_conflict`, `report_signed`, …) |

**Design choice:** three GETs for the study workspace (not one “workspace” payload) — smaller contracts, independent caching and error UI.

**Write path:** save and sign go through **one persist function**; routes do not update the row themselves. Stale `expectedVersion` → **409** with current document (never auto-retried). Signed report → **403**.

Also kept (not used by web baseline): `GET /api/reports/:id`, `GET /api/reports/:id/history`.

### 3.3 UI schema

Two meanings: **screen composition** and **TipTap document shape**.

#### Screens

<img src="./public/ui.png" alt="UI schema" width="480" />

| Area            | Responsibility                                                 |
| --------------- | -------------------------------------------------------------- |
| `report/editor` | Workspace, toolbar, status bar, sign/leave dialogs, laterality |
| `report/images` | Filmstrip, lightbox, TipTap `keyImage` node/view, drag/drop    |

Worklist filters live in the URL so **Back to worklist** restores them.

#### Document (stored in `reports.content`)

Allowed nodes: `doc`, `paragraph`, `text`, `heading`, `bulletList`, `orderedList`, `listItem`, `keyImage`. Marks: bold, italic.

```json
{ "type": "keyImage", "attrs": { "imageId": "…", "caption": "…" } }
```

Same image at most once. Insert at cursor (`Mod+Shift+K` or drag). Server walks the tree (depth ≤ 12, nodes ≤ 2000).

#### Client-only state (not in Postgres)

| State                                     | Where                                |
| ----------------------------------------- | ------------------------------------ |
| Baseline JSON + `expectedVersion`         | `useReportAutosave`                  |
| Saved / Saving / Couldn't save / Conflict | Status bar                           |
| Cross-tab save notify                     | `BroadcastChannel` (ignore same tab) |
| Laterality warning                        | Derived from body part + report text |

**Important UX decision:** a newer server version with different JSON shows **Conflict** (Load latest / Overwrite with mine). The editor does **not** silently `replaceDocument` on refetch — that was an agent suggestion that was rejected.

---

## 4. Tests approach

### Principles

1. **Tests sit next to the code they protect** (unit) or in a clear integration suite when they need the full app/DB.
2. Prefer **behaviour** (409 leaves the row unchanged, key image place/caption round-trip) over implementation spies.
3. **Watch mode** while coding (`pnpm test:watch`, `test:integration:watch`).
4. Do not claim green unless the suite was run.

### Where tests live

| Kind            | Location                                                     | How it runs                                             |
| --------------- | ------------------------------------------------------------ | ------------------------------------------------------- |
| API unit        | Next to source: `apps/api/src/**/*.test.ts` (also contracts) | Vitest project `api-unit`                               |
| API integration | `apps/api/tests/integration/**/*.test.ts`                    | `api-integration` · Fastify `inject` · Neon/CI Postgres |
| Web unit        | Next to components/libs: `apps/web/src/**/*.test.ts(x)`      | Project `web` · jsdom                                   |
| Web integration | Page flows: `*.integration.test.tsx` next to pages           | `web-integration` · mocked fetch                        |

Editor/autosave/conflict coverage: `apps/web/src/components/report/editor/editor.test.tsx` (unit).  
Worklist/study flows: `worklist-page.integration.test.tsx`, `study-page.integration.test.tsx`.

### What the baseline protects (API)

- Save then read returns the same document (including key image place + caption)
- Stale version → **409**, row unchanged
- Write after sign → **403**, row unchanged
- Image id from another study → **400**
- Deeply nested document → **400**
- Body over limit → **413**

### CI

GitHub Actions: Biome, typecheck, unit tests, API (+ web) integration against Postgres. Test DB must not match the dev DB identity.

---

## 5. Agents workflow and rules

### Source of truth

| Artifact                         | Role                                                |
| -------------------------------- | --------------------------------------------------- |
| Take-home brief + `AGENTS.md`    | Product and API rules                               |
| `.cursor/rules/architecture.mdc` | Feature layout, contracts, out of scope             |
| `.cursor/rules/workflow.mdc`     | Milestones, watch tests, no commit unless asked     |
| `.cursor/rules/code-review.mdc`  | Read-only review vs `main` (severity + path + line) |

### How work was split (milestones)

1. Monorepo, Turbo, Biome, health, empty web shell
2. Postgres schema, seed, studies/images/report API
3. Worklist and study page wiring
4. TipTap editor, key images, filmstrip, sign
5. Autosave, version conflicts, read-only signed state
6. Deploy (Vercel + Render + Neon) and CI
7. Go further: laterality, then operations (Sentry, resilient fetches, BroadcastChannel, expanded tests)

Cleanup that did not change product behaviour (API `config`/`db` layout, report `editor/` + `images/` folders, Swagger, watch scripts) waited until the baseline was solid.

### How results were verified

1. Start the relevant **Vitest watch** suite before edits.
2. After each milestone: lint, typecheck, unit tests; integration when the API/DB changed.
3. Manual UI: reload, second-tab conflict, sign, narrow layout.
4. For larger diffs: agent **review vs `main`** (no file edits), then a human skim, then commit.

### Where an agent was corrected

**Silent merge on refetch:** an early build called `replaceDocument` when React Query saw a newer `report.version`, which could wipe local text if another tab had saved. That was rejected in favour of **Conflict** + **Load latest** / **Overwrite with mine**, with `BroadcastChannel` so other tabs learn about saves without merging silently.

Smaller corrections: Backspace selects a neighbouring key-image block before delete; key-image UI steered to a compact figure card.

**Bottom line:** agents typed most of the code; ownership stayed on contracts, milestone order, test runs, and behaviour that had to match the brief.

---

## Optional closing

**Left out on purpose:** report history UI (API route exists), offline editing, dictation, full keyboard-only reporting, LLM impressions.

**Natural next slices:** history UI on `GET /api/reports/:id/history` · keyboard-first reporting · offline draft + online flush reusing Conflict.
