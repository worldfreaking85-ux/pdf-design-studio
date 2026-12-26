# Designing a Telugu edition

Add the articles and images, choose AI Order and set Maximum pages (1–12).
Design News Layout measures the batch. Approving the batch replaces the current
pages, so save a copy first if keeping hand edits. Manual order keeps the
story-by-story workflow. The limit is a ceiling. The software can use fewer
pages. Reduce the batch or increase the limit when a draft does not fit.

## Editorial decisions

An explicit AI plan takes priority. Without a plan, a small ridge regression
ranks stories using seven keyword groups. Its 28 synthetic Telugu examples
are starting preferences, not a newsroom dataset. It cannot reliably infer
negation, verify facts or understand every district. Review the lead and use
Manual for corrections. To refit, edit the reviewed examples and run
`python -m app.learning.train_priority` from backend, then rebuild the desktop
app and restart the backend. The shared output is learning/priority.json.

Five hand-estimated Manam examples (Telangana editions 21–24 December 2026
and Warangal 22 December) inform the desktop lead layout fallback. Only
geometry and layout hints are included. No publisher images or articles ship
with the application. No other publication was used for training.

## Verification

Run `npm run build` from the root and `python -m pytest -q` from backend
with pytest, pytest-asyncio and aiosqlite installed alongside requirements.txt.
The browser regression entry point is runAutoLayoutRegressionTests in
src/renderer/src/editor/autoLayout.test.ts. It needs browser text measurement.
The separate Python renderer uses a story-count grid and estimated line
lengths. Check the exported PDF for overflow, photo quality, jumps and empty
space before sending to print. A successful layout is not print certification.
