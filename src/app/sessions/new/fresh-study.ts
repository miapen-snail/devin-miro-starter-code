import { createHash } from "node:crypto";
import { studyArea } from "../../study-areas";

export interface StudyNote {
  title: string;
  text: string;
  source: string;
  url: string;
}

const marker = "Fresh search: ";
const setSize = 5;
const recentLimit = 3 * setSize;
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
    const sentences = new Intl.Segmenter("en", { granularity: "sentence" }).segment(extract);
    const text = [...sentences].map(({ segment }) => segment.trim()).find((sentence) => sentence.length >= 45 && sentence.length <= 270);
    if (!p.pageid || !text || !p.title) return [];
    return [{ title: plain(p.title), text, source: "Wikipedia", url: "https://en.wikipedia.org/?curid=" + p.pageid }];
  });
}

function shuffled<T>(values: readonly T[], random: () => number) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function sourceKey(note: StudyNote) {
  const identity = note.source === "Wikipedia" ? note.url : note.title.toLowerCase();
  return createHash("sha256").update(identity).digest("hex").slice(0, 16);
}

export function readRecentSources(cookie: string | undefined) {
  return (cookie ?? "").split(".").filter((key) => /^[a-f0-9]{16}$/.test(key)).slice(0, recentLimit);
}

export function rememberSources(notes: StudyNote[], recent: string[]) {
  return [...new Set([...notes.map(sourceKey), ...recent])].slice(0, recentLimit).join(".");
}

export function selectNotes(pool: StudyNote[], recent: string[], isNews: boolean, random = Math.random) {
  const seen = new Set(recent);
  const previous = new Set(recent.slice(0, setSize));
  const distinct = [...new Map(shuffled(pool, random).map((note) => [sourceKey(note), note])).entries()];
  const tiers = [
    distinct.filter(([key]) => !seen.has(key)),
    distinct.filter(([key]) => seen.has(key) && !previous.has(key)),
    distinct.filter(([key]) => previous.has(key)),
  ];
  const notes: StudyNote[] = [];
  const keys = new Set<string>();
  const outlets = new Set<string>();
  for (const tier of tiers) {
    for (const [key, note] of tier) {
      if (isNews && outlets.has(note.source)) continue;
      notes.push(note);
      keys.add(key);
      outlets.add(note.source);
      if (notes.length === setSize) return notes;
    }
  }
  if (isNews) {
    for (const [key, note] of tiers.flat()) {
      if (keys.has(key)) continue;
      notes.push(note);
      if (notes.length === setSize) break;
    }
  }
  return notes;
}

async function fetchPool(query: string, isNews: boolean, signal: AbortSignal) {
  const options = { cache: "no-store", signal, headers: { "User-Agent": "RasinTutor/1.0 (Haitian culture educational app)" } } as const;
  const endpoint = isNews
    ? "https://news.google.com/rss/search?" + new URLSearchParams({ q: query + " when:30d", hl: "en-US", gl: "US", ceid: "US:en" })
    : "https://en.wikipedia.org/w/api.php?" + new URLSearchParams({
        action: "query", generator: "search", gsrsearch: query, gsrlimit: "35", prop: "extracts",
        exintro: "1", explaintext: "1", exlimit: "20", format: "json", formatversion: "2",
      });
  const response = await fetch(endpoint, options);
  if (!response.ok) throw new Error("Source unavailable");
  return isNews ? parseNews(await response.text()) : wikiNotes(await response.json());
}

export async function searchNotes(area: ReturnType<typeof studyArea>, recent: string[]) {
  const signal = AbortSignal.timeout(7500);
  const isNews = area.id === "current-events";
  const seen = new Set(recent);
  const [primary, alternate] = shuffled(area.queries, Math.random);
  const pool = await fetchPool(primary, isNews, signal).catch((): StudyNote[] => []);
  const unseen = pool.filter((note) => !seen.has(sourceKey(note)));
  const poolSize = isNews ? new Set(unseen.map(({ source }) => source)).size : unseen.length;
  if (poolSize < setSize) {
    pool.push(...await fetchPool(alternate, isNews, signal).catch(() => []));
  }
  return selectNotes(pool, recent, isNews);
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

function topicFact({ title, text }: StudyNote) {
  const subject = title.replace(/\s+\([^)]*\)$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp("(?:^the )?(?<![\\p{L}\\p{N}])" + subject + "(?![\\p{L}\\p{N}])", "giu");
  return text.replace(/\s*\([^)]*\)/g, "").replace(pattern, (match, offset: number, sentence: string) => {
    if (offset !== 0) return "this subject";
    const predicate = sentence.slice(match.length);
    if (/^\s+(are|were|have|do)\b/i.test(predicate)) return "They";
    if (/^\s+(is|was|has|does)\b/i.test(predicate)) return "It";
    return "This subject";
  });
}

export function questionsFromNotes(notes: StudyNote[], currentEvents: boolean, random = Math.random) {
  if (notes.length !== setSize) return null;
  const letters = ["A", "B", "C", "D"];
  const facts = notes.map(topicFact);
  const questions = notes.map((note, i) => {
    const others = notes.filter((_, j) => i !== j);
    let prompt: string;
    let right: string;
    let alternatives: string[];
    let hint: string;
    if (currentEvents) {
      const otherOutlets = [...new Set(others.map(({ source }) => source))].filter((source) => source !== note.source);
      const otherHeadlines = others.filter(({ text }) => text !== note.text).map(({ title }) => title);
      if (otherOutlets.length >= 3 && (i % 2 === 0 || otherHeadlines.length < 3)) {
        prompt = `Which news outlet reported this headline? “${note.title}”`;
        right = note.source;
        alternatives = otherOutlets;
        hint = "Skim the source credits under the headlines in your study notes.";
      } else {
        const date = note.text.match(/ · (.+)\.$/)?.[1];
        if (otherHeadlines.length < 3) return null;
        const source = note.source + (date ? " on " + date : "");
        prompt = `Which headline did ${source} report?`;
        right = note.title;
        alternatives = otherHeadlines;
        hint = "Look for the story credited to that outlet in your study notes.";
      }
    } else if (i % 2 === 0) {
      prompt = `Which topic matches this description? “${facts[i]}”`;
      right = note.title;
      alternatives = others.map(({ title }) => title);
      hint = "Compare the people, places, or traditions in the description with what you read.";
    } else {
      prompt = `Which description matches what you learned about ${note.title}?`;
      right = facts[i];
      alternatives = facts.filter((_, j) => i !== j);
      hint = "All the descriptions come from your notes, but only one is from this topic’s note.";
    }
    const distractors = [...new Map(alternatives.filter((choice) => choice.toLowerCase() !== right.toLowerCase())
      .map((choice) => [choice.toLowerCase(), choice])).values()];
    if (distractors.length < 3) return null;
    const values = shuffled([right, ...shuffled(distractors, random).slice(0, 3)], random);
    return {
      type: "multiple_choice" as const,
      key_idea_id: "k" + (i + 1),
      prompt,
      choices: Object.fromEntries(letters.map((letter, j) => [letter, values[j]])),
      answer: letters[values.indexOf(right)],
      explanation: currentEvents ? note.title + " — " + note.text : note.text,
      hint,
    };
  });
  return questions.every((question) => question !== null) ? questions : null;
}
