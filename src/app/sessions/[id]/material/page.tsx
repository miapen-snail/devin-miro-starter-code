import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RasinShell } from "@/app/RasinShell";
import { areaCookie, studyArea } from "@/app/study-areas";
import { getSession } from "@/lib/store";
import { SampleCard, SearchCard } from "../../new/StudyCards";
import { readStudyText } from "../../new/fresh-study";
import { ReadingMaterial } from "./ReadingMaterial";

export const metadata: Metadata = { title: "What I'm studying" };

export default function MaterialPage({ params, searchParams }: PageProps<"/sessions/[id]/material">) {
  return (
    <RasinShell step={2} back="/sessions/new">
      <h1 className="text-2xl font-bold">What are you studying? 📚</h1>
      <Suspense fallback={<p>Loading…</p>}>
        {Promise.all([params, searchParams]).then(([{ id }, query]) => <Material id={id} fallback={query.search === "unavailable"} />)}
      </Suspense>
    </RasinShell>
  );
}

async function Material({ id, fallback }: { id: string; fallback: boolean }) {
  const [session, cookieStore] = await Promise.all([getSession(id), cookies()]);
  if (!session) notFound();
  const { material } = session;
  const fresh = readStudyText(material.text);
  const area = studyArea(cookieStore.get(areaCookie)?.value);
  return (
    <>
      {fallback && <p role="status" className="rounded-control border border-progress bg-warning-soft p-3 text-sm">Fresh search isn’t available right now, so we loaded the sample notes for you.</p>}
      {!fresh ? (
        <>
          <SearchCard area={area.label} />
          <div className="flex items-center gap-3 text-sm text-ink-muted before:flex-1 before:border-t before:border-line after:flex-1 after:border-t after:border-line">or</div>
          <SampleCard active />
        </>
      ) : (
        <section className="grid gap-3">
          <h2 className="font-bold text-accent">Fresh notes: {fresh.label}</h2>
          {fresh.notes.map((note) => (
            <article key={note.url} className="rasin-card p-4">
              <h3 className="font-bold">{note.title}</h3>
              <p className="mt-1 text-sm">{note.text}</p>
              <a className="mt-2 inline-block text-sm font-bold text-accent underline" href={note.url} target="_blank" rel="noreferrer">{note.source} ↗</a>
            </article>
          ))}
        </section>
      )}
      {material.status === "ready" ? (
        <Link className="rasin-primary mt-auto" href={`/sessions/${id}/practice`} data-step="start-practice">Start Practice →</Link>
      ) : <ReadingMaterial sessionId={id} status={material.status} error={material.error} />}
      {fresh && <SampleCard />}
    </>
  );
}
