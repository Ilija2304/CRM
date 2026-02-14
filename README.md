# CRM Starter (Pipedrive‑style) — Next.js + Postgres + Prisma

This is a **full‑stack CRM starter** that gives you a Pipedrive‑like baseline:

- ✅ Email/password auth (NextAuth Credentials)
- ✅ Multi‑tenant Organizations (each user belongs to an org)
- ✅ Deals Pipeline (Kanban board, drag‑and‑drop)
- ✅ People (Contacts) CRUD
- ✅ Companies CRUD
- ✅ Activities + Notes models in DB (UI minimal in this starter)
- ✅ Postgres + Prisma migrations + seed data

> This is **not Pipedrive’s code**. It’s an original starter that implements the common CRM building blocks.

---

## 1) Prerequisites

- Node.js 18+ (or 20+)
- Docker (recommended) for Postgres

---

## 2) Quick start

### A) Start Postgres

```bash
docker compose up -d
```

### B) Configure environment variables

Copy the example env file:

```bash
cp .env.example .env
```

If you used docker compose, you can keep the default `DATABASE_URL`.

Generate a NextAuth secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put it into `NEXTAUTH_SECRET`.

### C) Install deps, migrate, seed, run

```bash
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

Open: http://localhost:3000

---

## 3) What’s included (MVP scope)

### CRM entities
- **Organization**
- **Pipeline** → **Stages**
- **Deals** (value, status, person/company links)
- **People (Contacts)**
- **Companies**
- **Activities** (model only)
- **Notes** (model only)

### Security / tenancy
Every query is filtered by **active organization** from the user session.

---

## 4) Common next steps (roadmap)

If you want this to feel more like Pipedrive, add:

- Stage management UI (create/rename/reorder stages)
- Deal detail drawer (notes, files, activity timeline)
- Activity views + calendar integration
- Email sync (IMAP/Google), email templates
- Permissions (roles) + teams
- Full‑text search (Postgres FTS)
- Reporting: win rate, conversion by stage, forecast by date
- Webhooks + integrations (Slack, Zapier, etc.)

---

## 5) Project structure

- `app/` — Next.js App Router pages and API routes
- `components/` — UI components (Tailwind)
- `lib/` — Prisma + auth helpers
- `prisma/` — schema + seed

---

## License

MIT
