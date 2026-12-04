# Rasin 🌿

Rasin helps Jerry and other beginners connect with their Haitian roots through history, food, music, and everyday Creole. Pick History, Pop Culture, or Current Events; read sourced notes or take the sample path; then try five trivia questions and get a fun fact for every answer.

## Try it

```sh
npm install
npm run dev
```

Open [localhost:3000/onboard](http://localhost:3000/onboard), choose an area, and select **Save & Continue**. Start a new session, then choose **Search the web** or **Use the sample**. Fresh notes link to Wikipedia or to publishers via Google News RSS. If a search is unavailable, Rasin loads the sample notes.

The default mock mode needs no API key. It builds fresh-search questions from the retrieved notes and uses the bundled fixtures for the sample. To use a real provider, copy `.env.example` to `.env.local`, set `AI_PROVIDER` to `gemini`, `anthropic`, or `openai`, and add the matching key.

## Checks

```sh
npx tsx --test src/app/sessions/new/fresh-study.test.ts src/features/show-hint.test.tsx
npm run check
npm run demo:record
```
