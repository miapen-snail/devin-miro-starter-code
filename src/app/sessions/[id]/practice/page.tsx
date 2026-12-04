import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { mission } from "@mission";
import { RasinShell } from "@/app/RasinShell";
import { features } from "@/features";
import { getSession } from "@/lib/store";
import { FlashcardInput } from "./FlashcardInput";
import { QuizForm } from "./QuizForm";
import { StartingPractice } from "./StartingPractice";
import { submitAnswers } from "./actions";

export const metadata: Metadata = { title: "Practice" };

export default function PracticePage({ params }: PageProps<"/sessions/[id]/practice">) {
  return (
    <Suspense fallback={<RasinShell step={3}><p>Loading…</p></RasinShell>}>
      {params.then(({ id }) => <Practice id={id} />)}
    </Suspense>
  );
}

async function Practice({ id }: { id: string }) {
  const session = await getSession(id);
  if (!session) notFound();
  if (session.material.status !== "ready") redirect(`/sessions/${id}/material`);
  const { practice } = session;

  return (
    <RasinShell step={3} back={`/sessions/${id}/material`} sessionId={id} canViewResults={session.results.status === "ready"}>
      {practice.status !== "ready" ? (
        <StartingPractice sessionId={id} status={practice.status} error={practice.error} count={mission.practice.count} />
      ) : (
        <QuizForm action={submitAnswers.bind(null, id)} ids={practice.questions.map((q) => q.id)}>
          {practice.questions.map((q) => {
            const name = `q_${q.id}`;
            return (
              <section key={q.id} tabIndex={-1} aria-label={`Question ${q.position}`} className="w-full shrink-0 snap-start px-0.5 pb-2 focus:outline-none">
                <fieldset data-question-type={q.type} className="rasin-card relative grid gap-4 p-5">
                  <legend className="sr-only">Question {q.position}</legend>
                  <p className="text-lg font-bold">{q.prompt}</p>
                  {q.check_status === "flagged" && <span className="text-sm font-bold text-warning">Needs a look</span>}
                  {q.type === "multiple_choice" && q.choices && (
                    <div className="grid gap-2">
                      {Object.entries(q.choices).map(([letter, text]) => (
                        <label key={letter} className="relative cursor-pointer">
                          <input type="radio" name={name} value={letter} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" defaultChecked={session.answers[q.id] === letter} />
                          <span className="flex min-h-12 items-center gap-2 rounded-full border border-line py-2.5 pr-8 pl-4 text-sm peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:outline-2 peer-focus-visible:outline-focus">
                            <span className="font-bold">{letter})</span> {text}
                          </span>
                          <span className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 font-bold text-accent peer-checked:block" aria-hidden="true">✓</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {q.type === "fill_in" && <input className="rasin-input" name={name} placeholder="Your answer" defaultValue={session.answers[q.id]} />}
                  {(q.type === "short_answer" || q.type === "scenario") && <textarea className="rasin-input" name={name} placeholder="Your answer" rows={3} defaultValue={session.answers[q.id]} />}
                  {q.type === "flashcard" && <FlashcardInput name={name} answer={q.answer} />}
                </fieldset>
                <div className="mt-4">
                  {features.map((f) => f.Practice ? <f.Practice key={f.id} question={q} /> : null)}
                </div>
              </section>
            );
          })}
        </QuizForm>
      )}
    </RasinShell>
  );
}
