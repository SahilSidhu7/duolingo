"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageSpinner } from "@/components/ui/Spinner";

export default function Home() {
  const router = useRouter();
  useEffect(() => router.replace("/learn/"), [router]);
  return <PageSpinner />;
}
