import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME } from "@/theme/brand";

const icons = [
  <path key="user" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-5 0-8 2.7-8 6v1h16v-1c0-3.3-3-6-8-6Z" />,
  <path key="book" d="M5 3h14a1 1 0 0 1 1 1v14H6a1 1 0 1 0 0 2h14v2H6a3 3 0 0 1-3-3V6a3 3 0 0 1 2-3Zm2 4v2h9V7H7Z" />,
  <path key="pen" d="m16 3-12 12-1 6 6-1L21 8l-5-5Zm1-1 1-1 5 5-1 1-5-5Z" />,
  <path key="chart" d="M2 3h2v17h18v2H2V3Zm5 8h3v7H7v-7Zm5-5h3v12h-3V6Zm5 8h3v4h-3v-4Z" />,
];
const labels = ["Get to know me", "What I'm studying", "Practice", "How did I do"];

export function RasinShell({ step, back, sessionId, canViewResults, children }: {
  step: 1 | 2 | 3 | 4;
  back?: string;
  sessionId?: string;
  canViewResults?: boolean;
  children: ReactNode;
}) {
  const links = [
    "/onboard", "/sessions/new",
    sessionId && step >= 3 ? `/sessions/${sessionId}/practice` : undefined,
    sessionId && canViewResults ? `/sessions/${sessionId}/results` : undefined,
  ];
  const dots = (
    <span className={step === 4 ? "flex justify-center gap-2 pb-3" : "flex justify-end gap-1.5"} aria-hidden="true">
      {labels.map((label, i) => (
        <span key={label} className={step === 4 ? "size-3 rounded-full bg-accent" : `size-2 rounded-full ${i < step ? "bg-progress" : "bg-line"}`} />
      ))}
    </span>
  );
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[375px] flex-col bg-page">
      <header className="border-b-2 border-progress">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="flex items-center gap-1.5 text-xl font-bold text-accent">
            {step >= 3 && <svg aria-hidden="true" fill="currentColor" className="size-5" viewBox="0 0 24 24"><path d="M21 3c-1.4 2.1-4.6 2-7.3 2C7.8 5 4 8.6 4 13c0 1.1.2 2.1.7 3C7.3 13 11 11 16 10c-5 2-8.5 4.8-11.8 9.5l1.4 1C7 18.5 8 17.4 9 17c1 .5 2.1.7 3.4.7C19 17.7 22 11.5 21 3Z" /></svg>}
            {APP_NAME}
          </span>
          <div className="grid gap-1 text-right text-xs font-bold text-accent">
            <span>Step {step} of 4</span>
            {step !== 4 && dots}
          </div>
        </div>
        {step === 4 && dots}
      </header>
      <main className={`flex flex-1 flex-col gap-4 px-4 ${step === 1 ? "py-5" : "py-4"}`}>
        {back && <Link href={back} className="self-start text-sm font-bold text-accent">← Back</Link>}
        {children}
      </main>
      <nav aria-label="Learning steps" className="flex justify-around border-t border-line bg-surface py-3">
        {labels.map((label, i) => {
          const current = i + 1 === step;
          const icon = <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">{icons[i]}</svg>;
          const styling = current ? "text-accent" : "text-[#8c8580]";
          return links[i] && !current
            ? <Link key={label} href={links[i]} aria-label={label} className={styling}>{icon}</Link>
            : <span key={label} aria-label={label} aria-current={current ? "step" : undefined} className={styling}>{icon}</span>;
        })}
      </nav>
    </div>
  );
}
