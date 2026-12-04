"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ai } from "@/lib/ai";
import { createSession, updateSession } from "@/lib/store";
import { areaCookie, studyArea } from "../../study-areas";
import { questionsFromNotes, readRecentSources, rememberSources, searchNotes, studyText } from "./fresh-study";

async function sampleSession() {
  const text = await readFile(path.join(process.cwd(), "fixtures", "sample-material.md"), "utf8");
  return createSession({ kind: "text", title: "Sample material", text });
}

export async function useSample(): Promise<never> {
  const session = await sampleSession();
  redirect(`/sessions/${session.id}/material`);
}

export async function searchStudy(): Promise<never> {
  const cookieStore = await cookies();
  const area = studyArea(cookieStore.get(areaCookie)?.value);
  const recentCookie = `rasin-recent-${area.id}`;
  const recent = readRecentSources(cookieStore.get(recentCookie)?.value);
  const mock = ai.name.split(":")[0] === "mock";
  const notes = await searchNotes(area, recent);
  const questions = mock ? questionsFromNotes(notes, area.id === "current-events") : null;
  if (notes.length < 2 || (mock && !questions)) {
    const sample = await sampleSession();
    redirect(`/sessions/${sample.id}/material?search=unavailable`);
  }

  const title = `Fresh search: ${area.label}`;
  const session = await createSession({ kind: "text", title, text: studyText(area.label, notes) });
  if (questions) {
    await updateSession(session.id, (s) => ({
      ...s,
      material: {
        ...s.material,
        status: "ready",
        summary: `Fresh notes for ${area.label}. Open a source to keep exploring.`,
        key_ideas: notes.map((note, i) => ({ id: `k${i + 1}`, title: note.title, explanation: note.text })),
      },
      practice: {
        ...s.practice,
        status: "ready",
        questions: questions.map((q, i) => ({
          ...q, id: `q${i + 1}`, position: i + 1, check_status: "passed", check_notes: null,
        })),
      },
    }));
  }
  cookieStore.set(recentCookie, rememberSources(notes, recent), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 });
  redirect(`/sessions/${session.id}/material`);
}
