import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import type { PracticeQuestion } from "../lib/store";
import { showHint } from "./show-hint";

const question: PracticeQuestion = {
  id: "q1", position: 1, type: "multiple_choice", key_idea_id: "k1",
  prompt: "When did Haiti become independent?", hint: "Think of the early 1800s.",
  choices: { A: "1791", B: "1804" }, answer: "B", explanation: "Haiti became independent in 1804.",
  check_status: "passed", check_notes: null,
};

test("practice shows a collapsed hint only when the question supplies one", () => {
  const Hint = showHint.Practice!;
  const markup = renderToStaticMarkup(<Hint question={question} />);
  assert.match(markup, /<summary[^>]*>💡 Show a hint<\/summary>/);
  assert.match(markup, /Think of the early 1800s/);
  assert.doesNotMatch(markup, /<details[^>]*\bopen=/);
  assert.equal(renderToStaticMarkup(<Hint question={{ ...question, hint: null }} />), "");
});
