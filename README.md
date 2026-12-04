# ClassPulse

A Cloudflare-native classroom feedback MVP, built in the existing React + TypeScript + Vite starter.

**Live app:** https://classpulse.tvishanadgir.workers.dev

## Run and deploy

```sh
npm install
npm run dev
npm run build
npm run lint
npm run cf-typegen # after changing bindings
npm run deploy
```

Wrangler needs an authenticated Cloudflare account. AI uses the real remote Workers AI service even during local development; model calls may incur Cloudflare usage charges. There are no API keys in the frontend. Local and deployed room databases are separate.

## Quick demo

1. Host a lecture, then show its QR code or copy the student join link.
2. Open the link on a phone or separate browser and enter your name. The host browser automatically resumes the professor role.
3. Share a concept manually, or paste a transcript and choose **Generate & publish notes**.
4. Students select **I get it** or **One more time**. Select the other option to replace a vote, or the selected option to clear it.
5. Professor counts refresh every 2.5 seconds. Try three independent student browsers to see the insufficient-data label disappear.
6. Optional: record up to 5 minutes, stop, review the transcript, then generate notes. Allow microphone permission when prompted. HTTPS or localhost and a MediaRecorder-compatible browser are required.
7. **End lecture** stops joins and mutations; existing participants can still read notes.

Suggested transcript: “The cell membrane is a selectively permeable barrier. Diffusion moves molecules from high concentration to low concentration without cellular energy. Osmosis is diffusion of water across a membrane. Active transport uses energy to move substances against their concentration gradient.”

## Architecture and definitions

- Vite/React frontend; Cloudflare Worker API and static assets.
- One SQLite Durable Object per randomly generated six-digit code. Atomic initialization retries code collisions; codes are not recycled.
- SQL tables: room, participants, concepts, votes, notes. Votes have a unique `(participant, concept)` key; upserts replace rather than inflate counts.
- A high-entropy host token protects host routes. Student credentials are random UUIDs; students enter a display name when joining. Only the professor receives per-concept lists of students requesting another explanation. Students receive their own name, never classmates’ names. Names are self-entered, not verified. Tokens are sent in Authorization headers, never share URLs. Browser local storage preserves access across refreshes.
- Joined students means all unique browser credentials that joined, including those no longer online. It is not an attendance or active-presence count. Clearing storage or using another browser creates a new participant; this MVP cannot verify unique humans.
- Per-concept response denominator is understood + confused. No response = joined − responses. Bars use all joined students; confusion percentages explicitly use respondents. Fewer than three responses shows insufficient data; three is a demo threshold, not statistical significance.
- Rooms accept mutations for 12 hours and up to 500 participants / 100 concepts. Data remains stored afterward; no automatic deletion is implemented. Existing credentials can read ended rooms.
- Host access remains in the creating browser. Keep the room URL and browser storage. No account or host-token recovery is implemented.

## AI and audio

Native `env.AI.run()` uses:

- `@cf/meta/llama-3.3-70b-instruct-fp8-fast`: schema-constrained summary, bullet notes, and concepts. Runtime validation rejects invalid structures before a single transaction publishes them.
- `@cf/openai/whisper-large-v3-turbo`: base64 audio input, validated transcript output.

AI is never simulated. Failures leave the editable transcript intact and publish no partial notes. Manual concepts are available without AI. Transcripts are limited to 16,000 characters; recordings to 5 minutes / 25 MiB. Whisper duration metadata rejects clips over 305 seconds (5 seconds of encoding tolerance); browser recording auto-stops at 300 seconds. Audio is not persisted. A separate AI normalization pass fixes context-supported entity spelling before notes generation, and the cleaned transcript is saved with each notes batch. Two model calls count toward the room quota per notes publication. Raw pasted text remains available on failure. The UI explains that audio is sent to Cloudflare. Lecture capture AI calls are host-only, one concurrent call per room, at least five seconds apart, capped at 60 per room. There is no global public-abuse protection or per-person authentication; this is a hackathon MVP, not a hardened university deployment.

Optional teaching recommendations were deferred to keep the demonstrated core small and reliable. No login or university integrations.

Official model/storage references checked during implementation:

- https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/
- https://developers.cloudflare.com/workers-ai/features/json-mode/
- https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/
- https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/schema-input.json
- https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/

## Tests

With the local server running:

```sh
TEST_ORIGIN=http://localhost:5173 npm run test:integration
```

Against a deployed URL:

```sh
TEST_ORIGIN=https://classpulse.tvishanadgir.workers.dev npm run test:integration
```

The integration test creates two test rooms and ends them afterward. It verifies 38 HTTP responses plus assertions for concurrent student voting, idempotent joining, vote replacement/clearing, honest denominators, cross-room isolation, hidden credentials, professor-only names, name validation, host authorization, input validation and ended-room behavior. It makes no AI calls.

Manual verification also covers real Workers AI notes, independent browser polling, mobile width, and synthetic audio transcription. Physical-device microphone capture still needs a check on the presenting device; paste-transcript and manual-concept fallbacks remain available.

## Named feedback update

Students now enter a name alongside the room code. The professor sees names under each concept’s “Who needs another explanation?” list; students are told before joining that new feedback is identifiable to the professor. Additive SQLite migrations retain existing rooms. Earlier anonymous votes retain a null name snapshot, even if the participant later adds a name; only resubmitting a vote associates that response with their entered name. Returning anonymous participants are prompted to add a name before new votes. Duplicate names are distinguished by a room-local student number, never a credential.

## Follow-up concept checks

Selecting **I get it** automatically requests one four-option Workers AI question based on that concept. Each room/concept shares one cached question, including concepts created before this feature. If AI fails or is busy, the understanding vote remains saved and the student can retry **Start concept check**; no quiz result is fabricated.

The server stores the answer key and grades submissions. Students cannot retrieve the answer/explanation until they submit. The first submitted answer is final, including on retry or concurrent submission. Students then see the correct answer and explanation. Their professor sees correct / answered counts and named results, separate from current self-reported votes. Quiz results remain even if someone changes their understanding vote. Names and classmates’ results are never included in student API responses. AI questions are labeled and the professor can inspect the question/key. One answer is not proof of mastery.

Questions and first attempts persist in additive SQLite tables (`quizzes`, `attempts`). Quiz generation shares the existing room AI limits. Closed/expired rooms reject new quiz generation and answers. Existing anonymous participants must add a name before taking a check.

Run the real-AI quiz integration checks (creates and closes one test room; incurs one model call):

```sh
TEST_ORIGIN=http://localhost:5173 node tests/quiz-smoke.mjs
```

The 29 quiz HTTP checks cover real generation, answer-key privacy, first-answer grading, input validation, concurrent duplicates, professor-only results, vote/result separation, and closed-room rules.

## Confusion → AI tutoring → professor help or fresh check

**One more time** opens a text field for the student’s exact confusion. Workers AI returns a tailored explanation and a fresh four-option check (the check is kept hidden until the student says they understand). The question and explanation are private to that student until they explicitly send a help message.

- **Still confused · Send to professor** sends the original question, remaining confusion, student name, and AI explanation to the professor dashboard. Polling shows an attention banner and the messages under the relevant concept. This is an in-app message, not email. Duplicate submissions update the same message.
- **I understand now · Take a fresh check** updates the understanding vote and reveals a fresh question. Its server-graded first answer is stored separately from the original quiz attempt. The professor sees first-check and after-help results separately; old results are never erased. A previously sent help message is marked resolved and retains its wording.
- Up to three successful explanations per student/concept share the room’s existing 60-call AI limit. Failures retain the editable question, with no fake explanation or score. At the explanation cap, an existing explanation can still be escalated to the professor.
- The additive `help_requests` SQLite table stores questions, explanations, status, and follow-up questions/results. Only the request owner can act on it. Other students cannot see the message or the student’s follow-up score. Answer keys are omitted until submission. Ended rooms reject mutations.

```sh
TEST_ORIGIN=http://localhost:5173 node tests/help-smoke.mjs
```

This real-AI test runs 36 HTTP checks covering the exact escalation message, private requests, ownership enforcement, fresh questions, retained original results, immutable follow-up attempts, stale-answer rejection, duplicate resolution, and closed rooms. It uses two model calls.

## Attendance, question alerts, and end-of-lecture notes

- The professor’s **Attendance** dropdown lists each student’s entered name, room-local number, and first join time. Rejoining with the same credential does not duplicate attendance. The roster persists after the lecture and is available only to the host. **Download attendance CSV** provides a saved copy, with formula-like names escaped for spreadsheets. Keep the room URL and use the original host browser to return later. This is a self-entered join record, not verified identity or duration of attendance.
- Unaddressed questions sent to the professor appear as fixed upper-right **[name] has a question** notifications. Clicking scrolls to and focuses that exact question. Dismissing a popup does not mark it addressed. **Mark as addressed** removes the active question and clears that student’s current understanding vote so they can choose **I get it** or **One more time** again. A new help request can raise a new alert; previous quiz results remain intact. Repeated polling does not create duplicate popups. Up to three show at once; remaining alerts are queued. These are in-app alerts, not operating-system push notifications.
- On closure or expiry, students automatically see **This lecture has ended. Save your notes as a PDF?** The PDF contains the chronological shared notebook and concepts, title, room code, date, and page numbers. It excludes names, attendance, private help messages, and quiz results. PDF generation runs locally in the browser, with bundled fonts loaded only when requested. There is no extra AI call or third-party PDF service. **No thanks** returns home. A lecture without any shared content shows an empty-notes state instead.

Validation: attendance privacy/persistence is included in `tests/integration.mjs` (39 HTTP checks); tutoring and ownership are in `tests/help-smoke.mjs` (36 checks); addressed-question resets and moderation are in `tests/reset-moderation.mjs` (35 checks). `node --experimental-strip-types tests/pdf-smoke.mjs` generates multi-page and empty PDFs and checks that only shared content enters the export. Browser checks cover the names dropdown, notification jump/focus, mark-as-addressed, closure transition, actual PDF download flow, and No thanks navigation. Generated PDFs were rendered and checked for layout, Unicode text, and complete content.


## Addressed-question reset, moderation, and explicit PDF saving

Marking a question addressed now hides its text and AI explanation from both active question panels, clears only its owner’s vote, and prompts that student to choose the original understanding options again. The operation is idempotent: clicking an old acknowledgment again cannot clear a later student response. Stale help forms are rejected. Existing acknowledged questions are migrated to this behavior in still-open rooms. Quiz history remains preserved separately; archived questions are retained internally, not displayed.

Student names, AI-help questions, and remaining-confusion messages are checked server-side with the local Obscenity English dataset before storage or AI calls. The filter also normalizes Unicode/zero-width characters and catches common repeated-letter, leetspeak, punctuation, and single-letter spacing evasions. Rejected input gets a classroom-appropriate-language error. This is an English heuristic filter, not a guarantee of detecting every language or new evasion; it may also flag legitimate quoted language. It does not moderate professor-authored lecture material.

After class, **Save notes as PDF** creates the file and starts a download. A persistent **Download PDF file** link with a `.pdf` filename remains available for a direct user-initiated save if the browser blocks the automatic download. Notes are not merely displayed in a reader. PDF layout and shared-content-only export behavior remain unchanged.

```sh
node --experimental-strip-types tests/moderation.mjs
TEST_ORIGIN=http://localhost:5173 node tests/reset-moderation.mjs
```

The local matcher suite covers 12 prohibited/evasive cases and 7 benign names/questions. The HTTP suite covers prohibited names/questions/details, rejection before storage, cleared active questions, new check-ins, double-acknowledgment safety, renewed help, and preservation of quiz results.

Topics appear newest first (timestamp and insertion-order tie breaker). Students’ correctly answered checks move into a collapsible Completed archive; selecting One more time returns a topic to the active feed. PDF exports use the full room concept list, including completed topics, shared notes, aggregate feedback and initial/follow-up quiz counts, plus the exporting student’s own current check outcome. Peer names and private questions are excluded.

Student topic rows automatically minimize after feedback is complete. “I get it” waits for the follow-up answer; “One more time” minimizes with Needs review and can be reopened for AI help. Pending checks and newly generated explanations remain open. Each topic's manual expanded/collapsed choice is held separately in React state and survives polling and moves to/from the Completed archive; changing that student's response or receiving a fresh check resets the automatic default. Headers support keyboard interaction, hidden panels are inert, and animation respects reduced-motion preferences. Verify progress transitions with `node --experimental-strip-types tests/topic-disclosure.mjs`.
