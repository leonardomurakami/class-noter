# ClassNotes Pro v3.1 — Implementation Plan

> *"Enterprise-Grade Academic Note Management Solution"*

## 1. Project Overview

**ClassNotes Pro** is a single-page web application that emulates the look and feel of mid-2000s corporate intranet software — think Windows XP Luna theme, Internet Explorer 6 toolbars, beveled buttons, blue gradient title bars, Tahoma fonts, and that unmistakable "IT department approved" energy.

Beneath that lovingly boring exterior, it is a fully functional academic notebook for:
- Registering and organizing **class notes** grouped by class/category
- Creating **test summaries** tied to specific classes
- Defining **study questions** with trackable answer sections (unanswered count displayed in status bar)
- Writing in **Markdown** or **LaTeX** with seamless toggle between edit and rendered views

![Design Reference](./docs/design_reference.png)

---

## 2. Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Structure** | HTML5 (semantic) | Simple, no build step |
| **Styling** | Vanilla CSS | Full control over the skeuomorphic 2000s aesthetic |
| **Logic** | Vanilla JavaScript (ES6+) | No framework overhead; SPA via DOM manipulation |
| **Markdown Rendering** | [markdown-it](https://github.com/markdown-it/markdown-it) v14 via CDN | Lightweight, extensible, browser-native |
| **LaTeX Rendering** | [KaTeX](https://katex.org/) v0.16 via CDN | Fastest client-side math rendering; sufficient for class notes |
| **Persistence** | `localStorage` + JSON | No server needed; data stays on device |
| **Fonts** | Tahoma, Segoe UI, Trebuchet MS (system) | Period-authentic; no external font CDN needed |
| **Icons** | Inline SVG sprites mimicking XP-era toolbar icons | Self-contained, no dependencies |
| **Dev Server** | `npx serve .` or Python `http.server` | Zero config local preview |

### CDN Dependencies (loaded in `index.html`)
```
markdown-it    → https://cdn.jsdelivr.net/npm/markdown-it@14.1.0/dist/markdown-it.min.js
KaTeX CSS      → https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css
KaTeX JS       → https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js
KaTeX auto-render → https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js
```

---

## 3. Architecture

### 3.1 File Structure

```
notebook/
├── index.html              # Single entry point; app shell
├── css/
│   ├── reset.css            # Minimal CSS reset
│   ├── xp-theme.css         # Windows XP Luna-inspired design tokens & components
│   ├── layout.css           # App layout: sidebar, toolbar, content, status bar
│   ├── editor.css           # Editor & rendered-view styles
│   └── components.css       # Dialogs, tree-view, buttons, toasts
├── js/
│   ├── app.js               # App initialization & router
│   ├── store.js             # Data layer (localStorage CRUD)
│   ├── sidebar.js           # Tree-view navigation component
│   ├── toolbar.js           # Toolbar actions & button bindings
│   ├── editor.js            # Markdown/LaTeX editor + toggle logic
│   ├── renderer.js          # markdown-it + KaTeX rendering pipeline
│   ├── questions.js         # Question/answer tracking system
│   ├── dialogs.js           # Modal dialogs (new class, new note, etc.)
│   └── statusbar.js         # Status bar component (question count, word count)
├── icons/
│   └── sprites.svg          # XP-style toolbar icon sprites
├── docs/
│   └── design_reference.png # Aesthetic reference
├── PLAN.md                  # This file
├── AGENTS.md                # Agent assignments
└── README.md                # User-facing documentation
```

### 3.2 Data Model

All data persisted as JSON in `localStorage` under the key `classnotes_pro_data`.

```jsonc
{
  "classes": [
    {
      "id": "uuid",
      "name": "CS 210 - Data Structures",
      "color": "#3366CC",        // Category color
      "createdAt": "ISO-8601",
      "sortOrder": 0
    }
  ],
  "notes": [
    {
      "id": "uuid",
      "classId": "uuid",          // FK → classes.id
      "title": "Midterm Review Notes",
      "type": "note | summary",   // "note" = class notes, "summary" = test summary
      "content": "# raw markdown or latex source",
      "format": "markdown | latex",
      "createdAt": "ISO-8601",
      "updatedAt": "ISO-8601",
      "sortOrder": 0
    }
  ],
  "questions": [
    {
      "id": "uuid",
      "noteId": "uuid",           // FK → notes.id
      "question": "What is the time complexity of quicksort?",
      "answer": "",               // Empty = unanswered
      "createdAt": "ISO-8601",
      "answeredAt": null
    }
  ]
}
```

### 3.3 Component Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Title Bar   (ClassNotes Pro v3.1 - [Active Notebook])   │
├──────────────────────────────────────────────────────────┤
│  Menu Bar    (File  Edit  View  Navigate  Tools  Help)   │
├──────────────────────────────────────────────────────────┤
│  Toolbar     (New Note | Save | Delete | Print | ...)    │
├────────────┬─────────────────────────────────────────────┤
│            │  Content Header (Note Title + Last Modified) │
│  Sidebar   │─────────────────────────────────────────────│
│  (Tree     │                                             │
│  View)     │  Editor (textarea) / Rendered View          │
│            │  ┌─────────────────────────────────────┐    │
│  Classes   │  │  Toggle: [Edit] [Preview]           │    │
│   └ Notes  │  │  Format: [Markdown ▾] [LaTeX ▾]    │    │
│   └ Notes  │  │                                     │    │
│            │  │  Content area                       │    │
│            │  │  ...                                │    │
│            │  └─────────────────────────────────────┘    │
├────────────┴─────────────────────────────────────────────┤
│  Status Bar  (3 questions unanswered | 1,204 words | …)  │
└──────────────────────────────────────────────────────────┘
```

---

## 4. Feature Specification

### 4.1 Class Management
- Create, rename, delete, and reorder classes
- Each class gets a color tag (from a fixed palette of corporate-safe colors)
- Classes appear as expandable tree nodes in the sidebar
- Deleting a class prompts confirmation and cascades to all child notes

### 4.2 Note Management
- Create notes within a class (type: **Class Note** or **Test Summary**)
- Notes grouped under their parent class in the tree-view
- Notes have: title, content, format (markdown or latex), timestamps
- Auto-save on content change (debounced 1s)
- Manual save via toolbar button or Ctrl+S

### 4.3 Editor / Renderer Toggle
- **Edit Mode**: Full-size `<textarea>` with monospace font, line numbers gutter
- **Preview Mode**: Rendered output via markdown-it (for Markdown) or KaTeX (for LaTeX)
- Toggle is a segmented button pair: `[✏ Edit] [👁 Preview]` — XP-style depressed/raised
- Format selector dropdown: `Markdown ▾` / `LaTeX ▾`
- Switching format does NOT destroy content; just changes the rendering pipeline
- LaTeX mode uses KaTeX for both inline (`$...$`) and display (`$$...$$`) math
- Markdown mode uses markdown-it with KaTeX plugin for math blocks

### 4.4 Question Tracking System
- Inside any note, user can add "study questions" via a toolbar button or dialog
- Each question auto-creates an answer placeholder (initially empty)
- Questions panel shows within the note as a collapsible section at the bottom
- **Status bar** displays global count: `"📋 3 questions unanswered across all notebooks"`
- Questions can be marked as answered (answer text saved)
- Filter view: show all unanswered questions across all notes

### 4.5 UI / Aesthetic Requirements (The Boringcore Spec)

| Element | Specification |
|---------|--------------|
| **Window Chrome** | Faux title bar with blue gradient (#0054E3 → #3C8CF4), white bold title, min/max/close buttons (decorative) |
| **Menu Bar** | Grey (#D4D0C8) bar with hover-highlighted text items |
| **Toolbar** | Silver gradient bar, 24×24 icons with text labels, separator dividers, depressed state on active |
| **Buttons** | 2px outset border, #D4D0C8 background, darkened on `:active`, subtle gradient on hover |
| **Sidebar** | Left panel (220px), tree-view with ▶/▼ expand icons, folder/document icons, dotted tree lines |
| **Content Area** | White (#FFFFFF) background, 1px inset border, paper-like appearance |
| **Status Bar** | Bottom bar, grey, sunken panels with info segments |
| **Font Stack** | `Tahoma, "Segoe UI", Geneva, sans-serif` — 11px base size |
| **Colors** | Blues (#003C74, #0054E3, #3C8CF4), Greys (#D4D0C8, #ECE9D8, #808080), Whites |
| **Scrollbars** | Styled to look chunky and XP-like (where CSS allows) |
| **Dialogs** | Modal overlay with XP-style window frame, OK/Cancel buttons, input fields with inset borders |

---

## 5. Definition of Done

A feature/the project is considered **DONE** when ALL of the following are satisfied:

### 5.1 Functional Completeness
- [ ] User can create, rename, and delete classes
- [ ] User can create notes (class note or test summary) within any class
- [ ] Notes are grouped under their parent class in the sidebar tree-view
- [ ] User can write content in Markdown format with live preview toggle
- [ ] User can write content in LaTeX format with live preview toggle
- [ ] Format toggle (Markdown ↔ LaTeX) works without data loss
- [ ] Edit/Preview toggle transitions seamlessly (no flicker, no scroll reset)
- [ ] User can add questions to any note
- [ ] Questions automatically generate answer placeholder sections
- [ ] Status bar displays unanswered question count across all notebooks
- [ ] User can answer questions and mark them as completed
- [ ] All data persists in localStorage across page reloads
- [ ] Auto-save works with debounced saving (1 second delay)
- [ ] Ctrl+S triggers manual save with visual feedback

### 5.2 UI/Aesthetic Fidelity
- [ ] Window chrome with blue gradient title bar is rendered
- [ ] Menu bar is functional and styled authentically
- [ ] Toolbar has XP-era icons with text labels and correct states
- [ ] Sidebar tree-view has expand/collapse, folder icons, dotted connector lines
- [ ] All buttons use outset/inset borders and grey gradients
- [ ] Content area has paper-like inset border appearance
- [ ] Status bar with sunken panel segments is rendered
- [ ] Font stack is `Tahoma` at 11px base
- [ ] Overall impression reads as "2005 corporate intranet app"

### 5.3 Technical Quality
- [ ] No JavaScript errors in the console on any user flow
- [ ] Application loads and renders within 2 seconds on localhost
- [ ] All interactive elements have unique, descriptive IDs
- [ ] Code is modular (separate JS files per component)
- [ ] CSS is organized into logical files (theme, layout, editor, components)
- [ ] Data model is normalized and consistent
- [ ] localStorage operations are wrapped with try/catch error handling

### 5.4 Edge Cases Handled
- [ ] Empty states: no classes, no notes, no questions — all show helpful messages
- [ ] Long note titles truncate gracefully in sidebar
- [ ] Large notes (10k+ characters) render without lag
- [ ] Switching between notes preserves edit state
- [ ] Deleting the currently active note navigates to a sibling or empty state
- [ ] localStorage quota exceeded shows user-friendly error

---

## 6. Milestones & Phases

### Phase 1: Foundation (Shell + Theme)
Build the app shell with XP-themed chrome, sidebar skeleton, toolbar, and status bar. No functionality yet — just the aesthetic scaffolding.

**Deliverables:** `index.html`, `css/*`, icon sprites, app shell renders correctly.

### Phase 2: Data Layer + Class Management
Implement `store.js` with full CRUD for classes, notes, and questions. Build the sidebar tree-view with class management dialogs.

**Deliverables:** Classes can be created/renamed/deleted, tree-view renders, data persists.

### Phase 3: Editor + Renderer
Build the editor component with Markdown/LaTeX input, format toggle, and edit/preview toggle. Integrate markdown-it and KaTeX.

**Deliverables:** Notes can be created, edited, and previewed in both formats.

### Phase 4: Question System + Status Bar
Implement question creation, answer tracking, unanswered count in status bar, and the questions panel within notes.

**Deliverables:** Full question lifecycle works, status bar updates in real-time.

### Phase 5: Polish + Edge Cases
Handle empty states, error boundaries, keyboard shortcuts, and final aesthetic polish.

**Deliverables:** All Definition of Done criteria pass.

---

## 7. Non-Goals (Out of Scope)

- Server-side persistence or user accounts
- Multi-user collaboration
- File import/export (could be a fast follow)
- Mobile-responsive design (this is a *desktop intranet app*, obviously)
- Accessibility beyond basic keyboard navigation (authentic to the era, sadly)
- Print stylesheet (the print button is decorative, as in the 2000s tradition)
