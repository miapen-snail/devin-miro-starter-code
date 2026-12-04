import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getProfile } from "@/lib/store";
import { RasinShell } from "@/app/RasinShell";
import { areaCookie, studyArea } from "@/app/study-areas";
import { SampleCard, SearchCard } from "./StudyCards";

export const metadata: Metadata = { title: "What I'm studying" };

export default function NewSessionPage() {
  return (
    <RasinShell step={2} back="/onboard">
      <h1 className="text-2xl font-bold">What are you studying? 📚</h1>
      <Suspense fallback={<p>Loading…</p>}><StudyOptions /></Suspense>
    </RasinShell>
  );
}

async function StudyOptions() {
  const [profile, cookieStore] = await Promise.all([getProfile(), cookies()]);
  if (!profile) redirect("/onboard");
  const area = studyArea(cookieStore.get(areaCookie)?.value);
  return (
    <>
      <SearchCard area={area.label} />
      <div className="flex items-center gap-3 text-sm text-ink-muted before:flex-1 before:border-t before:border-line after:flex-1 after:border-t after:border-line">or</div>
      <SampleCard />
    </>
  );
}
