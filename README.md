# Duolingo clone: a Duolingo-style language learning app

**Live demo:** https://duolingo.sahilsidhu.pro

This is a full-stack, gamified language-learning web app modelled on the Duolingo experience. It includes:
- a learning path of units and skills, with a zig-zag node layout
- a lesson player with 5 exercise types
- XP, streaks with freezes, hearts with regeneration, a daily goal and gems
- a league leaderboard, a profile with achievements, quests, a shop, settings and dark mode

There are two courses:
- **French** for English speakers
- **English** for French speakers, with its instructions written in French

You switch between them with the flag in the top bar.

> This is an unofficial educational clone built for a take-home assignment. It is not affiliated with or endorsed by Duolingo, Inc. The app carries the Duolingo name, but none of Duolingo's artwork is used. All of these are original:
> - the text wordmark (set in Nunito) and the "Pip" mascot
> - the icons, and sounds generated with WebAudio
> - the course content
>
> The font is the free Nunito.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router, TypeScript), static export<br>Tailwind CSS v4, motion (animations), TanStack Query<br>canvas-confetti, Web Speech API (text-to-speech) |
| Backend | FastAPI (Python 3.12+) with Pydantic request models |
| Database | SQLite: **Cloudflare D1** in production, a local SQLite file in dev and tests |
| Hosting | One **Cloudflare Worker**. A Python Worker runs FastAPI on `/api/*`; Workers static assets serve the Next.js export for everything else. Custom domain on Cloudflare DNS. |
| Tests | pytest: business rules, plus the API flow against SQLite |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|duolingo.sahilsidhu.pro| W[Cloudflare Worker]
  W -->|"/api/*" run_worker_first| F[FastAPI app<br/>Python Worker / Pyodide]
  W -->|everything else| A[Static assets<br/>Next.js export]
  F --> D[(Cloudflare D1<br/>SQLite)]
```

- **Same origin, so no CORS.** One `wrangler deploy` ships both the frontend and the API.
- **Placement next to the database.** `placement.region` in `wrangler.jsonc` runs the Worker in the cloud region nearest the D1 database (APAC) rather than at the visitor's edge location. Each API request makes several sequential queries, so this saves a long round trip per query.
- **Layered backend** (`backend/src/app`):
  - `routers/` (HTTP) → `services/` (business rules) → `repositories/` (SQL) → `db.py`.
  - `db.py` defines a small `Database` protocol with two adapters. `D1Database` wraps the Worker binding; `SqliteDatabase` serves uvicorn and pytest. The same code runs in both places.
- **Instant feedback, server-authoritative grading.** Each exercise is sent to the browser with its solution. `src/lib/grading.ts` mirrors the Python grader, so the green or red feedback bar appears the moment Check is pressed, with no network wait.
  - Each answer is then sent to the API in the background, in order. The API re-grades it and alone decides hearts, XP and lesson completion; if it disagrees with the browser, the browser takes the server's heart count.
  - The lesson result is saved as soon as the last exercise is solved, so the summary is ready when the learner presses Continue.
- **Lazy, time-based state.** Heart regeneration, streak breaks and freezes, and bot leaderboard XP are all computed when they are read. This means no cron jobs are needed.
- **Simulated days.** "Today" for a learner is the real date plus `users.day_offset`. *Settings → Simulate next day* lets you test streaks, freezes and the daily goal without waiting.
- **Frontend:**
  - TanStack Query hooks (`src/hooks/queries.ts`) over a typed fetch client (`src/lib/api.ts`).
  - The lesson player is a `useReducer` state machine: answering → feedback → next, complete or failed. A wrong exercise is re-queued at the end of the lesson, as on Duolingo.

### Repository layout

```
frontend/                 Next.js app
  src/app/(main)/         learn, practice, leaderboard, quests, shop, profile, settings, more
  src/app/lesson/         full-screen lesson player
  src/components/         ui/, layout/, path/, lesson/ (+ lesson/exercises/*)
  src/hooks, src/lib      query hooks, API client, sound, speech
backend/
  src/entry.py            Worker entrypoint (asgi.entrypoint(app))
  src/app/                FastAPI app: routers, services, repositories, db adapters
  src/content/            course content (topics) + exercise generator + bots/achievements
  scripts/build_seed.py   generates migrations/0002_seed.sql from src/content
  migrations/             0001_init.sql (schema), 0002_seed.sql (content + demo data)
  tests/                  pytest
  wrangler.jsonc          Worker, D1 binding, assets, custom domain
```

## Getting started (local)

Prerequisites: Node 20+ and Python 3.12+. For Worker parity or deploys you also need [uv](https://docs.astral.sh/uv/).

### 1. Backend (FastAPI + local SQLite)

```bash
cd backend
python -m venv .venv
.venv/Scripts/activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install fastapi uvicorn pytest httpx
uvicorn app.main:app --app-dir src --port 8000
```

On first start the backend creates `backend/local.db` and applies both migrations. To use a different file, set `LINGO_LOCAL_DB`.

Interactive API docs are served at http://localhost:8000/api/v1/docs.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                     # http://localhost:3000 (proxies /api -> :8000)
```

### Tests and checks

```bash
cd backend && python -m pytest          # 16 tests
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

### Regenerating seed content

Course content lives in `backend/src/content/`. After editing it, run:

```bash
cd backend && python scripts/build_seed.py   # rewrites migrations/0002_seed.sql
```

## Deploying to Cloudflare

```bash
cd frontend && npm run build                                  # -> frontend/out
cd ../backend
uv sync                                                       # installs workers-py (pywrangler)
npx wrangler d1 create lingo                                  # put the id in wrangler.jsonc
npx wrangler d1 migrations apply lingo --remote
uv run pywrangler deploy
```

- `npm run build` also runs `scripts/flatten-segments.mjs`. Next.js exports route prefetch data as nested folders, but the browser requests flat, dot-joined file names, so the script writes those copies. Without them every link prefetch returns 404.
- `uv run pywrangler dev` runs the Worker locally against a local D1. Apply the migrations first with `--local`.
- `wrangler.jsonc` binds the custom domain `duolingo.sahilsidhu.pro` as a Worker custom domain. The DNS zone is on Cloudflare.

## Database schema

```mermaid
erDiagram
  courses ||--o{ units : has
  units ||--o{ skills : has
  skills ||--o{ lessons : has
  lessons ||--o{ exercises : has
  users ||--o{ user_courses : enrolls
  courses ||--o{ user_courses : ""
  users ||--o{ user_skill_progress : tracks
  skills ||--o{ user_skill_progress : ""
  users ||--o{ lesson_attempts : makes
  lessons ||--o{ lesson_attempts : ""
  lesson_attempts ||--o{ attempt_answers : records
  exercises ||--o{ attempt_answers : ""
  users ||--o{ xp_events : earns
  users ||--o{ user_achievements : unlocks
  achievements ||--o{ user_achievements : ""
```

| Table | Purpose / key columns |
|---|---|
| `courses` | `learning_lang`, `from_lang`, `title`, `flag`, `ui_strings_json` (localized instructions) |
| `units` | `course_id`, `position`, `title`, `description`, `color` |
| `skills` | `unit_id`, `position`, `title`, `icon`, `kind` (lesson / chest / review), `lesson_count` |
| `lessons` | `skill_id`, `position` |
| `exercises` | `lesson_id`, `type`, `prompt`, `payload_json` (what the client sees), `solution_json` (server only), `tts_text`, `tts_lang` |
| `users` | profile and game state:<br>`xp_total`, `gems`<br>`hearts`, `hearts_updated_at`<br>`streak_count`, `longest_streak`, `streak_last_date`, `streak_freezes`<br>`daily_goal_xp`, `day_offset`, `active_course_id`, `settings_json`, `is_bot` |
| `user_courses` | enrollment and per-course XP |
| `user_skill_progress` | `lessons_completed`, `crowns`, `completed_at`. Skill state (locked / available / completed) is **derived** from this table and path order. |
| `lesson_attempts` | `mode` (lesson / practice), `status` (in_progress / completed / failed / quit), the exercise list, counters, `xp_earned` |
| `attempt_answers` | every graded answer, which feeds mistake-based practice |
| `xp_events` | `amount`, `source`, `local_date`. This table drives the daily goal, the weekly league and the 7-day chart. |
| `achievements`, `user_achievements` | tiered achievements (metric + `tiers_json`) and the tier each user has unlocked |

There are 5 exercise types, enforced by a CHECK constraint:
- `multiple_choice`, which includes the picture-card variant
- `translate`: tap word tiles to build the answer
- `match_pairs`
- `fill_blank`
- `type_answer`

## API overview

Base path `/api/v1`. All endpoints take and return JSON. OpenAPI docs are served at `/api/v1/docs`.

| Method | Path | Description |
|---|---|---|
| GET | `/health` | liveness check |
| GET | `/me` | learner: live hearts and regen timer, streak, today's XP vs goal, gems, active course |
| PATCH | `/me/settings` | display name, daily goal, sound, dark mode, motivational messages |
| GET | `/courses` | courses and enrollment |
| PUT | `/me/course` | switch the active course |
| GET | `/path` | units → skills with state, crowns and progress for the active course |
| POST | `/skills/{id}/attempts` | start the next lesson of a skill (403 if locked, 409 if out of hearts) → attempt with exercises, no solutions |
| POST | `/skills/{id}/chest` | open a reached chest (+gems) |
| POST | `/practice/attempts` | practice session built from past mistakes and completed content |
| POST | `/attempts/{id}/answers` | grade one answer → `correct`, `solution`, typo or accent note, hearts left, `failed` |
| POST | `/attempts/{id}/complete` | award XP and gems; update streak, progress and achievements → summary |
| POST | `/attempts/{id}/quit` | abandon an attempt |
| POST | `/hearts/refill` | refill hearts for 350 gems |
| GET | `/leaderboard` | weekly league standings, with promotion and demotion zones |
| GET | `/users/{username}` | public profile: stats, achievements, 7-day XP, courses |
| GET | `/achievements` | all achievements with progress |
| GET | `/quests` | daily quests |
| GET / POST | `/shop`, `/shop/purchase` | mocked shop: streak freeze, heart refill |
| POST | `/debug/advance-day` | simulate the next day |
| POST | `/debug/reset` | reset the demo learner |

## Game rules

- **Hearts:**
  - Max 5. You lose one per wrong answer in lessons; practice never costs hearts and earns one back.
  - One heart regenerates every 30 minutes.
  - At 0 hearts the lesson fails and the out-of-hearts modal offers a gem refill or practice.
- **Grading:**
  - Answers are normalized for case, punctuation, whitespace, apostrophes and ligatures (œ).
  - Accepted alternatives are allowed.
  - An answer that differs only in accents is accepted with a note.
  - A small typo (one OSA edit, or two in longer answers) on typed answers is accepted with a "you have a typo" note.
- **XP and gems:**
  - A lesson gives 10 XP, plus 5 if it is perfect. Practice gives 5 XP.
  - A lesson also gives 5 gems; a chest gives 20.
- **Streak:**
  - The first completed lesson of a (simulated) day extends the streak.
  - Each missed day consumes a streak freeze if you own one; otherwise the streak resets.
  - Freezes cost 200 gems, and you can hold at most 2.
- **Unlocks:** skills unlock in path order. A skill is completed once all of its lessons are done. A chest opens when you reach it.
- **League:**
  - The Bronze League is the learner plus 15 bots, ranked by XP this week.
  - The top 5 are promoted and the bottom 3 are demoted.
  - Bot XP grows deterministically each day.
- **Achievements** are tiered, unlock when a lesson is completed and are celebrated on the completion screen:
  - Wildfire (streak)
  - Sage (XP)
  - Scholar (skills)
  - Sharpshooter (perfect lessons)
  - Polyglot (courses)

## Assumptions and trade-offs

- **No authentication.** A single demo learner, `alex_learns` (user 1), is resolved by one dependency (`deps.get_learner`), so real auth would only need to replace that function.
  - The demo learner starts partway through Unit 1 of French with a 6-day streak, so every feature can be seen right away.
  - *Settings → Reset progress* restores that state.
- **One shared demo account on the hosted site.** Every visitor sees and changes the same learner. Use Reset to return to the starting state.
- **Generated content.** Vocabulary and sentences are written once per topic, and `build_seed.py` turns them into a deterministic mix of all 5 exercise types. In total that is 3 units per course, 12 skills and 636 exercises across both courses.
- **Mocked features.** Gems, the shop, Super, speaking exercises and friends are mocked or shown as placeholders.
- **Audio** uses the browser's Web Speech API, so voice quality depends on the device.
- **D1 has no interactive transactions.** Multi-row writes go through `db.batch()`, which D1 runs atomically.
