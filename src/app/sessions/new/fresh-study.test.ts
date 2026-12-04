import assert from "node:assert/strict";
import test from "node:test";
import { checkPractice } from "../../../lib/checks/practice";
import { parseNews, questionsFromNotes, readStudyText, studyText } from "./fresh-study";

const notes = [
  ["History", "Independence marked a major turning point for Haiti."],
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

test("fresh practice creates kit-valid four-option questions from notes", () => {
  const questions = questionsFromNotes(notes, false);
  const checked = checkPractice({ questions }, { count: 5, questionTypes: ["multiple_choice"], keyIdeaIds: ["k1", "k2", "k3", "k4", "k5"] });
  assert.deepEqual(checked.problems, []);
  assert.ok(checked.questions.every((q) => !q.problems.length && Object.keys(q.draft?.choices ?? {}).length === 4));
  assert.ok(questions?.[0]?.prompt.includes("___ marked a major turning point"));
  assert.equal(questionsFromNotes(notes.slice(0, 2), false), null);
});
