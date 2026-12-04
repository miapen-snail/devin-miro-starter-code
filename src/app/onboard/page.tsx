import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { mission } from "@mission";
import { getProfile } from "@/lib/store";
import { RasinShell } from "../RasinShell";
import { areaCookie, studyArea, studyAreas } from "../study-areas";
import { saveOnboarding } from "./actions";

export const metadata: Metadata = { title: "Get to know me" };

export default function OnboardPage() {
  return (
    <RasinShell step={1}>
      <h1 className="text-2xl font-bold">Tell us about yourself 🌺</h1>
      <Suspense fallback={<p>Loading…</p>}><OnboardForm /></Suspense>
    </RasinShell>
  );
}

async function OnboardForm() {
  const [profile, cookieStore] = await Promise.all([getProfile(), cookies()]);
  const area = studyArea(cookieStore.get(areaCookie)?.value);

  return (
    <form action={saveOnboarding} className="flex flex-1 flex-col gap-5">
      <div className="rasin-card grid gap-4 p-5">
        <label className="grid gap-1.5 text-sm font-bold">
          Your name
          <input className="rasin-input font-normal" name="name" required maxLength={40} defaultValue={profile?.learnerName ?? mission.learner.name} />
        </label>
        <label className="grid gap-1.5 text-sm font-bold">
          What are you learning?
          <input className="rasin-input font-normal" name="topic" maxLength={120} defaultValue={profile?.topic ?? mission.topic} />
        </label>
        <label className="grid gap-1.5 text-sm font-bold">
          Why are you learning?
          <textarea className="rasin-input resize-y font-normal" name="goal" rows={3} maxLength={200} defaultValue={profile?.goal ?? mission.learner.goal} />
        </label>
        <fieldset className="grid grid-cols-[1fr_1.15fr_1.25fr] gap-1.5">
          <legend className="mb-2 text-sm font-bold">What part of Haitian culture do you want to explore?</legend>
          {studyAreas.map((option) => (
            <label key={option.id} className="relative cursor-pointer">
              <input className="peer sr-only" type="radio" name="area" value={option.id} defaultChecked={area.id === option.id} />
              <span className="grid h-full place-items-center rounded-full border border-line bg-[#f5ede0] px-1 py-2.5 text-center text-xs font-bold text-ink-muted peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">{option.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <button className="rasin-primary mt-auto" type="submit" data-step="save-profile">Save &amp; Continue →</button>
    </form>
  );
}
