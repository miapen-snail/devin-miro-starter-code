import { studyArea } from "../../study-areas";

export interface StudyNote {
  title: string;
  text: string;
  source: string;
  url: string;
}

const marker = "Fresh search: ";
const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

function plain(raw: string) {
  return raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, code: string) => {
      if (!code.startsWith("#")) return entities[code] ?? entity;
      const cp = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : entity;
    })
    .replace(/\s+/g, " ").trim();
}

function tag(xml: string, name: string) {
  return plain(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">").exec(xml)?.[1] ?? "");
}

export function parseNews(xml: string): StudyNote[] {
  const notes: StudyNote[] = [];
  const seen = new Set<string>();
  for (const [, item] of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)) {
    const source = tag(item, "source");
    const headline = tag(item, "title");
    const suffix = " - " + source;
    const title = source && headline.endsWith(suffix) ? headline.slice(0, -suffix.length) : headline;
    const url = tag(item, "link");
    if (!source || !title || !/^https:\/\/news\.google\.com\/rss\/articles\//.test(url) || seen.has(title.toLowerCase())) continue;
    const date = new Date(tag(item, "pubDate"));
    const when = Number.isNaN(date.getTime()) ? "" : " · " + date.toLocaleDateString("en-US", { timeZone: "UTC", dateStyle: "medium" });
    seen.add(title.toLowerCase());
    notes.push({ title, text: "Reported by " + source + when + ".", source, url });
  }
  return notes;
}

function wikiNotes(data: { query?: { pages?: { pageid: number; title: string; extract?: string; index?: number }[] } }): StudyNote[] {
  return (data.query?.pages ?? []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).flatMap((p) => {
    const extract = plain(p.extract ?? "");
    const text = extract.match(/^.{45,300}?[.!?](?=\s|$)/)?.[0] ?? extract.slice(0, 250).replace(/\s+\S*$/, "…");
    if (!p.pageid || text.length < 45 || !p.title) return [];
    return [{ title: plain(p.title), text, source: "Wikipedia", url: "https://en.wikipedia.org/?curid=" + p.pageid }];
  });
}

export async function searchNotes(area: ReturnType<typeof studyArea>): Promise<StudyNote[]> {
  const options = { cache: "no-store", signal: AbortSignal.timeout(7500), headers: { "User-Agent": "RasinTutor/1.0 (Haitian culture educational app)" } } as const;
  const isNews = area.id === "current-events";
  const endpoint = isNews
    ? "https://news.google.com/rss/search?" + new URLSearchParams({ q: area.query + " when:30d", hl: "en-US", gl: "US", ceid: "US:en" })
    : "https://en.wikipedia.org/w/api.php?" + new URLSearchParams({
        action: "query", generator: "search", gsrsearch: area.query, gsrlimit: "10", prop: "extracts",
        exintro: "1", explaintext: "1", exlimit: "10", format: "json", formatversion: "2",
      });
  const response = await fetch(endpoint, options);
  if (!response.ok) throw new Error("Source unavailable");
  return (isNews ? parseNews(await response.text()) : wikiNotes(await response.json())).slice(0, 5);
}

export function studyText(label: string, notes: StudyNote[]) {
  return marker + label + "\n\n" + notes.map((note) => [note.title, note.text, note.source, note.url].join("\n")).join("\n\n");
}

export function readStudyText(text: string | null) {
  if (!text?.startsWith(marker)) return null;
  const [heading, ...entries] = text.split("\n\n");
  const notes: StudyNote[] = [];
  for (const entry of entries) {
    const [title, text, source, url] = entry.split("\n");
    if (title && text && source && /^https:\/\/(?:en\.wikipedia\.org\/|news\.google\.com\/rss\/articles\/)/.test(url ?? "")) {
      notes.push({ title, text, source, url });
    }
  }
  return notes.length ? { label: heading.slice(marker.length), notes } : null;
}

const omittedWords = new Set(["about", "after", "before", "first", "there", "these", "those", "which", "their", "haiti", "haitian", "reported"]);
const wordPattern = /\b[A-Za-z]{5,}\b/g;

export function questionsFromNotes(notes: StudyNote[], currentEvents: boolean) {
  if (notes.length !== 5) return null;
  const clues = notes.map((note) => currentEvents ? note.title : note.text);
  const words = clues.map((clue) => [...clue.matchAll(wordPattern)].filter(({ 0: word }) => !omittedWords.has(word.toLowerCase())));
  const letters = ["A", "B", "C", "D"];
  return notes.map((note, i) => {
    const clue = clues[i];
    const clueWords = new Set((clue.match(wordPattern) ?? []).map((word) => word.toLowerCase()));
    const target = words[i].find(({ 0: word }) => clue.toLowerCase().split(word.toLowerCase()).length === 2);
    const distractors = [...new Set(words.flatMap((items) => items.map(({ 0: word }) => word.toLowerCase())))]
      .filter((word) => !clueWords.has(word)).slice(0, 3);
    if (!target || distractors.length !== 3) return null;
    const at = target.index;
    const answer = i % 4;
    const values = [...distractors];
    values.splice(answer, 0, target[0].toLowerCase());
    const blank = clue.slice(0, at) + "___" + clue.slice(at + target[0].length);
    return {
      type: "multiple_choice" as const,
      key_idea_id: "k" + (i + 1),
      prompt: (currentEvents ? "Which word completes this headline? " : "Which word completes this study note? ") + "“" + blank + "”",
      choices: Object.fromEntries(letters.map((letter, j) => [letter, values[j]])),
      answer: letters[answer],
      explanation: currentEvents ? note.title + " — " + note.text : note.text,
      hint: currentEvents ? note.text : "Look back at the note about " + note.title + ".",
    };
  });
}
