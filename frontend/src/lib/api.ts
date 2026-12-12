import type {
  AnswerResult,
  Attempt,
  CourseListing,
  ExerciseResponse,
  LearningPath,
  Leaderboard,
  LessonSummary,
  Me,
  Profile,
  Quest,
  Settings,
  ShopItem,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    headers: { "Content-Type": "application/json", ...(rest.headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (!res.ok) {
    let code = "http_error";
    let message = res.statusText;
    try {
      const body = await res.json();
      code = body?.error?.code ?? code;
      message = body?.error?.message ?? body?.detail?.[0]?.msg ?? message;
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(res.status, code, message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  me: () => request<Me>("/me"),
  updateSettings: (body: Partial<Settings> & { display_name?: string; daily_goal_xp?: number }) =>
    request<Me>("/me/settings", { method: "PATCH", json: body }),
  courses: () => request<CourseListing[]>("/courses"),
  switchCourse: (courseId: number) => request<Me>("/me/course", { method: "PUT", json: { course_id: courseId } }),
  path: () => request<LearningPath>("/path"),

  startSkill: (skillId: number) => request<Attempt>(`/skills/${skillId}/attempts`, { method: "POST" }),
  startPractice: () => request<Attempt>("/practice/attempts", { method: "POST" }),
  openChest: (skillId: number) =>
    request<{ gems_earned: number; gems: number }>(`/skills/${skillId}/chest`, { method: "POST" }),
  answer: (attemptId: number, exerciseId: number, response: ExerciseResponse) =>
    request<AnswerResult>(`/attempts/${attemptId}/answers`, {
      method: "POST",
      json: { exercise_id: exerciseId, response },
    }),
  complete: (attemptId: number) => request<LessonSummary>(`/attempts/${attemptId}/complete`, { method: "POST" }),
  quit: (attemptId: number) => request<{ status: string }>(`/attempts/${attemptId}/quit`, { method: "POST" }),

  refillHearts: () => request<Me>("/hearts/refill", { method: "POST", json: { method: "gems" } }),
  leaderboard: () => request<Leaderboard>("/leaderboard"),
  profile: (username: string) => request<Profile>(`/users/${encodeURIComponent(username)}`),
  quests: () => request<Quest[]>("/quests"),
  shop: () => request<{ gems: number; items: ShopItem[] }>("/shop"),
  purchase: (item: ShopItem["key"]) =>
    request<{ item: string; gems: number }>("/shop/purchase", { method: "POST", json: { item } }),

  advanceDay: () => request<Me>("/debug/advance-day", { method: "POST" }),
  reset: () => request<Me>("/debug/reset", { method: "POST" }),
};
