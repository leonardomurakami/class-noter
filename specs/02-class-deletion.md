# Spec 02: Class Deletion Integrity

## Objective
Connect the pre-existing global `<Dialogs />` confirmation prompt logic explicitly to the Class deletion action within the Sidebar or Context Menus.

## Requirements
1. **Context Menu Extension**:
   - The original vanilla app utilized `.cp-context-menu` triggered via `onContextMenu`. 
   - Recreate the context menu functionality in `src/components/Sidebar.tsx` to handle right-clicks on `cp-tree__item` nodes mapping to classes.
2. **Dialog Wiring**:
   - On right-clicking a Class node and selecting "Delete", call:
     `store.openDialog('confirmDelete', { classId: cls.id });`
3. **Store Logic Polish**:
   - Ensure the delete action in `src/lib/store.ts` correctly bubbles and successfully deletes all cascaded child Notes and Questions. (Basic logic exists but needs verification against active store).

## Acceptance Criteria
- User can right-click a class container, triggering a context menu.
- Deletion prompts the `Confirm Delete` dialog accurately.
- Upon confirming, the class immediately leaves the Sidebar state recursively clearing note selections.
