# KeedoHub

**The Creative Infrastructure for Artists and Businesses.**

KeedoHub is a creative infrastructure, managed creative production, and creative resource platform built for **Artists** and **Brands**.

---

## Core Capabilities

- **Unified Client Workspace (`Artist` & `Brand`)**: Adaptive workspaces covering creative catalogs, production briefs/requests, multi-stage project tracking, deliverable reviews, document suites, subscriptions, and workspace brand/artist profiles.
- **Creative Department & Resource Catalog**: 68 curated creative packs (30 Artist, 38 Brand & Business across 18 industry verticals), monthly drops, user collections/favourites/history, entitlement verification, and multi-format exports (`PDF`, `PNG`, `SVG`, `ZIP`).
- **Managed Creative Production**: Structured 16-stage production workflow (`AdminProduction`), strict 3-layer asset isolation (internal Admin, workspace client assets, published client deliverables), QC checklists, revision controls, SLA tracking, and AI-assisted brief preparation (`CreativeConcierge`).
- **Documents & Digital Member ID**: 32 curated document suites (16 Artist, 16 Brand), Admin-governed operational templates (`CorporateDocuments`), PDF engine, deterministic collision-safe `KH-ART-*` / `KH-BRD-*` Member IDs, and zero-PII public verification (`?verifyMember=`).
- **Finance, Subscriptions & Billing**: Firestore-backed invoices, receipts, proposals (`clientRespondProposal`), recurring subscription plans, Paystack & Flutterwave checkout/webhooks, usage quotas, and Admin financial reporting.
- **Admin HQ (8 Canonical Pillars)**: `HQ Overview`, `Artist Department`, `Brand Department`, `Shared Operations`, `Creative Products`, `Finance`, `KeedoHub Brand Room` (strictly internal marketing studio), and `Platform Settings` (RBAC, audit logs, CMS, AI Concierge, taxonomy, and launch readiness).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, `jsPDF`, `JSZip`
- **Backend & Data**: Firebase Authentication, Cloud Firestore (named database), Firebase Storage, Firebase Cloud Functions (61 exported callables, triggers, webhooks & scheduled jobs)
- **Server-Side AI**: `@google/genai` inside Cloud Functions (`runCreativeConcierge`)
- **Payments**: Paystack & Flutterwave (server-verified webhooks & checkout)

---

## Local Development

```bash
# Install root dependencies
npm install

# Install Cloud Functions dependencies
npm --prefix functions install

# Start Vite development server (http://localhost:3000)
npm run dev

# Type-check client & build production bundle
npm run lint
npm run build

# Build Cloud Functions TypeScript
npm --prefix functions run build
```

Configure client Firebase values in `firebase-applet-config.json` (project `alpine-scion-kds98`), keep `.firebaserc` defaulting to `demo-keedohub` for local emulators (`production` alias `alpine-scion-kds98`), and provision Cloud Functions runtime secrets via Firebase Secret Manager or `functions/.env.example` for local emulators (never commit secrets).

---

## Documentation Index

- **[System & Architecture Guide](docs/KEEDOHUB_SYSTEM_GUIDE.md)** — Authoritative technical reference covering workspace modes, Creative Department catalogs, 16-stage production, Member IDs, finance/subscriptions, Admin HQ, security boundaries, and Cloud Functions.
- **[Admin Setup Guide](ADMIN_SETUP.md)** — Firebase Auth & Admin HQ verification setup (`alpine-scion-kds98`).
- **[QA & Emulator Testing Guide](QA_SETUP.md)** — Running Firestore Rules, Storage Rules, Cloud Functions emulator suites, and TypeScript unit tests.
