import assert from "node:assert/strict";
import test from "node:test";
import { checkPractice } from "../../../lib/checks/practice";
import { parseNews, questionsFromNotes, readRecentSources, readStudyText, rememberSources, selectNotes, studyText } from "./fresh-study";

const notes = [
  ["Haitian Revolution", "The Haitian Revolution marked a major turning point for Haiti."],
  ["Music", "Dancers follow the rhythm of live Haitian bands."],
  ["Food", "Mushrooms lend their color to this traditional rice."],
  ["Language", "Speakers use Creole in daily conversations."],
  ["Celebrations", "Families share soup together during January festivities."],
].map(([title, text], i) => ({ title, text, source: "Wikipedia", url: `https://en.wikipedia.org/?curid=${i}` }));

test("source notes round-trip without treating the sample as a search", () => {
  assert.deepEqual(readStudyText(studyText("History", notes)), { label: "History", notes });
  assert.equal(readStudyText("# Haitian Culture Starter Notes"), null);
});

test("news parsing attributes headlines and ignores unsupported links", () => {
  const item = '<item><title><![CDATA[Music &amp; Arts - Example News]]></title><source url="https://example.com">Example News</source><link>https://news.google.com/rss/articles/123</link><pubDate>Wed, 04 Dec 2024 10:00:00 GMT</pubDate></item>';
  const parsed = parseNews(`<rss>${item}${item}${item.replace("https://news.google.com", "https://example.com")}</rss>`);
  assert.deepEqual(parsed, [{
    title: "Music & Arts", text: "Reported by Example News · Dec 4, 2024.",
    source: "Example News", url: "https://news.google.com/rss/articles/123",
  }]);
});

test("fresh practice mixes topic identification and fact matching with shuffled choices", () => {
  const questions = questionsFromNotes(notes, false, () => 0);
  assert.ok(questions);
  const checked = checkPractice({ questions }, { count: 5, questionTypes: ["multiple_choice"], keyIdeaIds: ["k1", "k2", "k3", "k4", "k5"] });
  assert.deepEqual(checked.problems, []);
  assert.ok(checked.questions.every((q) => !q.problems.length && Object.keys(q.draft?.choices ?? {}).length === 4));
  assert.match(questions[0].prompt, /^Which topic matches/);
  assert.doesNotMatch(questions[0].prompt, /___|Haitian Revolution/);
  assert.equal(questions[0].choices[questions[0].answer], notes[0].title);
  assert.match(questions[1].prompt, /^Which description matches/);
  assert.equal(questions[1].choices[questions[1].answer], notes[1].text);
  const plural = questionsFromNotes([{ ...notes[0], title: "Historical ties", text: "Historical ties are longstanding diplomatic relations." }, ...notes.slice(1)], false, () => 0);
  assert.match(plural?.[0].prompt ?? "", /They are longstanding diplomatic relations/);
  const unshuffled = questionsFromNotes(notes, false, () => 0.999);
  assert.notEqual(questions[0].answer, unshuffled?.[0].answer);
  assert.equal(questionsFromNotes(notes.slice(0, 2), false), null);
});

test("news trivia matches headlines and outlets without ambiguous choices", () => {
  const news = notes.map((note, i) => ({ ...note, source: `News ${i}`, text: `Reported by News ${i} · Dec 4, 2024.` }));
  const questions = questionsFromNotes(news, true, () => 0);
  assert.ok(questions);
  assert.match(questions[0].prompt, /^Which news outlet reported this headline/);
  assert.equal(questions[0].choices[questions[0].answer], news[0].source);
  assert.match(questions[1].prompt, /^Which headline did News 1 on Dec 4, 2024 report/);
  assert.equal(questions[1].choices[questions[1].answer], news[1].title);
  assert.ok(questions.every((q) => !q.prompt.includes("___") && new Set(Object.values(q.choices)).size === 4));
});

test("repeated searches prefer unseen sources and keep bounded per-area history", () => {
  const pool = Array.from({ length: 20 }, (_, i) => ({ ...notes[i % 5], url: `https://en.wikipedia.org/?curid=${i}` }));
  let recent: string[] = [];
  const seen = new Set<string>();
  for (let run = 0; run < 4; run++) {
    const selected = selectNotes(pool, recent, false, () => 0);
    assert.equal(selected.length, 5);
    assert.ok(selected.every(({ url }) => !seen.has(url)));
    selected.forEach(({ url }) => seen.add(url));
    recent = readRecentSources(rememberSources(selected, recent));
  }
  assert.equal(recent.length, 15);
  assert.deepEqual(readRecentSources("not-a-hash"), []);
});
