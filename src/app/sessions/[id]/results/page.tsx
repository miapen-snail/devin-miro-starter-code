import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { mission } from "@mission";
import { RasinShell } from "@/app/RasinShell";
import { features } from "@/features";
import { getProfile, getSession, type PracticeQuestion } from "@/lib/store";
import { readStudyText } from "../../new/fresh-study";
import { EvaluatingAnswers } from "./EvaluatingAnswers";
import { tryNewSet } from "./actions";

export const metadata: Metadata = { title: "How did I do" };

export default function ResultsPage({ params }: PageProps<"/sessions/[id]/results">) {
  return (
    <Suspense fallback={<RasinShell step={4}><p>Loading…</p></RasinShell>}>
      {params.then(({ id }) => <Results id={id} />)}
    </Suspense>
  );
}

function answerText(question: PracticeQuestion, answer?: string) {
  if (!answer?.trim()) return "No answer yet";
  if (/^Which year did Haiti gain independence,/.test(question.prompt) && question.choices?.[answer]) {
    return `Haiti gained independence in ${question.choices[answer]}`;
  }
  return question.choices?.[answer] ?? answer;
}

async function Results({ id }: { id: string }) {
  const [session, profile] = await Promise.all([getSession(id), getProfile()]);
  if (!session) notFound();
  if (session.practice.status !== "ready") redirect(`/sessions/${id}/practice`);
  const { results } = session;
  const fresh = readStudyText(session.material.text);
  const ideaOrder = new Map(session.material.key_ideas.map(({ id }, index) => [id, index]));
  const questions = [...session.practice.questions].sort((a, b) =>
    (ideaOrder.get(a.key_idea_id ?? "") ?? a.position) - (ideaOrder.get(b.key_idea_id ?? "") ?? b.position)
  );
  const byId = new Map(results.items.map((item) => [item.question_id, item]));
  const right = results.items.filter((item) => item.result === "right").length;
  const score = questions.length ? Math.round(100 * right / questions.length) : 0;
  const missedFood = questions.some((q) => q.prompt === "Which statement about griot is true?" && byId.get(q.id)?.result !== "right");
  const nextNote = fresh?.notes.find((_, i) => results.items.find((item) => item.question_id === `q${i + 1}`)?.result !== "right") ?? fresh?.notes[0];

  return (
    <RasinShell step={4} back={`/sessions/${id}/practice`} sessionId={id} canViewResults>
      {results.status !== "ready" ? (
        <EvaluatingAnswers sessionId={id} status={results.status} error={results.error} />
      ) : (
        <>
          <div data-step="results-summary" className="grid gap-4">
            <div className="text-center">
              <h1 className="text-5xl font-bold text-accent">{right} / {questions.length} <span className="text-3xl">🎉</span></h1>
              <p className="mt-2 text-sm">Great job, {profile?.learnerName ?? mission.learner.name}! You&apos;re connecting with your roots.</p>
            </div>
            <div role="progressbar" aria-label="Answers correct" aria-valuenow={score} className="h-4 rounded-full bg-line">
              <div className="h-full rounded-full bg-progress" style={{ width: `${score}%` }} />
            </div>
          </div>
          <section className="rasin-card grid gap-2 p-4">
            <h2 className="mb-1 font-bold text-accent">Results Breakdown</h2>
            {questions.map((q) => {
              const result = byId.get(q.id);
              const success = result?.result === "right";
              const fact = <><strong>💡 Fun fact:</strong> {q.explanation}</>;
              return (
                <div key={q.id} className="grid gap-2">
                  <div className={`flex items-start gap-2 rounded-control px-3 py-2 text-sm ${success ? "bg-success-soft" : "bg-danger-soft"}`}>
                    <span role="img" aria-label={success ? "Right" : result?.result === "almost" ? "Almost" : "Not yet"}>{success ? "✅" : result?.result === "almost" ? "🟠" : "❌"}</span>
                    <span>{answerText(q, result?.learner_answer)}</span>
                  </div>
                  {success ? (
                    <details className="rounded-control bg-warning-soft px-3 py-1 text-xs">
                      <summary className="cursor-pointer font-bold text-warning">💡 Fun fact</summary>
                      <p className="mt-1">{q.explanation}</p>
                    </details>
                  ) : <p className="rounded-control border-l-4 border-progress bg-warning-soft px-3 py-2 text-sm">{fact}</p>}
                </div>
              );
            })}
          </section>
          <section className="rasin-card grid gap-1 border-2 border-accent p-4">
            <h2 className="font-bold text-accent">🌟 Explore next{missedFood ? ": Haitian Food & Recipes" : nextNote ? `: ${nextNote.title}` : ""}</h2>
            {missedFood ? (
              <p className="text-sm">The food question is a good one to revisit — let&apos;s go deeper! Try learning about traditional Haitian recipes and the stories behind them.</p>
            ) : nextNote ? (
              <a className="text-sm font-bold text-accent underline" href={nextNote.url} target="_blank" rel="noreferrer">Read more from {nextNote.source} ↗</a>
            ) : results.next_steps[0] && <p className="text-sm">{results.next_steps[0]}</p>}
          </section>
          {features.map((f) => f.Results ? <f.Results key={f.id} session={session} /> : null)}
          <form action={tryNewSet.bind(null, id)}>
            <button type="submit" className="rasin-primary">Practice Again 🔄</button>
          </form>
        </>
      )}
    </RasinShell>
  );
}
