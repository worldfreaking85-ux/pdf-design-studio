# Mobile browser editor

Use Node 22 or 24 in a fresh GitHub Codespace on the mobile-web branch. Keep the port private.

```sh
npm ci --ignore-scripts
npm run dev:web
```

Open Ports → 5173 → Open in Browser. In Codespaces, npm run dev chooses the same web server. The server watches changes. Refresh the browser after saving any work. For a compilation check run npm run dev:web -- --check.

Tap + to add a headline, article and photos. Add more items, close the dialog, set the page limit and tap Design News Layout. Pages shows the result. Save downloads an editable .newsdesk file. Open restores it. Print / PDF uses your browser's print dialog. Check custom paper size and margins before printing.

This is a local workspace using the existing news panel, canvas, browser ranking and layout engine. It does not run Electron, cloud AI providers, account services or reporter sync. Save before closing. Stop the Codespace after use. For a desktop checkout install normally with npm ci and run npm run dev:desktop.
