# 📰 NewsDesk — AI Newspaper & E-Paper Design Studio

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-44-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)

> ✨ **NewsDesk** is a professional AI-powered Telugu & bilingual broadsheet newspaper typesetting, pagination, and e-paper studio. It combines an **Electron + React 19 + TypeScript** desktop application, an integrated **Mandalam E-Paper Templates Studio** with a millimeter grid engine, and a local **Python FastAPI + AI/ML** backend (PaddleOCR, Whisper, YOLO, Gemini AI).

### 👥 Authors & Creators

| ✨ Creator | 💼 Role | 🛠️ Focus Areas |
| :--- | :--- | :--- |
| 👨‍💻 **Vamshi Batthula** | **Co-Author & Creator** | 🏗️ Architecture, AI Newspaper Studio & Full-Stack Engineering |
| 👩‍💻 **Vaishnavi Pogula** | **Co-Author & Creator** | 🎨 Product Design, Editorial Templates & System Engineering |

---

## 1. 🔄 End-to-End Application Workflow

```mermaid
flowchart TD
    Start(["Launch NewsDesk Desktop App"]) --> Landing["Landing Page\n(3D Interactive Newspaper Showcase)"]
    Landing --> Auth{"User Authenticated?"}

    Auth -- "No (Sign In / Register)" --> AuthPages["Authentication Flow\n(Login / Register / Forgot Password)"]
    AuthPages --> Hub
    Auth -- "Yes" --> Hub["Mandalam Studio Hub\n(Home, Search, Recently Opened, Profile & Logout)"]

    Hub --> Choice{"Choose Workflow"}

    Choice -- "Click 'New Design'" --> AIStudio["AI Newspaper Studio Workspace\n(8-Col Broadsheet Canvas + NewsPanel + Toolbar + AiChat)"]
    Choice -- "Click 'Templates'" --> TplGallery["Templates Gallery\n(Editorial Broadsheet & Magazine 6-Page Layouts)"]

    subgraph AIWorkflow["Track A: AI-Assisted Broadsheet Designer"]
        AIStudio --> AddNews["Add / Import / Voice-Dictate News\n(NewsPanel + Offline Whisper AI)"]
        AddNews --> AutoLayout["AI Auto-Layout & Pagination\n(AutoLayout Engine + FastAPI Multi-Agent AI)"]
        AutoLayout --> Refine["Manual Polish on Canvas\n(Masthead, Fonts, Shapes, Cutouts, Multi-Tab Drafts)"]
        Refine --> Preflight["Pre-Flight & Visual Critic\n(CMYK, Overflow, Balance Check)"]
        Preflight --> ExportAI["Export Print-Ready PDF / .newsdesk Project"]
    end

    subgraph TemplateWorkflow["Track B: Mandalam Fixed-Grid E-Paper Studio"]
        TplGallery --> TplEditor["Mandalam E-Paper Editor\n(17 Page Layouts + 1-8 Col Millimeter Grid Engine)"]
        TplEditor --> EditSlots["Fill Editable Story Slots\n(Title, Subtitle, Byline, Body, Image Paste & Crop)"]
        EditSlots --> ReadMore["Auto Overflow Detection\n('Read More' Full-Story Reader Modal)"]
        ReadMore --> ExportTpl["Export 300 DPI PDF / Print Replica ePaper / JSON Backup"]
    end

    AIStudio -- "Click 'Back' in TopBar" --> Hub
    TplEditor -- "Click Home Icon" --> Hub
    Hub -- "Log Out" --> Landing
```

---

## 2. 🏗️ System Architecture Diagram

```mermaid
flowchart TD
    subgraph DesktopShell["Electron Desktop Shell (src/main)"]
        MainIndex["main/index.ts (App Lifecycle & Window)"]
        VoiceWorker["main/voiceWorker.ts (Offline Whisper AI)"]
        Modules["main/modules (File I/O, Auth, AI, Voice, Server)"]
    end

    subgraph PreloadBridge["Security Bridge (src/preload)"]
        Preload["preload/index.ts (window.desktop contextBridge)"]
    end

    subgraph FrontendUI["React 19 Frontend (src/renderer)"]
        AppRouter["App.tsx (Landing -> Auth -> Hub -> AI Workspace)"]
        LandingAuth["LandingPage + Login / Register / Profile Modals"]
        TemplateHost["NewDesignPage.tsx (postMessage Bridge)"]
        MandalamStudio["public/template (Mandalam Studio + Millimeter Grid)"]
        AIWorkspace["AI Workspace (TopBar, Toolbar, NewsPanel, Canvas, AiChat)"]
        Stores["Zustand Stores (document, view, tabs, auth, language)"]
        LayoutEngine["Auto-Layout, Paper Style & Text Measure Engine"]
    end

    subgraph PythonBackend["Python AI & Vision Backend (backend/app)"]
        FastAPI["FastAPI Server (main.py)"]
        Agents["Multi-Agent AI (Editor, Reviewer, Reference)"]
        DesignEngine["Design Engine & Composition Renderer"]
        VisionOCR["PaddleOCR, YOLO Layout & Image Enhancement"]
        LearningRAG["Historical Broadsheet RAG & Pre-Flight Critic"]
    end

    MainIndex --> Preload
    Preload --> FrontendUI
    DesktopShell --> PythonBackend
    AppRouter --> LandingAuth
    AppRouter --> TemplateHost
    TemplateHost <--> MandalamStudio
    TemplateHost -- "New Design -> Open AI Tool" --> AIWorkspace
    AIWorkspace --> Stores
    LayoutEngine --> Stores
    AIWorkspace --> PythonBackend
```

---

## 3. 📂 Project Structure & Module Guide

### Root Configuration
| File | Purpose |
| :--- | :--- |
| [`package.json`](package.json) | Project dependencies (Electron 44, React 19, Vite, Zustand, Telugu fonts) and scripts (`dev`, `build`, `typecheck`, `dist`). |
| [`electron.vite.config.ts`](electron.vite.config.ts) | `electron-vite` build config for `main`, `preload`, and `renderer` with `@/` and `@shared/` path aliases. |
| [`tsconfig.json`](tsconfig.json) | Master TypeScript configuration coordinating [`tsconfig.node.json`](tsconfig.node.json) and [`tsconfig.web.json`](tsconfig.web.json). |
| [`LICENSE`](LICENSE) | MIT License copyright notice. |
| [`.gitignore`](.gitignore) | Excludes `node_modules/`, `out/`, `release/`, `.venv/`, SQLite databases, and copyrighted reference media. |

---

### A. Electron Main Process, Preload & Shared (`src/`)
* **Main Process ([`src/main/`](src/main))**:
  * [`src/main/index.ts`](src/main/index.ts) — Single-instance lock, BrowserWindow creation, IPC service registration.
  * [`src/main/voiceWorker.ts`](src/main/voiceWorker.ts) — Offline speech-to-text via OpenAI Whisper + ONNX Runtime.
  * [`src/main/modules/01-file/`](src/main/modules/01-file) — Native Save/Open dialogs, `.newsdesk` project I/O, and Chromium `printToPDF`.
  * [`src/main/modules/02-auth/`](src/main/modules/02-auth) — Local session & credential handling.
  * [`src/main/modules/03-ai/`](src/main/modules/03-ai) — AI IPC bridge between UI chat and backend/Gemini services.
  * [`src/main/modules/04-voice/`](src/main/modules/04-voice) — Streams microphone audio into `voiceWorker.ts`.
  * [`src/main/modules/05-server/`](src/main/modules/05-server) — Auto-spawns and supervises `uvicorn app.main:app`.
  * [`src/main/modules/window/`](src/main/modules/window) — Desktop window sizing, security navigation guards, and shortcuts.
* **Preload ([`src/preload/index.ts`](src/preload/index.ts))** — Exposes typed `window.desktop` APIs via `contextBridge`.
* **Shared ([`src/shared/desktop.ts`](src/shared/desktop.ts))** — Shared TypeScript IPC contracts between Main and Renderer.

---

### B. Frontend UI, Mandalam Templates & AI Studio (`src/renderer/`)

#### 1. Entry, Landing & Authentication
* [`src/renderer/src/App.tsx`](src/renderer/src/App.tsx) — Routes cleanly across **Landing Page**, **Login / Register**, **Mandalam Studio Hub**, and **AI Newspaper Workspace**.
* [`src/renderer/src/landing/`](src/renderer/src/landing) — Interactive broadsheet-inspired Landing Page.
* [`src/renderer/src/auth/`](src/renderer/src/auth) — Login, Registration, Forgot Password, Profile Modal, and `authStore.ts`.

#### 2. Mandalam E-Paper Templates Studio (`src/renderer/public/template/` & `src/renderer/src/new-design/`)
* [`src/renderer/src/new-design/NewDesignPage.tsx`](src/renderer/src/new-design/NewDesignPage.tsx) & [`NewDesignPage.css`](src/renderer/src/new-design/NewDesignPage.css) — Isolated full-viewport host wrapper bridging **New Design** (opens AI Studio Workspace) and **User Profile / Logout** via `postMessage`.
* [`src/renderer/public/template/mandalam-studio.html`](src/renderer/public/template/mandalam-studio.html), [`mandalam-studio.css`](src/renderer/public/template/mandalam-studio.css), [`mandalam-studio.js`](src/renderer/public/template/mandalam-studio.js), and [`newspaper-grid.js`](src/renderer/public/template/newspaper-grid.js):
  * **Home Dashboard**: Search designs, Recently Opened (Grid/List toggle), Received papers view, JSON backup import, Profile menu, Floating `＋` menu, and direct **New Design → AI Tool** launch.
  * **Millimeter Grid Engine**: 1–8 columns, gutter & 4-side margins in mm, toggleable guides, snap-to-grid, and free mm story positioning.
  * **17 Page Layouts & Master Page**: Broadsheet, Classic, Lead, Magazine, U-Frame, L-Corner, Mosaic, Compact, reusable custom page templates, and shared Masthead/Edition/Footer settings.
  * **Pro Story Editing**: Telugu Serif/Sans typography, colors/highlights, story clip styles, `Ctrl+V` image paste & interactive Crop (Zoom/X/Y), drag-and-drop reorder, auto **`Read More →`** modal reader, and **300 DPI PDF / Print Replica ePaper** export.

#### 3. AI Newspaper Workspace (`src/renderer/src/`)
* **Editorial Canvas ([`src/renderer/src/canvas/`](src/renderer/src/canvas))** — Pan/zoom 8-column broadsheet canvas, draggable/resizable blocks, multi-column Telugu typography, editorial image cutouts, and pastel cards.
* **Auto-Layout & Typesetting Engine ([`src/renderer/src/editor/`](src/renderer/src/editor))** — Multi-page pagination (`autoLayout.ts`), Telugu hyphenation (`hyphenate.ts`), DOM text measurement (`textMeasure.ts`), broadsheet styling (`paperStyle.ts`), undo/redo history, and voice dictation.
* **News Panel ([`src/renderer/src/news-panel/`](src/renderer/src/news-panel))** — Article list, priority controls, format selector (Main Broadsheet, Tabloid, District Edition), and news upload modal.
* **AI Design Assistant ([`src/renderer/src/ai/`](src/renderer/src/ai) & [`design-assistant/`](src/renderer/src/design-assistant))** — Conversational editorial assistant, news cleaner, layout proposals, and voice input.
* **TopBar, Toolbar & Header ([`top-bar/`](src/renderer/src/top-bar), [`toolbar/`](src/renderer/src/toolbar), [`header/`](src/renderer/src/header))** — Back-to-Hub navigation, multi-tab editions, drafts recovery, Telugu font pickers, color tools, shapes, masthead presets, and PDF export.
* **State Stores ([`src/renderer/src/store/`](src/renderer/src/store))** — Zustand stores for documents, viewport, tabs, language, and article reader.

---

### C. Python AI & Computer Vision Backend (`backend/app/`)
* **Core**: [`main.py`](backend/app/main.py), [`config.py`](backend/app/config.py), [`schemas.py`](backend/app/schemas.py)
* **Editorial & Layout Intelligence**: [`design_engine.py`](backend/app/design_engine.py), [`composition_renderer.py`](backend/app/composition_renderer.py), [`editorial_analysis.py`](backend/app/editorial_analysis.py), [`visual_critic.py`](backend/app/visual_critic.py), [`preflight_export.py`](backend/app/preflight_export.py)
* **Vision & Imaging**: [`vision/paddle_ocr.py`](backend/app/vision/paddle_ocr.py), [`vision/layout_yolo.py`](backend/app/vision/layout_yolo.py), `imaging/` (smart face-aware crop, print enhancement, DPI checks)
* **Multi-Agent & RAG**: `agents/` (`editor.py`, `reviewer.py`, `reference.py`) and `learning/` (`rag.py`, `ingest.py`, `suggest.py`)

---

## 4. 🚀 Getting Started

### Prerequisites
* **Node.js** 20+ (22.13+ recommended)
* **Python** 3.11+ (with `backend/.venv` for local AI/ML backend)

### Development Mode
```bash
# 1. Install frontend & Electron dependencies
npm install

# 2. Launch the desktop app in development mode
npm run dev
```

### Type Checking & Tests
```bash
# Frontend & Electron TypeScript check
npm run typecheck

# Backend Python test suite (84 tests)
# PowerShell:
$env:PYTHONPATH="backend"; backend\.venv\Scripts\python.exe -m pytest backend/tests
```

### Production Build & Windows Installer
```bash
# Build production Electron + React + Template bundles
npm run build

# Package Windows NSIS installer (.exe)
npm run dist
```

---

## 5. 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for full details.
Copyright © 2026 **Vamshi Batthula** & **Vaishnavi Pogula**.
