"use client";

import { LearningPath } from "@/components/path/LearningPath";
import { PageSpinner } from "@/components/ui/Spinner";
import { usePath } from "@/hooks/queries";

export default function LearnPage() {
  const { data, error, refetch } = usePath();
  if (error)
    return (
      <div className="py-20 text-center">
        <p className="mb-4 text-muted">Couldn&apos;t load your path.</p>
        <button className="font-extrabold uppercase text-blue" onClick={() => refetch()}>
          Try again
        </button>
      </div>
    );
  if (!data) return <PageSpinner />;
  return <LearningPath path={data} />;
}
