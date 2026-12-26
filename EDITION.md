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

## Learn editorial preferences locally

With two or more news items, select Manual, move your chosen lead to #1,
open Train AI and press Learn lead. For photo leads you may choose a layout.
Switch back to AI Order and design the edition. Compare the proposal with
the editor's choice on a new day before adding that day's example.

The renderer keeps the last 100 approved batches in local storage on this
device. It stores article IDs, seven feature differences, photo count group
and optional layout. No article text or image data goes into this history.
Saving the same set of IDs replaces its previous vote. Remove latest deletes
the most recent record. A batch with no distinguishing signals and no photo
preference is rejected.

Each example updates a pairwise ranker comparing the lead with its peers.
Scores change by at most 1.5 points. Scores of 9 or higher are protected.
Explicit server lead and front order remain authoritative. Photo votes apply
only to compatible layouts and matching photo counts (one or two-plus).
This memory is independent of server training and is shared within the
same local app profile. Review the layout before export.
