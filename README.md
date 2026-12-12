# Duolingo clone

A full-stack, gamified language-learning web app that recreates the Duolingo experience: the learning path, the lesson loop and the gamification around it.

- **Live demo:** https://duolingo.sahilsidhu.pro
- **Source:** https://github.com/SahilSidhu7/duolingo

![The learning path](docs/screenshots/learn.png)

> **Unofficial educational clone.** Built for a take-home assignment; not affiliated with or endorsed by Duolingo, Inc. None of Duolingo's artwork, fonts or sounds are used. The mascot ("Pip"), icons, favicon and course content are original, sounds are generated in the browser with WebAudio, and the font is the free Nunito.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Running locally](#running-locally)
- [Deploying to Cloudflare](#deploying-to-cloudflare)
- [Database schema](#database-schema)
- [API overview](#api-overview)
- [Game rules](#game-rules)
- [Assumptions and trade-offs](#assumptions-and-trade-offs)

## Features

**Learning**
- A learning path of units and skills laid out in a zig-zag, with locked, current and completed nodes, treasure chests and unit reviews.
- A full-screen lesson player with 5 exercise types:
  - multiple choice, including a picture-card variant
  - tap the word tiles to translate
  - match the pairs
  - fill in the blank
  - type the answer, with an accent keyboard for French
- Instant green or red feedback, a combo counter, and wrong exercises re-queued at the end of the lesson.
- Lesson-complete and streak screens, plus an out-of-hearts modal.
- Text-to-speech audio for prompts, and keyboard shortcuts: number keys to pick an answer, Enter to check or continue.
- Two courses, switched with the flag in the top bar:
  - **French** for English speakers
  - **English** for French speakers, with its instructions in French

**Gamification**
- XP, a daily goal, and streaks with streak freezes.
- Hearts that regenerate over time.
- Gems, earned in lessons and chests and spent in a mocked shop.
- A weekly Bronze League leaderboard with promotion and demotion zones.
- A profile with stats, a 7-day XP chart and tiered achievements.
- Daily quests.

**Everything else**
- Settings for the daily goal, sound, dark mode and display name. It also has **Simulate next day**, for testing streaks without waiting, and **Reset progress**.
- A responsive layout:
  - **Desktop:** a sidebar and a right-hand rail.
  - **Mobile:** a top stats bar, full-width popovers and a bottom navigation bar with every section.

## Screenshots

**Lesson player:** feedback appears the moment Check is pressed.

| Correct answer | Wrong answer |
|---|---|
| ![Correct answer with the green feedback bar](docs/screenshots/lesson-correct.png) | ![Wrong answer showing the correct solution](docs/screenshots/lesson-wrong.png) |

**End of a lesson, league and profile**

| Lesson complete | Weekly league |
|---|---|
| ![Lesson complete screen with XP, accuracy and time](docs/screenshots/lesson-complete.png) | ![Bronze League leaderboard with the promotion zone](docs/screenshots/leaderboard.png) |

| Profile | Dark mode |
|---|---|
| ![Profile with statistics and the weekly XP chart](docs/screenshots/profile.png) | ![The learning path in dark mode](docs/screenshots/dark-learn.png) |

**Mobile**

<p>
  <img src="docs/screenshots/mobile-learn.png" alt="Learning path on a phone, with the bottom navigation bar" width="260">
  &nbsp;
  <img src="docs/screenshots/mobile-lesson-correct.png" alt="A lesson on a phone, after a correct answer" width="260">
</p>

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router, TypeScript), built as a static export<br>Tailwind CSS v4, motion (animations), TanStack Query, canvas-confetti, Web Speech API |
| Backend | FastAPI (Python 3.12+) with Pydantic models |
| Database | SQLite: **Cloudflare D1** in production, a local SQLite file in development and tests |
| Hosting | One **Cloudflare Worker**: a Python Worker runs FastAPI on `/api/*`, and Workers static assets serve the frontend |
| Tests | pytest for the game rules and the full API flow; TypeScript type-checking and ESLint on the frontend |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|duolingo.sahilsidhu.pro| W[Cloudflare Worker]
  W -->|everything else| A[Static assets<br/>Next.js export]
  W -->|"/api/*"| F[FastAPI<br/>Python Worker]
  F --> D[(Cloudflare D1<br/>SQLite)]
```

**One Worker, one origin.**
- The frontend and API are served from the same domain, so no CORS setup is needed.
- A single deploy ships both.

**Placed next to the database.**
- `placement.region` in `wrangler.jsonc` runs the API in the cloud region nearest the D1 database (Asia-Pacific) instead of at the visitor's nearest edge location.
- Each request makes several sequential queries, so this saves a long round trip on every one; measured, it cut about a second per request.

**Layered backend** (`backend/src/app`):
- `routers/` (HTTP) → `services/` (game rules, no SQL) → `repositories/` (SQL) → `db.py`.
- `db.py` defines a small `Database` protocol with two adapters:
  - `D1Database` wraps the Worker binding.
  - `SqliteDatabase` serves uvicorn and pytest.
- The same application code runs in both places.

**Instant feedback, server-authoritative results.**
- Each exercise reaches the browser with its solution.
- `frontend/src/lib/grading.ts` mirrors the Python grader, so feedback appears the moment Check is pressed.
- Answers are then sent to the API in the background, in order.
- The server re-grades every answer and alone decides hearts, XP, streaks and lesson completion. If it ever disagrees with the browser, the browser adopts the server's heart count.
- The lesson result is saved as soon as the last exercise is solved, so the summary is ready by the time Continue is pressed.

**State computed on read.**
- Heart regeneration, streak breaks and freezes, and the bots' leaderboard XP are worked out from timestamps when they are read.
- So no scheduled jobs are needed.

**Simulated days.**
- A learner's "today" is the real date plus `users.day_offset`.
- *Settings → Simulate next day* moves it forward.

**Frontend:**
- Typed TanStack Query hooks (`src/hooks/queries.ts`) sit over a small fetch client (`src/lib/api.ts`).
- The lesson player is a `useReducer` state machine: answering → feedback → next exercise, then complete or failed.

### Repository layout

```
frontend/
  src/app/(main)/          learn, practice, leaderboard, quests, shop, profile, settings, more
  src/app/lesson/          full-screen lesson player
  src/components/          ui/, layout/, path/, lesson/ and lesson/exercises/
  src/hooks/, src/lib/     query hooks, API client, grading, sound, speech
  scripts/                 post-build fix for prefetch files (see below)
backend/
  src/entry.py             Worker entry point
  src/app/                 FastAPI app: routers, services, repositories, database adapters
  src/content/             course content, exercise generator, achievements, bots, demo learner
  scripts/build_seed.py    generates migrations/0002_seed.sql from src/content
  migrations/              0001_init.sql (schema), 0002_seed.sql (content and demo data)
  tests/                   pytest suite
  wrangler.jsonc           Worker config: D1 binding, static assets, placement, custom domain
```

## Running locally

You need Node 20+ and Python 3.12+.

**1. Backend** (FastAPI with a local SQLite file):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install fastapi uvicorn pytest httpx
uvicorn app.main:app --app-dir src --port 8000
```

- On first start the backend creates `backend/local.db` and applies both migrations. Set `LINGO_LOCAL_DB` to use a different file.
- Interactive API docs are at http://localhost:8000/api/v1/docs.

**2. Frontend:**

```bash
cd frontend
npm install
npm run dev                      # http://localhost:3000, proxies /api to port 8000
```

**Tests and checks:**

```bash
cd backend && python -m pytest                              # 17 tests
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

**Changing the course content.** The words and sentences live in `backend/src/content/`. After editing them, regenerate the seed migration:

```bash
cd backend && python scripts/build_seed.py
```

## Deploying to Cloudflare

Deploying also needs [uv](https://docs.astral.sh/uv/) and a Cloudflare account (`npx wrangler login`).

```bash
cd frontend && npm run build                       # static export to frontend/out
cd ../backend
uv sync                                            # installs pywrangler (workers-py)
npx wrangler d1 create lingo                       # copy the database id into wrangler.jsonc
npx wrangler d1 migrations apply lingo --remote
uv run pywrangler deploy
```

- **Local Worker:** `uv run pywrangler dev` runs the Worker against a local D1. Apply the migrations with `--local` first.
- **Prefetch files:** `npm run build` also runs `scripts/flatten-segments.mjs`.
  - Next.js exports each route's prefetch data in nested folders, but the browser requests flat, dot-joined file names.
  - The script writes those copies. Without them every link prefetch returns 404.
- **Domain:** the custom domain is bound in `wrangler.jsonc`, and its DNS is on Cloudflare.
- **Internal names:** the Worker and the D1 database are still called `lingo`, the project's working name. These names are never shown to visitors.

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

| Table | Purpose and key columns |
|---|---|
| `courses` | `learning_lang`, `from_lang`, `title`, `flag`, `ui_strings_json` (instructions in the learner's language) |
| `units` | `course_id`, `position`, `title`, `description`, `color` |
| `skills` | `unit_id`, `position`, `title`, `icon`, `kind` (lesson, chest or review), `lesson_count` |
| `lessons` | `skill_id`, `position` |
| `exercises` | `lesson_id`, `type`, `prompt`, `payload_json` (the exercise), `solution_json` (accepted answers), `tts_text`, `tts_lang` |
| `users` | profile and game state:<br>`xp_total`, `gems`<br>`hearts`, `hearts_updated_at`<br>`streak_count`, `longest_streak`, `streak_last_date`, `streak_freezes`<br>`daily_goal_xp`, `day_offset`, `active_course_id`, `settings_json`, `is_bot` |
| `user_courses` | course enrollment and XP per course |
| `user_skill_progress` | `lessons_completed`, `crowns`, `completed_at`. Whether a skill is locked, current or completed is derived from this and the path order, not stored. |
| `lesson_attempts` | `mode` (lesson or practice), `status` (in_progress, completed, failed or quit), the exercise list, answer counters, `xp_earned` |
| `attempt_answers` | every graded answer; feeds mistake-based practice |
| `xp_events` | `amount`, `source`, `local_date`; drives the daily goal, the weekly league and the 7-day chart |
| `achievements`, `user_achievements` | tiered achievement definitions and the tier each user has reached |

The 5 exercise types (`multiple_choice`, `translate`, `match_pairs`, `fill_blank`, `type_answer`) are enforced by a CHECK constraint.

## API overview

- **Base path:** `/api/v1`. Every endpoint takes and returns JSON.
- **Docs:** OpenAPI docs are served at `/api/v1/docs`.

| Method | Path | Description |
|---|---|---|
| GET | `/health` | liveness check |
| GET | `/me` | the learner: hearts and regeneration timer, streak, today's XP against the goal, gems, active course |
| PATCH | `/me/settings` | display name, daily goal, sound, dark mode, motivational messages |
| GET | `/courses` | courses and enrollment |
| PUT | `/me/course` | switch the active course |
| GET | `/path` | units and skills of the active course, with state, crowns and progress |
| POST | `/skills/{id}/attempts` | start the skill's next lesson; 403 if locked, 409 if out of hearts. Returns the exercises with their solutions. |
| POST | `/skills/{id}/chest` | open a reached chest for gems |
| POST | `/practice/attempts` | start practice built from past mistakes and completed content |
| POST | `/attempts/{id}/answers` | record and re-grade one answer. Returns whether it was correct, the solution, any typo or accent note, and the hearts left. |
| POST | `/attempts/{id}/complete` | award XP and gems; update streak, progress and achievements. Returns the lesson summary. |
| POST | `/attempts/{id}/quit` | abandon a lesson |
| POST | `/hearts/refill` | refill hearts for 350 gems |
| GET | `/leaderboard` | this week's league standings |
| GET | `/users/{username}` | profile: stats, achievements, 7-day XP, courses |
| GET | `/achievements` | all achievements with progress |
| GET | `/quests` | today's quests |
| GET, POST | `/shop`, `/shop/purchase` | mocked shop: streak freeze, heart refill |
| POST | `/debug/advance-day` | simulate the next day |
| POST | `/debug/reset` | reset the demo learner |

## Game rules

**Hearts**
- You have at most 5.
- You lose one per wrong answer in a lesson; practice never costs hearts, and finishing practice earns one back.
- One heart regenerates every 30 minutes.
- At 0 hearts the lesson stops and the out-of-hearts modal offers a refill for gems or a practice session.

**Grading**
- Answers are compared after normalizing case, punctuation, spacing, apostrophes and the œ ligature.
- Several correct phrasings can be accepted for one exercise.
- An answer that differs only in accents is accepted with a reminder.
- On typed answers, a small typo is accepted with a "You have a typo" note: one edit, or two in longer sentences.

**XP and gems**
- A lesson gives 10 XP, plus 5 if it had no mistakes; practice gives 5 XP.
- A lesson gives 5 gems; a chest gives 20.

**Streak**
- The first lesson completed each day extends the streak.
- Each missed day uses a streak freeze if you have one; otherwise the streak resets.
- Freezes cost 200 gems, and you can hold up to 2.

**Unlocks**
- Skills unlock in path order.
- A skill is complete once all of its lessons are done.

**League**
- You compete against 15 bots on XP earned this week.
- The top 5 are promoted and the bottom 3 demoted.
- Bots gain XP each day on a fixed, deterministic pattern.

**Achievements**
- Achievements are tiered, checked when a lesson is completed and celebrated on the summary screen:
  - Wildfire (streak)
  - Sage (XP)
  - Scholar (skills)
  - Sharpshooter (lessons with no mistakes)
  - Polyglot (courses)

## Assumptions and trade-offs

- **No authentication.**
  - Every request runs as the demo learner `alex_learns`, resolved in one place (`deps.get_learner`), so adding real accounts only means replacing that function.
  - The learner starts partway through the first French unit with a 6-day streak, so every feature is visible right away.
- **One shared account on the hosted demo.**
  - Every visitor sees and changes the same learner; *Settings → Reset progress* restores the starting state.
  - Starting a lesson only closes lessons left open for more than two hours, so two visitors (or two tabs) don't cut each other's lesson short.
- **Generated content.**
  - Words and sentences are written once per topic, and `build_seed.py` turns them into a fixed mix of all 5 exercise types.
  - Each course has 3 units. Each unit has 4 lesson skills, a chest and a review.
  - Across both courses that makes 78 lessons and 636 exercises.
- **Solutions reach the browser.** This is what makes feedback instant. A modified client could see the answers, but it can't fake progress, because the server re-grades everything.
- **Mocked features.** Gems and the shop work but cost nothing real. Super, speaking practice and friends are "coming soon" placeholders.
- **Audio** uses the browser's built-in text-to-speech, so the voice depends on the device.
- **Atomic writes.** D1 has no interactive transactions, so related writes are grouped into a single `db.batch()` call, which D1 applies atomically.
