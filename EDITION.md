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

## Try the Telugu layout in a browser

1. Download examples/NewsDesk.zip, extract it and open NewsDesk.html in desktop Chrome or Edge. The demo includes fictional Telugu stories and original vector illustrations. No login, database or AI key is needed.
2. To build it locally with Node 24, run `npm ci --ignore-scripts` in a fresh checkout and then `npm run demo`. Open NewsDesk.html. For the full Electron application follow README.md and use a normal install with its runtime dependencies.
3. Replace the sample text with a headline on its own line and the body below it. Use a line containing only three hyphens between articles. Add photos after completing the text. Changing a story's text clears that story’s photo selection. The demo keeps work in memory. Save your input separately.
4. Click Design edition. Compare the number of pages, worst column gap and issue count. Review each page, especially photo crops and continuations. Print / Save PDF uses a 330 × 520 mm broadsheet. Use 100% scale, background graphics and no browser headers or footers. Mobile PDF viewers may not run the HTML.
5. To run the desktop editor use `npm run dev` after normal setup. In AI Order the same fitting pass runs before page replacement. Manual mode retains the clip workflow.

## Art direction and fitting

The checked-in art model was fitted to 14 page images from the five Manam links (Telangana, 21–24 December 2026, and Warangal, 22 December). The front pages vary between a wide banner, a central lead and a photo-led arrangement. Interior pages inform accent colors and column feet. The source files are not distributed. No claim is made about other publishers' production software or training data.

Run `python -m app.learning.train_art /path/to/approved-pages` from backend using the backend virtual environment. Supply full-page JPGs in one directory. Review the resulting art.json and rebuild. K-means extracts warm and cool accent colors, darkened for contrast. Photos can influence the palette. The upper quantile of bottom whitespace across six vertical strips sets a soft target. This is an estimate because rules, photos and advertisements count as ink. The fonts are a design choice, not an identification of the publishers' fonts.

The renderer tests spacing profiles with real browser font metrics. It prioritizes fewer detected layout errors, then page count, then empty column feet and jumps. Only the selected draft is committed. Each independent column stack can absorb some remaining space by remeasuring body copy within bounded type and leading changes. Max gap means the largest distance between a column's last story and the bottom margin divided by printable height. It is not a measurement of every internal hole. A very sparse edition may still need more copy, a photo or an approved house ad. The demo does not generate filler. It is a browser proof, not a CMYK or PDF/X delivery check.
