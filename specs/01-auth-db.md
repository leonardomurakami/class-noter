# Spec 01: Authentication & PostgreSQL Backend

## Objective
Replace the completely client-side `localStorage` data store in `src/lib/store.ts` with a robust Next.js server-side backend utilizing PostgreSQL and NextAuth for user authentication.

## Requirements
1. **Prisma Setup**: Initialize Prisma (`npx prisma init`) and configure `schema.prisma` for PostgreSQL.
2. **Data Models**:
   - `User` (NextAuth default schema)
   - `ClassItem` (id, name, color, userId, createdAt, sortOrder)
   - `NoteItem` (id, classId, title, type, content, format, createdAt, updatedAt, sortOrder)
   - `QuestionItem` (id, noteId, question, answer, createdAt, answeredAt)
3. **NextAuth Integration**:
   - Set up `@auth/prisma-adapter` and `next-auth`.
   - Implement simple Credentials Provider or GitHub OAuth based on environment variables.
   - Create a Login Page strictly matching the Windows XP aesthetic of the application.
4. **Data Hook Migration**:
   - Refactor `src/lib/store.ts` from local external sync into server actions (or React Query/SWR hooks fetching from `/api/...`).
   - Ensure components reflect database persistence asynchronously instead of synchronously.

## Acceptance Criteria
- User can successfully log into the app via `/login`.
- Refreshing the page persists the state via cookie session.
- Creating a class/note correctly posts to the PostgreSQL database mapping to the specific logged-in user.
