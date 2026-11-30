# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# GDG Sydney back office (app.gdgsydney.com)

@AGENTS.md
@EVENT.md
@BRANDING.md
@PM.md

`PM.md` is the reference for routes, the data model, flows and env vars; `DESIGN.md` (Admin tables, speaker badge) and `PRODUCT.md` cover design. Read them rather than re-deriving from code.

## Commands

- `npm run dev`: dev server on :3000. **Reads and writes production Firestore**, so never click through admin actions here.
- `npm run lint` (`eslint .`), `npx tsc --noEmit` to typecheck, `npm run build`.
- `npm test`: `node --test 'src/**/*.test.ts'`, Node's own runner with native TypeScript (imports use the `.ts` extension). One file: `node --test src/lib/formatting.test.ts`; one case: add `--test-name-pattern "<name>"`. `formatting.test.ts` and the two files it checks are mirrored in the `gdg-sydney` repo: change them in both.
- Emulated stack for anything that writes (four terminals, see PM.md "Operational notes"): `npm run emulators` (needs Java 21), `npm run mail:emulated`, `npm run seed:emulated`, `npm run dev:emulated` (http://127.0.0.1:3001, built into `.next-emulated`).
- `next dev` and `next build` share `.next`; check `pgrep -fl next` for stray servers before building.
- Data scripts in `scripts/*.mjs` take `--dry-run`; read one before running it against production.

## Architecture

- **Three front doors, one Firestore.** The organiser admin (`src/app/admin`, Firebase Auth Google sign-in → `__session` cookie, checked by `verifyAdminSession` in `src/lib/adminSession.ts` plus the `admins` collection), the speaker portal (`src/app/speaker/(portal)`, our own magic link → `portal_session` cookie, `requirePortalSession` in `src/lib/portalAuth.ts`), and unauthenticated routes (`src/app/api/submit-*` form endpoints with CORS for gdgsydney.com, `/api/public/*` read-only projections, and the signed-link confirm pages).
- **All data access is server-side through the Admin SDK** (`src/lib/firebase-admin.ts`). No client component reads Firestore; mutations are server actions (`src/app/admin/*Actions.ts`, `actions.ts`), each of which calls `verifyAdminSession()` itself (directly or through a shared helper in the same file; a new action must too) and returns `{ error?: string }` for the UI to show in `Alert`.
- **`src/lib` holds the domain logic**, one module per concern, shared by admin actions, the portal and the API: event helpers (`events.ts`, `eventScope.ts`, `adminEvent.ts` for the DevFest picker cookie), people and profiles (`people.ts`, `volunteerProfiles.ts`), proposal filing and editing (`proposalFiling.ts`, used by both the form endpoints and the portal), signed links (`speakerConfirm.ts`, `volunteerConfirm.ts`, …), and one `*Email.ts` builder per email, whose copy reads the record's event via `eventCopy.ts`. Document shapes live in `src/lib/types.ts`.
- **Everything is scoped by `eventId`** and filtered/sorted in memory; there are no composite indexes.
- **Sends are explicit admin actions**, never side effects of a status change, and every one goes through `ConfirmAction.tsx`.

## Git

- **Commit as you work**, in small logical commits, without waiting to be asked. Work on a branch, never on `main`: pushing `main` deploys, and changes reach it through pull requests.
- **Match the history's style:** check `git log` first. Messages are one line, sentence case, saying what the change does in plain words.
- **No AI attribution:** no Co-Authored-By or similar lines in commits or PRs.
- **Don't push unless asked.** When a change is done, list what changed and the commits made.

## Session Startup

At the start of every session:
1. State the active milestone and the next concrete task from `PM.md`
2. Flag any blockers (missing env vars, unresolved dependencies, unclear requirements)
3. Don't wait to be asked — suggest the next step after completing any task

## Coding Conventions

- **App Router only** — all pages and layouts use the Next.js App Router (`src/app/`). No Pages Router patterns.
- **Server components by default** — only add `'use client'` when the component needs interactivity (state, effects, event handlers).
- **Component location** — shared components go in `src/components/`. Page-specific components stay co-located in the route folder.
- **Tailwind for styling** — use Tailwind classes as the first and default approach. Only fall back to inline styles, `globals.css`, or custom CSS when a class genuinely cannot express the style needed. No separate CSS modules or styled-components.
- **Tailwind v4** — this project uses Tailwind v4. Always refer to v4 docs. Config lives in `globals.css` via `@theme` — there is no `tailwind.config.ts`.
- **Google brand colors** — always use the Tailwind utilities (`text-google-blue`, `bg-google-red`, etc.) rather than hardcoded hex values. Refer to `BRANDING.md` for the full palette.
- **Font usage** — `font-sans` (Google Sans) for all UI text, `font-mono` (Google Sans Mono) for code-style accents, data labels, and short metadata lines. Available weights are 400, 500 and 700 only; there are no italic faces.
- **TypeScript strictly** — no `any` types. Define interfaces for all Firestore document shapes.
- **Descriptive variable names** — names should clearly communicate intent. Avoid single-letter variables, abbreviations, and generic names like `data`, `item`, or `temp`.
- **Error handling** — all errors must be caught and surfaced to the user. Server, network and save failures go to the custom-built alert component anchored to the bottom-left of the screen (`src/components/Alert.tsx`), which stays until dismissed. Form validation (a required field left empty, an invalid value) is shown under the field itself with `aria-invalid` and `aria-describedby`, and focus moves to the first field to fix. Error messages must be written in plain, descriptive English — no raw error objects, status codes, or technical jargon shown to the user.
- **Images** — always use `next/image`. All images are stored in Firebase Storage; retrieve URLs from Firestore documents and pass them to `next/image` as the `src`. Never store image files in the repo or `public/`.
- **Loading states** — use skeleton loaders (animated placeholder rectangles) for all async content. Never use spinners or blank sections while data is loading.
- **Accessibility** — all interactive elements must have descriptive `aria-label` attributes. Colour contrast must meet WCAG AA (4.5:1 for normal text, 3:1 for large text).

## Rules

- **Never hardcode secrets.** Use `.env.local` locally and Firebase App Hosting environment variables in production.
- **Firebase agent skills** — always look for and use the appropriate Firebase agent skills to perform tasks related to Firebase.
- **Firebase CLI** — before any Firebase-related task, check that the Firebase CLI is installed (`firebase --version`). If not, install it (`npm install -g firebase-tools`). Always use the Firebase CLI for deployments, emulator setup, and project configuration — never perform these manually through the console when a CLI command exists.
- **Firebase Admin SDK server-side only.** Never import `firebase-admin` in client components.
- **Firebase client SDK for client-side needs.** Use `@/lib/firebase` (client config) in `'use client'` components.
- **All dynamic content via Firestore.** No hardcoded speaker, schedule, sponsor, team, or FAQ data in source code.
- **No in-house payments.** Ticketing is handled by Humanitix. Never build payment flows.
- **Scope discipline.** Don't add features beyond what's in `PM.md` without checking first.
- **Env var discipline.** Whenever a new integration is added, list its required env vars immediately.

## Library Preferences

| Need | Use |
|------|-----|
| Email | Resend (`resend` npm package) |
| Database | Firestore via Firebase Admin SDK (server) / Firebase client SDK (client) |
| Auth | Firebase Auth with Google sign-in for organisers; the speaker portal uses its own emailed magic link (`src/lib/portalAuth.ts`), not Firebase Auth |
| Forms | React controlled components + native validation — no form libraries unless complexity demands it |
| Styling | Tailwind CSS |
| Fonts | `@font-face` in `globals.css` for Google Sans and Google Sans Mono (local woff2 files in `src/fonts/`) |
