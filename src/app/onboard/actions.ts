"use server";

import { cookies } from "next/headers";
import { mission } from "@mission";
import { areaCookie, studyArea } from "../study-areas";
import { redirect } from "next/navigation";
import { saveProfile } from "@/lib/store";

/** Saves who the app is for (data/profile.json), then home. */
export async function saveOnboarding(form: FormData): Promise<void> {
  const clean = (key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);
  const learnerName = clean("name", 40);
  if (!learnerName) return;
  await saveProfile({
    learnerName,
    persona: mission.learner.persona,
    goal: clean("goal", 200),
    topic: clean("topic", 120),
    level: mission.level,
    createdAt: new Date().toISOString(),
  });
  (await cookies()).set(areaCookie, studyArea(clean("area", 32)).id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 31536000 });
  redirect("/");
}
