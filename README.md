# NewsDesk (Doggy) — Complete Project Architecture & File-by-File Guide

> [!NOTE]
> **Project Scope**: NewsDesk is an AI-powered Telugu and bilingual broadsheet newspaper typesetting and pagination software. It runs as an **Electron + React 19 + TypeScript** desktop application with an integrated local **Python FastAPI + AI/ML** backend (PaddleOCR, Whisper, YOLO, Gemini AI).

---

## 1. System Architecture Diagram

```mermaid
flowchart TD
    subgraph DesktopShell["Electron Desktop Shell (src/main)"]
        MainIndex["main/index.ts<br/>(App lifecycle & window)"]
        VoiceWorker["main/voiceWorker.ts<br/>(Offline Whisper AI)"]
        Modules["main/modules/<br/>(File I/O, Auth, AI, Server)"]
    end

    subgraph PreloadBridge["Security Bridge (src/preload)"]
        Preload["preload/index.ts<br/>(window.desktop contextBridge)"]
    end

    subgraph FrontendUI["React UI (src/renderer)"]
        App["App.tsx & main.tsx"]
        TopBar["TopBar, MenuBar & Tabs"]
        Toolbar["Toolbar (Fonts, Shapes, Tools, Drafts)"]
        NewsPanel["NewsPanel (Feed, Import, Modal)"]
        Canvas["Canvas & PageView (8-col broadsheet)"]
        Assistant["Design Assistant (AiChat, Voice)"]
        Stores["Zustand Stores (document, view, tabs)"]
        Editor["Auto-Layout & Paper Style Engine"]
    end

    subgraph PythonBackend["AI & Vision Engine (backend/app)"]
        FastAPI["FastAPI Server (main.py)"]
        Agents["AI Agents (Editor, Reviewer, Reference)"]
        DesignEngine["Design Engine & Composition Renderer"]
        VisionOCR["PaddleOCR & YOLO Layout & Whisper"]
        LearningRAG["Historical Newspapers RAG & Learning"]
    end

    MainIndex --> Preload
    Preload --> FrontendUI
    DesktopShell --> PythonBackend
    FrontendUI --> Stores
    Stores --> Canvas
    NewsPanel --> Stores
    Assistant --> PythonBackend
    Editor --> Stores
```

---

## 2. Root Files & Configurations

| File Path | Description (ఎక్కడ & ఎందుకు వాడుతున్నాం) | How it works (ఎలా వర్క్ అవుతుంది) |
| :--- | :--- | :--- |
| [`package.json`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/package.json) | **Project Manifest & Scripts**<br/>ప్రాజెక్ట్ డిపెండెన్సీలు మరియు స్క్రిప్ట్‌లు | Declares dependencies (React 19, Lucide, Telugu fonts, Electron 44, Vite, Zustand) and npm scripts (`npm run dev`, `npm run build`, `npm run typecheck`, `npm run dist`). |
| [`package-lock.json`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/package-lock.json) | **Dependency Lock File**<br/>డిపెండెన్సీ వర్షన్ల రికార్డ్ | Locks the exact versions and integrity hashes of every npm package to ensure identical builds across machines. |
| [`electron.vite.config.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/electron.vite.config.ts) | **Vite Bundler Config**<br/>ఎలక్ట్రాన్ వైట్ కాన్ఫిగరేషన్ | Configures Vite to bundle the Electron `main` process, `preload` script, and React `renderer` with path aliases (`@/` and `@shared/`). |
| [`tsconfig.json`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/tsconfig.json) | **Master TypeScript Config**<br/>టైప్‌స్క్రిప్ట్ మెయిన్ కాన్ఫిగ్ | Coordinates TypeScript project references between Node.js and browser environments. |
| [`tsconfig.node.json`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/tsconfig.node.json) | **Node.js Type Rules**<br/>బ్యాకెండ్ నోడ్ టైప్‌స్క్రిప్ట్ రూల్స్ | Type-checking rules for Node.js environments (`src/main/`, `src/preload/`, `electron.vite.config.ts`). |
| [`tsconfig.web.json`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/tsconfig.web.json) | **Web & React Type Rules**<br/>ఫ్రంటెండ్ రియాక్ట్ టైప్‌స్క్రిప్ట్ రూల్స్ | Type-checking rules for browser DOM and React components (`src/renderer/`, JSX). |
| [`.gitignore`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/.gitignore) | **Git Exclusion Rules**<br/>గిట్ ఇగ్నోర్ రూల్స్ | Prevents build outputs (`out/`, `dist/`, `release/`), `node_modules/`, Python virtual environments (`.venv`), and temporary files from being committed. |
| [`README.md`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/README.md) | **Project Architecture & Documentation**<br/>ప్రాజెక్ట్ పూర్తి గైడ్ & డాక్యుమెంటేషన్ | Comprehensive file-by-file and folder-by-folder explanation of the entire system. |

---

## 3. Desktop Shell & Electron Process (`src/`)

### A. Electron Main Process (`src/main/`)
The native Node.js process controlling window management, system dialogs, hardware access, and child processes.

* [`src/main/index.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/index.ts)
  * **ఎక్కడ/ఎందుకు**: Application main entry point. యాప్ స్టార్ట్ అవ్వడానికి మెయిన్ ఫైల్.
  * **ఎలా పనిచేస్తుంది**: Single-instance lock (`app.requestSingleInstanceLock`) తీసుకుంటుంది, బ్రౌజర్ విండోను క్రియేట్ చేస్తుంది, విండో మెనూను తీసివేసి హాట్‌కీలను ఎనేబుల్ చేస్తుంది, అన్ని IPC సర్వీసులను రిజిస్టర్ చేస్తుంది.
* [`src/main/voiceWorker.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/voiceWorker.ts)
  * **ఎక్కడ/ఎందుకు**: Offline voice recognition worker. ఇంటర్నెట్ లేకపోయినా వాయిస్ టైపింగ్ రన్ అయ్యే వర్కర్.
  * **ఎలా పనిచేస్తుంది**: Hugging Face Transformers మరియు ONNX Runtime ద్వారా OpenAI Whisper మోడల్‌ను లోకల్ CPU పై రన్ చేసి తెలుగు/ఇంగ్లీష్ ఆడియోను టెక్స్ట్‌గా మారుస్తుంది.
* [`src/main/api.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/api.ts), [`src/main/ipc.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/ipc.ts), [`src/main/server.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/server.ts), [`src/main/voice.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/voice.ts)
  * **ఎక్కడ/ఎందుకు**: Modular shim re-exports. పాత ఇంపోర్ట్‌లు బ్రేక్ కాకుండా ఉండే రీ-ఎక్స్‌పోర్ట్ ఫైల్స్.
  * **ఎలా పనిచేస్తుంది**: `modules/` ఫోల్డర్‌లోని నిర్దిష్ట సర్వీసులను రూట్ నుండి ఎక్స్‌పోర్ట్ చేస్తాయి.

#### Electron Main Modules (`src/main/modules/`)
* [`src/main/modules/01-file/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/modules/01-file)
  * **File I/O & PDF Export**: Native save/open dialogs, saving/reading `.newsdesk` JSON project files, and rendering pages to print-ready PDF via Chromium's `webContents.printToPDF`.
* [`src/main/modules/02-auth/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/modules/02-auth)
  * **User Session Management**: Local authentication storage, saving logged-in user tokens and preferences safely on the desktop.
* [`src/main/modules/03-ai/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/modules/03-ai)
  * **AI IPC Bridge**: Handles IPC calls between the UI chat assistant and Gemini API or the local Python server.
* [`src/main/modules/04-voice/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/modules/04-voice)
  * **Audio Stream Handler**: Streams raw microphone audio chunks from the frontend UI into `voiceWorker.ts`.
* [`src/main/modules/05-server/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/modules/05-server)
  * **Python Server Controller**: Automatically spawns `python -m uvicorn app.main:app` in the background and monitors its health, killing the process cleanly when NewsDesk closes.
* [`src/main/modules/window/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/main/modules/window)
  * **Window Configuration**: Configures custom frameless window dimensions, titlebar overlays, min/max bounds, and application icons.

### B. Preload Security Bridge (`src/preload/`)
* [`src/preload/index.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/preload/index.ts)
  * **ఎక్కడ/ఎందుకు**: Secure context bridge. UI మరియు ఆపరేటింగ్ సిస్టమ్ మధ్య భద్రతా వారధి.
  * **ఎలా పనిచేస్తుంది**: Uses Electron `contextBridge.exposeInMainWorld('desktop', ...)` to expose strictly typed APIs (`window.desktop`) to React without granting unrestricted Node.js access to the renderer.

### C. Shared Contracts (`src/shared/`)
* [`src/shared/desktop.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/shared/desktop.ts)
  * **ఎక్కడ/ఎందుకు**: Shared TypeScript type definitions.
  * **ఎలా పనిచేస్తుంది**: Defines all IPC function signatures, data payloads (file save/open, auth responses, AI review results, voice quality settings) shared across both Main and Renderer processes.

---

## 4. Frontend UI & Editorial Canvas (`src/renderer/src/`)

### A. Root Bootstrap & Layout
* [`src/renderer/src/main.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/main.tsx)
  * React 19 bootstrap initializing font loading and mounting `<App />` into `#root`.
* [`src/renderer/src/App.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/App.tsx)
  * Top-level component establishing the desktop workbench: TopBar, Toolbar, NewsPanel, Canvas, and AiChat.

### B. Editorial Canvas Subsystem (`src/renderer/src/canvas/`)
The visual 2D workspace rendering authentic broadsheet pages and layout blocks.

* [`Canvas.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/Canvas.tsx) & [`Canvas.css`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/Canvas.css): Infinite panning/zoomable viewport handling marquee selection, spacebar-drag panning, and mousewheel zoom.
* [`PageView.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/PageView.tsx): Renders the standard Telugu broadsheet page grid (520mm x 325mm, 8 columns / 6 columns) with margins, column gutters, and page shadows.
* [`BlockView.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/BlockView.tsx): Universal container for draggable, selectable, and resizable story blocks with 8 visual drag handles.
* [`TextContent.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/TextContent.tsx): Renders multi-column newspaper text with hyphenation, run-ins, drop caps, justified alignment, and Telugu font rendering.
* [`ImageContent.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/ImageContent.tsx): Renders story photos with editorial cutout shapes (rectangle, rounded, arch, circle, oval) and focal-point auto-centering.
* [`ShapeContent.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/ShapeContent.tsx): Renders background pastel cards, separator rules, and accent banners.
* [`useCanvasPan.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/useCanvasPan.ts), [`useCanvasZoom.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/useCanvasZoom.ts), [`useCanvasKeyboard.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/canvas/useCanvasKeyboard.ts): Custom hooks isolating pan/zoom/keyboard navigation logic.

### C. Auto-Layout & Typesetting Engine (`src/renderer/src/editor/`)
The brain of the newspaper pagination engine:

* [`autoLayout.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/autoLayout.ts)
  * **Core Typesetting Algorithm**: Implements multi-page pagination, lead news hierarchy, U-shape and L-shape text wrapping, continuous column gutter rules, stacked story dividers, bottom baseline framing, and last-page empty space balancing decisions.
* [`autoLayout.test.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/autoLayout.test.ts)
  * **Layout Regression Test Suite**: Automated verification ensuring U/L shape caps per page, pastel tint distribution, headline rules, and text overflow safety.
* [`paperStyle.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/paperStyle.ts)
  * **Telugu Broadsheet Aesthetics**: Daily profile rules, approved headline fonts (`Anek Telugu`, `Ramabhadra`), pastel tints (`#eaf2f8`, `#edf7ee`, `#faf2e6`, `#fdf0f2`), and headline condenser algorithms.
* [`textMeasure.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/textMeasure.ts)
  * **Accurate DOM Text Metrics**: Offscreen canvas and hidden DOM measurement caching line heights, word wraps, and bounding boxes for Telugu fonts.
* [`textStyle.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/textStyle.ts)
  * Font sizing, line heights, letter-spacing, and text color configurations.
* [`hyphenate.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/hyphenate.ts)
  * Telugu and English syllable-safe hyphenation algorithm preventing ragged justified columns.
* [`fonts.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/fonts.ts)
  * Loads and registers Telugu Google Fonts (Anek Telugu, Baloo Tammudu 2, Ramabhadra, Suranna, NTR, Mandali, etc.).
* [`model/types.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/model/types.ts)
  * Type definitions for `Doc`, `Page`, `Block`, `TextBlock`, `ImageBlock`, `ShapeBlock`, and `NewsItem`.
* [`model/docOps.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/model/docOps.ts)
  * Immutable document manipulation functions (`addBlocks`, `removeBlocks`, `updateBlock`, `insertPage`, `deletePage`).
* [`model/defaults.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/model/defaults.ts)
  * Default document factory functions creating blank pages, default blocks, and initial state.
* [`news.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/news.ts)
  * News import/export serialization and Telugu news normalization.
* [`actions.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/actions.ts)
  * Command dispatchers (undo, redo, delete selected, align, duplicate, bring to front, send to back).
* [`gestures.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/gestures.ts)
  * Mouse drag-to-resize, rotate, and snap-to-grid calculations.
* [`history.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/history.ts)
  * Undo/redo transaction history stack.
* [`voice.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/editor/voice.ts)
  * Web Audio API recorder streaming mic input to the main process voice worker.

### D. News Management Subsystem (`src/renderer/src/news-panel/`)
* [`NewsPanel.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/NewsPanel.tsx) & [`NewsPanel.css`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/NewsPanel.css): Left sidebar listing news articles, batch design triggers, and import buttons.
* [`news-articles/tsx/NewsRow.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/news-articles/tsx/NewsRow.tsx): Individual news item row with edit, delete, priority toggle, and image thumbnail.
* [`paper-format/tsx/PaperFormatMenu.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/paper-format/tsx/PaperFormatMenu.tsx): Dropdown to switch newspaper formats (Main Broadhseet, Tabloid, District Edition).
* [`pop-up/tsx/NewsUploadModal.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/pop-up/tsx/NewsUploadModal.tsx): Professional popup modal for adding or pasting news stories.
* [`pop-up/news/tsx/NewsInput.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/pop-up/news/tsx/NewsInput.tsx): Input form with optional Title, optional Subtitle, and Paragraph input fields with image upload.
* [`pop-up/submit/tsx/SubmitActions.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/news-panel/pop-up/submit/tsx/SubmitActions.tsx): Action buttons for saving news or submitting directly to AI auto-design.

### E. AI Chat & Design Assistant (`src/renderer/src/ai/` & `src/renderer/src/design-assistant/`)
* [`src/renderer/src/ai/assistant.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/ai/assistant.ts)
  * Conversational editorial assistant orchestrating auto-design, pre-flight space notifications in Telugu, and quality reviews.
* [`src/renderer/src/ai/chat.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/ai/chat.ts)
  * Chat messaging state, history serialization, and suggested quick-prompts.
* [`src/renderer/src/ai/cleanNews.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/ai/cleanNews.ts)
  * Cleans and sanitizes raw news inputs (removes duplicate kicker phrases, normalizes punctuation).
* [`src/renderer/src/ai/memory.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/ai/memory.ts)
  * AI editorial memory maintaining learned editor preferences while strictly purging unapproved fonts or colors.
* [`src/renderer/src/ai/usage.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/ai/usage.ts)
  * Token tracking and usage metrics for AI calls.
* [`src/renderer/src/design-assistant/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/design-assistant)
  * UI panels, speech button controls, and interactive layout proposal cards in chat.

### F. Application TopBar & MenuBar (`src/renderer/src/top-bar/`)
* [`TopBar.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/top-bar/TopBar.tsx) & [`TopBar.css`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/top-bar/TopBar.css): Application header hosting the MenuBar, project tabs, window controls (minimize/maximize/close), and cloud sync indicators.
* [`menu-bar/MenuBar.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/top-bar/menu-bar/MenuBar.tsx): Dropdown menu system (`File`, `Edit`, `Insert`, `Page`, `View`, `Help`).
* [`menus/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/top-bar/menus): Contains command implementations for each menu dropdown:
  * `file/`: New, Open, Save, Export PDF, Print.
  * `edit/`: Undo, Redo, Cut, Copy, Paste, Select All.
  * `insert/`: Insert Image, Headline, Paragraph, Box, Line, Folio Header.
  * `page/`: Add Page, Delete Page, Reorder Pages, Page Setup.
  * `view/`: Zoom In, Zoom Out, Fit to Screen, Toggle Rulers/Guides.
  * `help/`: Keyboard shortcuts and user guide.
* [`tabs/Tabs.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/top-bar/tabs/Tabs.tsx): Multi-tab manager supporting opening multiple `.newsdesk` editions with accidental close protection and drafts restoration.

### G. Editing Toolbar Subsystem (`src/renderer/src/toolbar/`)
* [`Toolbar.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/toolbar/Toolbar.tsx) & [`Toolbar.css`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/toolbar/Toolbar.css): Horizontal formatting bar hosting context-aware formatting tools.
* [`tools/`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/toolbar/tools): Individual tool widgets:
  * `headline-tool/`: Quick headline typography styling.
  * `font-family/`: Telugu font selector dropdown.
  * `font-size/`: Font size increment/decrement controls.
  * `text-alignment/`: Left, Center, Right, Justify alignment buttons.
  * `bullet-list/` & `numbered-list/`: List formatting handlers.
  * `shapes-tool/`: Tool for drawing rectangles, circles, arch frames, and lines.
  * `normal-color/` & `busy-color/`: Color pickers for text ink and background panels.
  * `drafts-tool/`: Recycle bin / drafts restoration modal for recovered tabs and deleted articles.
  * `language-tool/`: Telugu / English bilingual mode switcher.
  * `pencil-draw/` & `drag-draw/`: Freehand annotation tools.
  * `export-pdf/`: One-click PDF export trigger.
  * `zoom-tool/`: Quick zoom level selector.

### H. Masthead & Folio Header Subsystem (`src/renderer/src/header/`)
* [`HeaderModal.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/header/components/HeaderModal.tsx): Modal for customizing the front-page masthead title, date, price, issue number, edition name, and inside-page running folios.
* [`MastheadPreview.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/header/components/MastheadPreview.tsx): Live SVG/canvas preview of the styled masthead.
* [`headerStore.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/header/store/headerStore.ts): Zustand store persisting masthead and folio configuration.
* [`headerPresets.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/header/utils/headerPresets.ts): Authentic presets matching major Telugu newspapers (Eenadu, Sakshi, Andhra Jyothy).

### I. Global State Management (`src/renderer/src/store/`)
* [`documentStore.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/store/documentStore.ts): Master store managing pages, blocks, active selections, undo history, and `.newsdesk` serialization.
* [`viewStore.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/store/viewStore.ts): UI view state (zoom factor, scroll offsets, selected block IDs, active tool).
* [`tabStore.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/store/tabStore.ts): Multi-tab open editions, closed tab recycling, and draft restoration.
* [`languageStore.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/store/languageStore.ts): UI localization and language toggle.

### J. Authentication Subsystem (`src/renderer/src/auth/`)
* [`LoginModal.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/auth/tsx/LoginModal.tsx) & [`RegisterModal.tsx`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/auth/tsx/RegisterModal.tsx): User login and registration dialogs.
* [`authStore.ts`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/src/renderer/src/auth/ts/authStore.ts): Manages user session state and authentication tokens.

---

## 5. Python AI & Computer Vision Backend (`backend/`)

Located in `backend/app/`, this service provides offline AI, vision analysis, and editorial intelligence via FastAPI.

### A. Core Server & Configuration
* [`main.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/main.py): FastAPI application root defining middleware, CORS, lifespan handlers, and registering API routers.
* [`config.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/config.py): Environment configuration (ports, API keys, model paths).
* [`schemas.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/schemas.py): Pydantic data schemas for requests and responses.

### B. Layout Engine & Composition
* [`design_engine.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/design_engine.py): Multi-page pagination engine solving story placement, column spanning, and visual balance.
* [`composition_renderer.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/composition_renderer.py): High-resolution raster and SVG rendering of designed newspaper pages.
* [`editorial_analysis.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/editorial_analysis.py): Semantic importance scoring, category classification, and lead story detection.
* [`visual_critic.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/visual_critic.py): Evaluates aesthetic quality, checking white space variance, text density, and visual balance.
* [`preflight_export.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/preflight_export.py): Pre-press verification ensuring CMYK compliance, resolution safety, and boundary checks before export.

### C. Vision & OCR (`backend/app/vision/`)
* [`paddle_ocr.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/vision/paddle_ocr.py): Offline OCR extraction using PaddleOCR for Telugu and bilingual scanned news clippings.
* [`layout_yolo.py`](file:///c:/Users/vamsi/OneDrive/Desktop/doggy/backend/app/vision/layout_yolo.py): Computer vision YOLO model detecting bounding boxes of headlines, photos, and captions in newspaper image clippings.

### D. Image Processing (`backend/app/imaging/`)
* `crop.py`: Smart aspect ratio cropping preserving human faces and salient subjects.
* `enhance.py`: Image sharpness, contrast adjustment, and super-resolution upscaling for print.
* `quality.py`: DPI and print-readiness validation.

### E. Multi-Agent AI Subsystem (`backend/app/agents/` & `backend/app/prompts/`)
* `agents/editor.py`: Primary editorial agent planning page budgets and story positioning.
* `agents/reviewer.py`: Critical reviewer agent suggesting typography and balance improvements.
* `agents/reference.py`: Compares current layout against historical Telugu broadsheet reference archives.

### F. Historical Layout Learning & RAG (`backend/app/learning/`)
* `rag.py` & `ingest.py`: Vector database storing analyzed Telugu newspaper clipping features.
* `suggest.py`: Recommends optimal column spans and photo treatments based on historical precedents.

---

## 6. How to Run & Build

### Development Mode
```bash
# 1. Install frontend dependencies
npm install

# 2. Start the desktop app in development
npm run dev
```

### Type Checking & Automated Tests
```bash
# Frontend TypeScript check
npm run typecheck

# Backend Python test suite (84 tests)
cmd /c "$env:PYTHONPATH='backend'; backend\.venv\Scripts\python.exe -m pytest backend/tests"
```

### Production Build & Installer
```bash
# Compile production bundles
npm run build

# Package Windows NSIS desktop installer (.exe)
npm run dist
```
