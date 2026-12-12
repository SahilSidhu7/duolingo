"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { PageSpinner } from "@/components/ui/Spinner";

function LessonRoute() {
  const params = useSearchParams();
  const skill = Number(params.get("skill"));
  const practice = params.get("practice") === "1" || !skill;
  // Keyed by the query so moving from a lesson to practice starts a fresh player.
  return (
    <LessonPlayer
      key={params.toString()}
      source={practice ? { kind: "practice" } : { kind: "skill", skillId: skill }}
    />
  );
}

export default function LessonPage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <LessonRoute />
    </Suspense>
  );
}
