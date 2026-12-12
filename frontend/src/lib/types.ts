// Shapes returned by the FastAPI backend (see backend/src/app/routers).

export type Course = {
  id: number;
  code: string;
  title: string;
  flag: string;
  learning_lang: string;
  from_lang: string;
};

export type Settings = {
  sound_effects: boolean;
  dark_mode: boolean;
  motivational_messages: boolean;
};

export type Me = {
  id: number;
  username: string;
  display_name: string;
  avatar_color: string;
  created_at: string;
  gems: number;
  xp_total: number;
  hearts: { count: number; max: number; next_heart_at: string | null; regen_minutes: number; refill_cost: number };
  streak: { count: number; longest: number; freezes: number; active_today: boolean };
  daily_goal: { goal: number; today_xp: number };
  active_course: Course | null;
  courses: (Course & { xp: number })[];
  settings: Settings;
  today: string;
  now: string;
  day_offset: number;
};

export type SkillState = "completed" | "active" | "locked";

export type PathSkill = {
  id: number;
  position: number;
  title: string;
  icon: string;
  kind: "lesson" | "chest" | "review";
  lesson_count: number;
  lessons_completed: number;
  crowns: number;
  state: SkillState;
};

export type PathUnit = {
  id: number;
  position: number;
  title: string;
  description: string;
  color: UnitColor;
  skills: PathSkill[];
};

export type UnitColor = "green" | "purple" | "blue";

export type LearningPath = { course: Course; units: PathUnit[] };

export type ExerciseType = "multiple_choice" | "translate" | "match_pairs" | "fill_blank" | "type_answer";

export type Option = { id: number; text: string; emoji: string | null };
export type Tile = { id: number; text: string };
export type PairItem = { id: number; text: string; pair: number };

export type Exercise =
  | ExerciseBase<"multiple_choice", { variant: "picture" | "text" | "sentence"; text?: string; options: Option[] }>
  | ExerciseBase<"translate", { text: string; tiles: Tile[] }>
  | ExerciseBase<"match_pairs", { left: PairItem[]; right: PairItem[] }>
  | ExerciseBase<"fill_blank", { before: string; after: string; options: string[]; translation: string }>
  | ExerciseBase<"type_answer", { text: string; answer_lang: string }>;

type ExerciseBase<T extends ExerciseType, P> = {
  id: number;
  type: T;
  prompt: string;
  payload: P;
  solution: Solution;
  tts_text: string | null;
  tts_lang: string | null;
};

/** Correct answer, shipped with the exercise for instant feedback (the server re-grades). */
export type Solution = {
  display?: string;
  option_id?: number;
  answers?: string[];
  answer?: string;
  pairs?: Record<string, number>;
};

export type ExerciseResponse =
  | { option_id: number }
  | { text: string }
  | { pairs: [number, number][] };

export type Attempt = {
  attempt_id: number;
  mode: "lesson" | "practice";
  skill: { id: number; title: string; kind: string; lesson_count: number } | null;
  lesson_position: number | null;
  exercises: Exercise[];
  hearts: number;
};

export type AnswerResult = {
  correct: boolean;
  note: string | null;
  solution: string | null;
  hearts: number;
  next_heart_at: string | null;
  out_of_hearts: boolean;
};

export type Achievement = {
  key: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  tier: number;
  max_tier: number;
  progress: number;
  goal: number;
  reached_threshold?: number;
};

export type LessonSummary = {
  xp_earned: number;
  gems_earned: number;
  perfect: boolean;
  mistakes: number;
  accuracy: number;
  duration_seconds: number;
  streak: { count: number; extended: boolean };
  daily_goal: { goal: number; before: number; after: number; reached_now: boolean };
  hearts: number;
  skill: {
    id: number;
    title: string;
    lessons_completed: number;
    lesson_count: number;
    crowns: number;
    completed_now: boolean;
  } | null;
  achievements: Achievement[];
};

export type LeaderboardEntry = {
  rank: number;
  user_id: number;
  username: string;
  display_name: string;
  avatar_color: string;
  xp: number;
  is_me: boolean;
  zone: "promotion" | "safe" | "demotion";
};

export type Leaderboard = {
  league: { name: string; tier: string };
  week_start: string;
  ends_at: string;
  promote_top: number;
  demote_bottom: number;
  entries: LeaderboardEntry[];
};

export type Profile = {
  username: string;
  display_name: string;
  avatar_color: string;
  joined: string;
  is_me: boolean;
  is_bot: boolean;
  stats: { streak: number; longest_streak: number; xp_total: number; league: string; skills_completed: number };
  courses: (Course & { xp: number })[];
  achievements: Achievement[];
  week_xp: { date: string; xp: number }[];
  active_days: string[];
};

export type Quest = { key: string; title: string; icon: string; progress: number; goal: number };

export type ShopItem = {
  key: "heart_refill" | "streak_freeze";
  title: string;
  description: string;
  cost: number;
  icon: string;
  available: boolean;
  owned?: number;
  max?: number;
};

export type CourseListing = Course & { enrolled: boolean; active: boolean };
