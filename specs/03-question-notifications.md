# Spec 03: Question Notification Badges

## Objective
Increase study visibility by projecting the amount of unanswered questions onto the main Sidebar tree navigation.

## Requirements
1. **Store Selector Method**:
   - Write a helper `getUnansweredQuestionsCount(nodeId, type)` that counts unanswered questions inside a note, or aggregately counts all of them inside a class folder.
2. **Sidebar Modification (`src/components/Sidebar.tsx`)**:
   - Inside the map iteration building the `cp-tree__node`, call the method to determine how many unanswered questions exist.
   - Inject a custom notification pill next to the label:
     `<span className="cp-tree__notification-pill">{count}</span>`
3. **Aesthetic Consistency**:
   - Create CSS targeting `.cp-tree__notification-pill` inside `globals.css` mimicking a red Windows XP error or balloon badge (bold, white text, red background, slight border).

## Acceptance Criteria
- Creating a question inside a Note instantly updates the Badge counter on both the Note level and implicitly increments the parent Class folder level.
- Answering the question decrements the bubble. If `0`, badge does not render.
