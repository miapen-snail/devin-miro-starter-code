"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";

export function QuizForm({ action, ids, children }: {
  action: (form: FormData) => Promise<void>;
  ids: string[];
  children: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [message, setMessage] = useState("");
  const viewport = useRef<HTMLDivElement>(null);
  const progress = Math.round(((index + 1) / ids.length) * 100);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const answers = new FormData(event.currentTarget);
    const unanswered = (i: number) => !String(answers.get(`q_${ids[i]}`) ?? "").trim();
    if (ids.every((_, i) => !unanswered(i))) return;
    event.preventDefault();

    if (unanswered(index)) {
      setMessage("Choose an answer to continue.");
      return;
    }

    const next = ids.findIndex((_, i) => i > index && unanswered(i));
    const target = next === -1 ? ids.findIndex((_, i) => unanswered(i)) : next;
    viewport.current?.scrollTo({ left: target * viewport.current.clientWidth });
    (viewport.current?.children[target] as HTMLElement | undefined)?.focus({ preventScroll: true });
  }

  return (
    <form action={action} onSubmit={onSubmit} onChange={() => setMessage("")} className="flex flex-1 flex-col gap-4">
      <div className="grid gap-2">
        <div className="flex justify-between text-sm font-bold text-accent">
          <span aria-live="polite">Question {index + 1} of {ids.length}</span><span>{progress}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-line" role="progressbar" aria-label="Practice progress" aria-valuenow={progress}>
          <div className="h-full rounded-full bg-progress" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div
        ref={viewport}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-none"
        onScroll={(event) => {
          const viewport = event.currentTarget;
          const active = Math.min(ids.length - 1, Math.max(0, Math.round(viewport.scrollLeft / viewport.clientWidth)));
          setIndex(active);
          setMessage("");
        }}
      >
        {children}
      </div>
      <p role="status" className="text-sm font-bold text-accent">{message}</p>
      <button type="submit" data-step="submit-answers" className="rasin-primary mt-auto rounded-full">Submit Answer →</button>
    </form>
  );
}
