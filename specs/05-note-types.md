# Spec 05: Extra Note Types Expansion

## Objective
Provide more versatile structural typing for students by expanding `type: 'note' | 'summary'` to include customized interactive variants.

## Requirements
1. **Schema Updates (`src/lib/store.ts`)**:
   - Expand `NoteItem.type` to: `'note' | 'summary' | 'flashcard' | 'todo' | 'cheatsheet'`.
2. **Dialog Update (`src/components/Dialogs.tsx`)**:
   - Add new `<option>` choices into the New Note `cp-dlg-note-type` selector map.
3. **Icon Rendering (`src/components/Sidebar.tsx`)**:
   - Dynamically load specific SVGs for the new variants (e.g. `#icon-flashcard`, `#icon-checklist`).
4. **Editor UI Adapters (`src/components/Editor.tsx`)**:
   - Based on 'type', the Editor should optionally render an alternative UI layout instead of the raw markdown textarea.
   - *Example*: A `todo` type dynamically loads a checkbox array builder. A `flashcard` type generates dual Front/Back textareas before saving to JSON content string.

## Acceptance Criteria
- User can create all 5 types from the Create Note prompt.
- The sidebar accurately identifies them.
- They render with specific handling schemas in the editor.
