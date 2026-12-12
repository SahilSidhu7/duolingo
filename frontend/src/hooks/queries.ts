"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Me } from "@/lib/types";

export const keys = {
  me: ["me"] as const,
  path: ["path"] as const,
  courses: ["courses"] as const,
  leaderboard: ["leaderboard"] as const,
  quests: ["quests"] as const,
  shop: ["shop"] as const,
  profile: (u: string) => ["profile", u] as const,
};

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.me, refetchInterval: 60_000 });
export const usePath = () => useQuery({ queryKey: keys.path, queryFn: api.path });
export const useCourses = () => useQuery({ queryKey: keys.courses, queryFn: api.courses });
export const useLeaderboard = () => useQuery({ queryKey: keys.leaderboard, queryFn: api.leaderboard });
export const useQuests = () => useQuery({ queryKey: keys.quests, queryFn: api.quests });
export const useShop = () => useQuery({ queryKey: keys.shop, queryFn: api.shop });
export const useProfile = (username: string | undefined) =>
  useQuery({ queryKey: keys.profile(username ?? ""), queryFn: () => api.profile(username!), enabled: !!username });

/** Refetch everything that depends on learner progress. */
export function useInvalidateProgress() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "courses" });
}

/** Mutation that returns a fresh `Me` and refreshes all progress views. */
function useMeMutation<A>(fn: (arg: A) => Promise<Me>) {
  const qc = useQueryClient();
  const invalidate = useInvalidateProgress();
  return useMutation({
    mutationFn: fn,
    onSuccess: (me) => {
      qc.setQueryData(keys.me, me);
      invalidate();
    },
  });
}

export const useSwitchCourse = () => useMeMutation(api.switchCourse);
export const useUpdateSettings = () => useMeMutation(api.updateSettings);
export const useRefillHearts = () => useMeMutation(() => api.refillHearts());
export const useAdvanceDay = () => useMeMutation(() => api.advanceDay());
export const useResetProgress = () => useMeMutation(() => api.reset());
