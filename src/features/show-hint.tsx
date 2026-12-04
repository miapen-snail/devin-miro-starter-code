import type { Feature } from "./types";

export const showHint: Feature = {
  id: "show-hint",
  name: "Show a hint",
  Practice: ({ question }) => question.hint ? (
    <details className="grid text-center">
      <summary className="inline-block cursor-pointer list-none rounded-full border border-progress px-5 py-2 text-sm font-bold text-warning">
        💡 Show a hint
      </summary>
      <p className="mt-2 rounded-control bg-warning-soft px-3 py-2 text-sm text-ink">{question.hint}</p>
    </details>
  ) : null,
};
