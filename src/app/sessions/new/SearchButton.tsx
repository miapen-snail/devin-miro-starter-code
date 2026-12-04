"use client";

import { useFormStatus } from "react-dom";

export function SearchButton() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="rounded-full border border-accent px-4 py-2 text-sm font-bold text-accent disabled:opacity-60" type="submit">
      {pending ? "Searching the web…" : "Search the web →"}
    </button>
  );
}
