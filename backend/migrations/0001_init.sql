-- Lingo schema (SQLite / Cloudflare D1)
-- Content tables: courses → units → skills → lessons → exercises
-- Learner tables: users, user_courses, user_skill_progress, lesson_attempts,
--                 attempt_answers, xp_events, user_achievements

PRAGMA foreign_keys = ON;

CREATE TABLE courses (
    id              INTEGER PRIMARY KEY,
    code            TEXT    NOT NULL UNIQUE,          -- e.g. 'fr-en' (learning-from)
    learning_lang   TEXT    NOT NULL,                 -- ISO 639-1 of the language taught
    from_lang       TEXT    NOT NULL,                 -- language the instructions are in
    title           TEXT    NOT NULL,
    flag            TEXT    NOT NULL,                 -- flag key used by the UI
    ui_strings_json TEXT    NOT NULL DEFAULT '{}'     -- per-course exercise instructions
);

CREATE TABLE units (
    id          INTEGER PRIMARY KEY,
    course_id   INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    position    INTEGER NOT NULL,
    title       TEXT    NOT NULL,
    description TEXT    NOT NULL,
    color       TEXT    NOT NULL,                     -- theme key: green, purple, blue, ...
    UNIQUE (course_id, position)
);

CREATE TABLE skills (
    id           INTEGER PRIMARY KEY,
    unit_id      INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
    position     INTEGER NOT NULL,
    title        TEXT    NOT NULL,
    icon         TEXT    NOT NULL,                    -- icon key: star, book, dumbbell, ...
    kind         TEXT    NOT NULL CHECK (kind IN ('lesson', 'chest', 'review')),
    lesson_count INTEGER NOT NULL DEFAULT 0,
    UNIQUE (unit_id, position)
);

CREATE TABLE lessons (
    id       INTEGER PRIMARY KEY,
    skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    UNIQUE (skill_id, position)
);

CREATE TABLE exercises (
    id            INTEGER PRIMARY KEY,
    lesson_id     INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    position      INTEGER NOT NULL,
    type          TEXT    NOT NULL CHECK (type IN
                    ('multiple_choice', 'translate', 'match_pairs', 'fill_blank', 'type_answer')),
    prompt        TEXT    NOT NULL,                   -- instruction shown above the exercise
    payload_json  TEXT    NOT NULL,                   -- what the client renders (no answers)
    solution_json TEXT    NOT NULL,                   -- never sent before the learner answers
    tts_text      TEXT,                               -- text to read aloud, if any
    tts_lang      TEXT,                               -- BCP-47 voice, e.g. fr-FR
    UNIQUE (lesson_id, position)
);

CREATE TABLE users (
    id                INTEGER PRIMARY KEY,
    username          TEXT    NOT NULL UNIQUE,
    display_name      TEXT    NOT NULL,
    avatar_color      TEXT    NOT NULL,
    is_bot            INTEGER NOT NULL DEFAULT 0,
    created_at        TEXT    NOT NULL,               -- ISO-8601 UTC
    active_course_id  INTEGER REFERENCES courses(id),
    xp_total          INTEGER NOT NULL DEFAULT 0,
    gems              INTEGER NOT NULL DEFAULT 0,
    hearts            INTEGER NOT NULL DEFAULT 5,
    hearts_updated_at TEXT,                           -- base time for lazy regeneration
    streak_count      INTEGER NOT NULL DEFAULT 0,
    longest_streak    INTEGER NOT NULL DEFAULT 0,
    streak_last_date  TEXT,                           -- YYYY-MM-DD of last streak-extending day
    streak_freezes    INTEGER NOT NULL DEFAULT 0,
    daily_goal_xp     INTEGER NOT NULL DEFAULT 20,
    day_offset        INTEGER NOT NULL DEFAULT 0,     -- simulated days ahead of the real clock
    settings_json     TEXT    NOT NULL DEFAULT '{}'
);

CREATE TABLE user_courses (
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id   INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    enrolled_at TEXT    NOT NULL,
    xp          INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, course_id)
);

CREATE TABLE user_skill_progress (
    user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id          INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    lessons_completed INTEGER NOT NULL DEFAULT 0,
    crowns            INTEGER NOT NULL DEFAULT 0,
    completed_at      TEXT,
    PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE lesson_attempts (
    id            INTEGER PRIMARY KEY,
    user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id     INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    mode          TEXT    NOT NULL CHECK (mode IN ('lesson', 'practice')),
    status        TEXT    NOT NULL DEFAULT 'in_progress'
                    CHECK (status IN ('in_progress', 'completed', 'failed', 'quit')),
    exercise_ids  TEXT    NOT NULL,                   -- JSON array; practice sessions mix lessons
    started_at    TEXT    NOT NULL,
    finished_at   TEXT,
    correct_count INTEGER NOT NULL DEFAULT 0,
    mistake_count INTEGER NOT NULL DEFAULT 0,
    hearts_lost   INTEGER NOT NULL DEFAULT 0,
    xp_earned     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE attempt_answers (
    id          INTEGER PRIMARY KEY,
    attempt_id  INTEGER NOT NULL REFERENCES lesson_attempts(id) ON DELETE CASCADE,
    exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    response_json TEXT  NOT NULL,
    is_correct  INTEGER NOT NULL,
    answered_at TEXT    NOT NULL
);

CREATE TABLE xp_events (
    id         INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id  INTEGER REFERENCES courses(id),
    amount     INTEGER NOT NULL,
    source     TEXT    NOT NULL,                      -- lesson | practice | bot
    local_date TEXT    NOT NULL,                      -- learner's (simulated) calendar day
    created_at TEXT    NOT NULL
);

CREATE TABLE achievements (
    id          INTEGER PRIMARY KEY,
    key         TEXT    NOT NULL UNIQUE,
    title       TEXT    NOT NULL,
    description TEXT    NOT NULL,                     -- '{n}' is replaced by the tier threshold
    icon        TEXT    NOT NULL,
    color       TEXT    NOT NULL,
    metric      TEXT    NOT NULL,                     -- streak | xp | skills | perfect | courses
    tiers_json  TEXT    NOT NULL                      -- JSON array of ascending thresholds
);

CREATE TABLE user_achievements (
    user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id INTEGER NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
    tier           INTEGER NOT NULL,                  -- highest tier reached (1-based)
    unlocked_at    TEXT    NOT NULL,
    PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX idx_units_course        ON units(course_id);
CREATE INDEX idx_skills_unit         ON skills(unit_id);
CREATE INDEX idx_lessons_skill       ON lessons(skill_id);
CREATE INDEX idx_exercises_lesson    ON exercises(lesson_id);
CREATE INDEX idx_attempts_user       ON lesson_attempts(user_id, status);
CREATE INDEX idx_answers_attempt     ON attempt_answers(attempt_id);
CREATE INDEX idx_answers_exercise    ON attempt_answers(exercise_id, is_correct);
CREATE INDEX idx_xp_user_date        ON xp_events(user_id, local_date);
CREATE INDEX idx_xp_date             ON xp_events(local_date);
