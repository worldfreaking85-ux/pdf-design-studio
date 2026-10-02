# References — example newspapers for the AI to learn from

One folder per news category. In each category:

| Folder | Put here |
|---|---|
| `designs/` | Designed newspaper pages or single stories of this category — PDF, JPG, PNG or WebP |
| `news/` | News of this category as text — `.txt` (one news per file) or `.docx` |

Tips

- Clear scans or screenshots (at least 150 dpi) so small text is readable.
- If a design and its news belong together, give them the same name, e.g.
  `designs/bus-accident-guntur.jpg` and `news/bus-accident-guntur.txt`.
- A whole page with mixed news goes in `general/designs/`; crop single stories into their own category when you can.
- 20–30 examples per category is enough to start; more is better.

Categories: accidents, politics, crime, sports, movies, business, technology,
education, health, agriculture, international, general.

PDFs and images here are not saved in git (they are large and may be copyrighted); keep a backup copy.

## How the AI learns from this folder

While NewsDesk is open (the app starts the AI server itself), every new or changed file here
and in `guide/` is learned within a minute; deleted files are forgotten. A newspaper page
takes about a minute to read on a laptop, so 200 papers learn in the background over hours.

- Every page is read with PaddleOCR (text + where each headline, paragraph and photo is), and a
  vision AI model describes its style. Stories on the page and their sizes are measured.
- Models are trained from that: category of a news, how important a story is, how big its
  story / headline / photo should be, and the layout templates your papers use.
- Rules filled in under `guide/` are given to the planning AI every time it plans a page.
- When you change a story's category in the app, that correction is learned too.

Commands (inside `backend/`):

    .\.venv\Scripts\python.exe -m app.manage learn            learn now and show the result
    .\.venv\Scripts\python.exe -m app.manage learn-status     what was learned, how accurate
    .\.venv\Scripts\python.exe -m app.manage export-finetune  files for fine-tuning (learned/finetune/)
