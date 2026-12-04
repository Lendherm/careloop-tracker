# CareLoop Tracker

CareLoop Tracker follows a screening result from the day it is issued until the patient has been treated or the case is closed. Each case has one named owner; overdue, rejected, and unassigned work is listed for coordinators to chase.

**Live demo:** https://careloop-tracker.vercel.app  
**Repository:** https://github.com/Lendherm/careloop-tracker  
**Project board:** https://github.com/users/Lendherm/projects/1

## Team Members

- Luis Emilio Nathanael De la rosa Meneses (`Lendherm`) — https://github.com/Lendherm/wdd430-portfolio
- Rebeca Arredondo (`rarredondo9`) — https://github.com/rarredondo9/wdd430-portfolio
- Chawanangwa Gondwe (`Chagon-Nehe`) — https://github.com/Chagon-Nehe/wdd430-portfolio
- Ogwal Allan (`Allan2468coder`) — https://github.com/Allan2468coder/wdd430

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Auth.js v5 (Credentials provider, JWT sessions)
- PostgreSQL (Neon) + Prisma
- Vercel hosting

## Getting Started (local)

```bash
npm install
cp .env.example .env.local
```

Set in `.env.local`:

- `DATABASE_URL` — Neon Postgres connection string
- `AUTH_SECRET` — `npx auth secret` or `openssl rand -base64 32`
- `AUTH_URL` — `http://localhost:3000` for local

```bash
npx prisma db push
npm run dev
```

Open http://localhost:3000

```bash
npm run lint
npm run format
npm run build
```

## Demo credentials

Register a new account at `/register`, or use an existing Neon account:

- Email: `luis.w04.test@careloop.local`
- Password: `TestPass1`
- Role: coordinator

Auth provider: **Auth.js v5** (Credentials), not Clerk.

## Key user flows

1. Register with a role → auto sign-in → `/cases`
2. Create a case (patient code + result date) → detail with timeline
3. Edit case status/fields → timeline event recorded
4. On an open case, a clinician can send a referral to another clinician
5. The receiving clinician can accept or reject; the sender can edit or cancel while pending
6. Coordinators see rejected referrals in a follow-up section on `/cases`
7. Soft-delete (close) a case from the detail page with a closure note
8. Update profile name/organization at `/profile`
9. Sign out from header or profile

## CRUD coverage (graders)

| Model | Create | Read | Update | Delete (soft) |
|---|---|---|---|---|
| **User** | `/register` | `/profile` | profile form | Soft-delete account (`deactivatedAt`) |
| **Case** | `/cases/new` | list/detail | `/cases/[id]/edit` | Close case (`status=closed` + note) |

## App routes

| Route | Access | Description |
|---|---|---|
| `/` | Public | Product landing |
| `/login`, `/register` | Public | Auth.js credentials |
| `/profile` | Authenticated | View + update profile |
| `/cases` | Authenticated | Case list (client fetch → API → DB) |
| `/cases/new` | Authenticated | Create case |
| `/cases/[id]` | Authenticated | Case detail (status, owner, timeline, referrals) |
| `/cases/[id]/edit` | Authenticated | Update case |

## API notes

| Method | Path | Description |
|---|---|---|
| `GET` / `POST` | `/api/auth/[...nextauth]` | Auth.js handlers |
| `GET` | `/api/cases` | Returns accessible cases for the signed-in user (Prisma), including rejected-referral counts for coordinators. Consumed by `CasesListClient`. |

Mutations for auth, profile, cases, and referrals use Server Actions in `lib/actions/`.
Referral lifecycle actions are in `lib/actions/referrals.ts`; the receiving clinician
can view a case while its referral is pending.

## Architecture

```
Client component (CasesListClient)
  → GET /api/cases (Route Handler)
    → Prisma / Neon Postgres
```

Protected routes are gated by Auth.js middleware (`/profile`, `/cases`, etc.).

## Deployment (Vercel)

1. Import the GitHub repo in Vercel (team/scope as needed)
2. Set environment variables: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL` (production URL)
3. Build command: `prisma generate && next build` (or rely on `postinstall`)
4. Deploy production from the release branch / `main` after merge

## Workflow

- Work on feature branches (`feature/...`)
- Open a Pull Request into `main`
- At least one teammate review before merge
- Track work on the GitHub Project board

## Documentation

- [Project Constitution](docs/constitution.md)
- [Project Specification](docs/specification.md)
- [Architecture & Design (W03)](docs/architecture-and-design.md)
- [Contributing / Branching](CONTRIBUTING.md)

## Known Issues / Opportunities

- Coordinator queue filters (#7) not finished
- Dashboard metrics portion of (#8) not finished (soft-close with note is implemented)
- Teammate PRs #11/#12 overlap #10 MVP and remain open for history; production tracks `main` (merged #10)
- JWT header name/org may lag until re-login after profile update
- GitHub collaborator invites still pending for some teammates
- Do not soft-delete the shared demo account if graders still need it
