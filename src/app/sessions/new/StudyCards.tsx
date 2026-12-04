import { searchStudy, useSample } from "./actions";
import { SearchButton } from "./SearchButton";

export const sampleIdeas = [
  { emoji: "🇭🇹", title: "History", text: "Haiti was the first Black republic, gaining independence in 1804 after a revolution led by Toussaint Louverture." },
  { emoji: "🍲", title: "Food", text: "Griot (fried pork) and diri ak djon djon (black mushroom rice) are beloved national dishes." },
  { emoji: "🎵", title: "Music", text: "Kompa is Haiti's most popular music genre — upbeat, rhythmic, perfect for dancing." },
  { emoji: "💬", title: "Phrases", text: "‘Bonjou’ = Good morning · ‘Mèsi’ = Thank you · ‘Kijan ou rele?’ = What’s your name?" },
];

export function SearchCard({ area }: { area: string }) {
  return (
    <section className="grid justify-items-center rounded-control border-2 border-dashed border-accent bg-surface px-4 py-4 text-center">
      <span className="text-2xl" aria-hidden="true">🔎</span>
      <h2 className="mt-1 text-base font-bold">Find fresh study notes</h2>
      <p className="mt-1 text-sm text-ink-muted">Search the web for Haitian and Creole <strong>{area}</strong> notes, with sources to explore.</p>
      <form action={searchStudy} className="mt-3">
        <SearchButton />
      </form>
    </section>
  );
}

export function SampleCard({ active = false }: { active?: boolean }) {
  return (
    <section className="grid gap-2 rounded-control border border-progress bg-[#fff3e0] p-4">
      {active ? <h2 className="font-bold text-accent">🌟 Use the sample</h2> : (
        <form action={useSample}>
          <button type="submit" data-step="use-sample" className="font-bold text-accent underline-offset-4 hover:underline">🌟 Use the sample</button>
        </form>
      )}
      <p className="text-sm font-bold">Sample: Haitian Culture Starter Notes</p>
      <ul className="grid gap-2 rounded-lg bg-surface p-3 text-xs leading-relaxed">
        {sampleIdeas.map(({ emoji, title, text }) => <li key={title}>{emoji} <strong>{title}:</strong> {text}</li>)}
      </ul>
    </section>
  );
}
