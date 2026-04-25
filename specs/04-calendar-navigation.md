# Spec 04: Calendar Navigation & Date Saving

## Objective
Introduce a visually integrated Right-Hand Sidebar Calendar that serves both as an aesthetic element and a functional timeline to filter class notes based on their creation date.

## Requirements
1. **Layout Re-Structuring (`src/app/page.tsx`)**:
   - Modify `#cp-body` to allow a 3-pane structure (`Sidebar` -> `Editor` -> `CalendarPane`).
   - Sizing should likely be static (e.g., 200px / flex:1 / 250px).
2. **Calendar Component`:
   - Build a `Calendar.tsx` React component modeled heavily after standard Win32 / XP "Date and Time Properties" calendar aesthetic.
   - The calendar displays the current month, allowing forwards/backwards chevron navigation.
3. **Date Saving Filter**:
   - All `NoteItems` currently utilize `createdAt`. The calendar must highlight days that possess a created Note.
   - Clicking a highlighted day forces the `Sidebar` into a filtered display (e.g. "Notes created on Jan 14th") OR expands the `Editor` to display a concatenated rundown of notes from that day.
   
## Acceptance Criteria
- The layout accommodates a Right Sidebar without squishing Editor formatting negatively.
- Calendar correctly reads global `notes` state and plots highlights dynamically.
- Clicking a specific day filters the active view.
