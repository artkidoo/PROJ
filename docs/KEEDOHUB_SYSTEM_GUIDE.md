# KeedoHub — System & Architecture Guide

**Authoritative Technical Documentation**  
*The Creative Infrastructure for Artists and Businesses.*

This document is the single source of truth for the implemented KeedoHub platform across all three consolidated phases:
1. **Client Experience, Navigation & Workspace Consolidation**
2. **Creative Department & Resource Ecosystem**
3. **Documents, Member ID, Admin Ownership & Final Integration**

Every subsystem, rule, collection, route, and boundary documented below reflects verified repository code.

---

## 1. Product Model & Core Truth

KeedoHub provides creative operations, managed creative production, curated resource catalogs, professional documents, memberships/subscriptions, billing, and digital Member ID credentials under one platform:

- **One unified client workspace** (`src/components/client/ClientWorkspace.tsx`) adapting dynamically to two canonical client types:
  - **`Artist`**
  - **`Brand`**
- **One Admin HQ** (`src/components/admin/AdminHQ.tsx`) organized into **8 canonical pillars** (`src/lib/adminHQNavigation.ts`).
- **One Public Website & Verification Entry** (`src/components/public/PublicSite.tsx`) with CMS-managed pages, Studio Journal, service enquiries, auth flows, and `?verifyMember=` verification modal (`src/components/client/MemberIdCard.tsx`).

### Legacy Account & Workspace Normalization (Dual-Read Compatibility)
`src/lib/accountNormalization.ts` and `src/lib/adminHQNavigation.ts` preserve compatibility for historical client/workspace labels (`Company`, `Business`, `Label`, `Agency`, `Enterprise`, `Personal`, `Startup`, `Corporation`, `Commercial`) by normalizing them cleanly to canonical **`Brand`** (`Artist` remains `Artist`) across Admin partitioning, client routing, Creative Hub audience filtering, and Cloud Function checks.

---

## 2. Public Application & Authentication

### Public Routes (`src/components/public/PublicSite.tsx`)
Hash-routed (`#<route>` / `#<route>/<param>`) and CMS-visibility controlled (`WebsiteCmsContext.tsx`):
- `home` (`PublicHomepage`), `about`, `vision`, `services`, `portfolio`, `artists`, `journal`, `article/<slug>`, `pricing`, `contact/<service>`, `faq`, `terms`, `privacy`, `refund`
- Authentication routes: `login`, `register`, `forgot-password`, `admin-login`
- Query-string verification: `?verifyMember=KH-...` opens the zero-PII `MemberVerificationModal` backed by `verifyPublicMemberId`.

### Auth & Session Routing (`src/context/AppContext.tsx`, `src/lib/firebaseAuth.ts`)
- Firebase Authentication supports Email/Password, password reset, and Google Sign-In.
- `verifyAdminAndProfile()` checks `/admins/{uid}` and `/clientProfiles/{uid}` on server/cache with token refresh retry.
- `canAccessAdminCenter` requires an active, non-revoked `/admins/{uid}` record (`PlatformAdmin`, `Platform Admin`, `SuperAdmin`, `Super Admin`) **and** a non-suspended `/clientProfiles/{uid}` record.
- `App.tsx` enforces route partitioning:
  - Unauthenticated or `appMode === 'public'` -> `PublicSite`
  - Verified active admin -> `AdminHQ`
  - Authenticated client (`Artist` or `Brand`) -> `ClientWorkspace` (gated by `ClientOnboarding` until `onboardingComplete === true`)

---

## 3. Unified Client Workspace (`ClientWorkspace`)

Implemented in `src/components/client/ClientWorkspace.tsx` + `src/lib/clientOS.ts`.

### Navigation Model (5 Primary Destinations + Account Footer)
Each client account has one fixed canonical department (`Artist` or `Brand`), locked to `/clientProfiles/{uid}.accountType` in `firestore.rules` and resolved without client-side switching or `localStorage` overrides (`resolveClientExperience`, `conciergeFunctions.ts`).

All legacy client URLs (`#/overview`, `#/creative-hub`, `#/studio`, `#/concierge`, `#/releases`, `#/content`, `#/requests`, `#/projects`, `#/deliverables`, `#/updates`, `#/proposals`, `#/invoices`, `#/billing`, `#/artist-profile`, `#/brand`) resolve deterministically into:
1. **`home`** (`#/workspace/home`) -> `WorkspaceHome.tsx`
2. **`creative-department`** (`#/workspace/creative-department/<subTab>`) -> `CreativeDepartmentView.tsx`
   - Subtabs: `catalog` (`ClientCreativeHub`), `services` (`WorkspaceStudioHub` + service request intake), `concierge` (`CreativeConcierge`), `planning` (Artist `releases` or Brand `content` inside `ClientStudio`), `assets` (`ClientStudio` Workspace Assets).
3. **`my-work`** (`#/workspace/my-work/<subTab>`) -> `MyWorkView.tsx`
   - Subtabs: `overview`, `requests`, `projects`, `deliverables`, `updates`.
4. **`documents`** (`#/workspace/documents/<subTab>`) -> `DocumentsView.tsx` (`ClientStudio`)
   - Subtabs: `department` (Artist or Brand curated document briefs & suites), `proposals` (read-only + server-validated Approve / Decline / Revision via `clientRespondProposal`), `financial` (Invoices & Receipts read-only + Pay Now checkout).
5. **`membership`** (`#/workspace/membership`) -> `ClientBillingCenter.tsx` (subscriptions, one-time purchases, quota consumption, payment history, plan switch/cancel) + Digital Member ID summary.
6. **`account`** (`#/workspace/account/<subTab>`) -> Account profile, identity & specialization settings (`profile`, `identity`, `assets`), plus full `MemberIdCard`.

### Client Experience Specialization (`src/lib/industryTaxonomy.ts`)
- **Artist Experience**:
  - Genres (**12**): `Afrobeats`, `Gospel / Worship`, `Hip-Hop / Rap`, `R&B / Soul`, `Pop`, `Amapiano`, `Electronic / Dance`, `Rock / Alternative`, `Jazz / Instrumental`, `Classical / Choral`, `Podcast / Spoken Word`, `Other`. (Gospel/Worship lives natively inside Artist.)
  - Artist creative roles (**8**), career stages (**5**), release formats (**6**), platforms (**9**), creative goals (**6**).
  - Dynamic brief intake schema (`getDynamicBriefSchema`) tailors production request fields to release formats, DSP targets, ISRC/UPC metadata, and worship/tour visuals.
- **Brand Experience**:
  - Industry verticals (**18**): `Churches & Ministries`, `Fashion`, `Food & Restaurants`, `Beauty`, `Real Estate`, `Retail & E-commerce`, `Entertainment`, `Events & Hospitality`, `Corporate & Professional Services`, `Technology & Startups`, `Education`, `Wellness & Lifestyle`, `NGOs & Community`, `Automotive`, `Agriculture`, `Finance`, `Construction`, `Other`.
  - Business types (**11**), brand stages (**4**), channels (**8**), creative goals (**6**).
  - Admin-configurable custom genres/roles/verticals/overrides stored via `PlatformSettingsManagement` (`industryTaxonomy` config in `settings/platform`).

---

## 4. Creative Department & Resource Ecosystem

Implemented across `ClientCreativeHub.tsx`, `AdminCreativeProducts.tsx`, `src/data/creativeCatalogSeeds.ts`, `src/lib/creativeProductAccess.ts`, `src/lib/creativeProducts.ts`, `src/lib/creativeEcosystem.ts`, `src/lib/creativeResourcePreviews.ts`, `src/lib/productPackager.ts`, and `functions/src/index.ts`.

### Catalog Structure & Strict Audience Isolation
- **Starter Seed Catalog (`CREATIVE_CATALOG_SEEDS`)**: **68** curated creative packs:
  - **30** `Artist` packs (streaming & DSP kits, release artwork, lyric/motion packs, EPKs, worship/gospel & podcast packs).
  - **38** `Brand` / `Business` / `Brand & Business` packs covering all **18** Brand industry verticals.
  - **Zero** `Shared` or `Miscellaneous` client-facing items (`creativeProducts` rules and client filters reject `Shared` / `Miscellaneous` so Artist and Brand catalogs never cross-bleed).
- **Monthly Drops (`STARTER_CREATIVE_DROPS`)**: 3 starter seasonal/rollout drops in `/creativeDrops`, split into current vs archived views.
- **Client Ecosystem Features**:
  - User-scoped Favourites (`/users/{uid}/favouriteResources`), Collections (`/users/{uid}/resourceCollections`), and History (`/users/{uid}/resourceHistory`).
  - Streaming platform dimension specs matrix (`STREAMING_PLATFORM_DIMENSIONS`), multi-palette variations (`DEFAULT_VARIATION_OPTIONS`), lightbox gallery previews, and Industry/Genre profile scoring (`scoreProductForWorkspaceProfile`).

### Access Control, Entitlements & Packaging (`src/lib/creativeProductAccess.ts`, `productPackager.ts`)
- Product access modes: `'Free'` (or `unlockedByDefault: true`), `'IncludedInPackage'`, `'AdminAssigned'`, `'RequestRequired'`, plus one-time purchase eligibility (`isPurchasable` -> `workspace.purchasedProductIds`) and active subscription category/product entitlements (`subscriptionEntitledCategories`, `subscriptionEntitledProductIds`).
- Dual enforcement:
  1. Client-side eligibility check (`isClientEligibleForProductView`, `isClientEligibleForProductDownload`, `resolveActiveWorkspacePackageIds` verifying active `/services` and non-expired `packageEntitlements`).
  2. Server callable verification (`verifyCreativeResourceAccess`) checking active profile/workspace, audience match, package/subscription/purchase/assignment entitlement, subscription download period quota (`downloadLimitPerPeriod`), and approved non-internal `products/{id}/deliverables/*` paths.
  3. Storage download telemetry (`recordCreativeResourceEvent`) with 10-minute dedup window for views/previews and atomic `downloadsUsedThisPeriod` increments.
- **Export Formats** (for entitled deliverables / instant packs): `PDF` (structured spec guide), `PNG` (rasterized vector/canvas artboard), `SVG` (approved vector master), single-pack `ZIP`, and multi-item Batch Collection `ZIP` (including `00_COLLECTION_MANIFEST.txt` listing `[INCLUDED]` vs `[SKIPPED - ENTITLEMENT REQUIRED]`).
- **Publish Integrity Gate (`validateProductForPublish`)**: Blocks Admin publishing of products missing valid `Artist`/`Brand` audience, category, preview image, or approved deliverables/instant pack configuration.

---

## 5. Managed Creative Production & Asset Layers

Implemented across `ClientWorkspace.tsx`, `WorkspaceStudioHub.tsx`, `AdminProduction.tsx`, `src/lib/productionPromotion.ts`, `functions/src/index.ts`, and `functions/src/scaleProductionFunctions.ts`.

### Production Request Intake & 16-Stage Lifecycle
- Clients submit briefs via `submitProductionRequest` (or convert AI Concierge threads via `submitConciergeBriefToProduction`).
- Server enforces subscription request allowance (`subscriptionRequestAllowance`), credit estimates (`estimateProductionRequestCreditCost`), or prepaid extra request addons inside a Firestore transaction.
- **16 Canonical Production Stages** (`AdminProduction.tsx`, `scaleProductionFunctions.ts`):
  1. `Submitted`
  2. `Brief clarification required`
  3. `Awaiting approval`
  4. `Approved for production`
  5. `Queued`
  6. `Assigned`
  7. `In production`
  8. `Internal review`
  9. `Client review`
  10. `Revision requested`
  11. `Revision in production`
  12. `Approved`
  13. `Ready for delivery`
  14. `Delivered`
  15. `Completed`
  16. `Cancelled`
  *(Legacy stage names such as `New Request`, `Brief Approved`, `In Production`, `Internal QA`, `Client Review`, `Revision Required`, and `Ready for Delivery` remain mapped for backward compatibility.)*
- Server Cloud Functions (`adminUpdateProjectWorkflowStage`, `adminUpdateProjectAssignment`, `adminRecordProjectQC`, `clientSubmitProjectRevision`, `adminUpdateCapacitySettings`) enforce active capacity limits (`settings/capacity`), structured QC checklists (`clientProjects/{id}/qcReviews`), revision policy limits, and audit logging.
- Event triggers (`onCreate`/`onUpdate` across projects, tasks, assignments, deliverables, revisions) and daily `productionDeadlineReminders` cron keep `userNotifications/{uid}/items` updated.

### Three Strictly Isolated Asset Layers
1. **Admin Working / Internal Assets (Admin-only)**: Stored under `/workspaces/{wsId}/internalAssets`, `/clientProjects/{id}/internalNotes`, `/creativeProducts/{id}/internalSpecs`, and Storage `/workspaces/{wsId}/internal/**`, `/products/{id}/internal/**`. Completely unreadable by clients in `firestore.rules` and `storage.rules`.
2. **Client Workspace Brand / Studio Assets**: Stored under `/workspaces/{wsId}/brandAssets` (`isInternal == false`) and Storage `/workspaces/{wsId}/{topFolder}/**` (excluding `/internal/**`). Client-uploaded references and working brand files.
3. **Published Client Deliverables**: Stored under `/clientProjects/{id}/deliverables/{deliverableId}` (`isClientPublished == true`) and `/clients/{uid}/deliverables/{deliverableId}/...` or `/production/{projectId}/deliverables/...`. Promoted from internal/working assets only by verified Admins via `productionPromotion.ts`, then client-reviewable (`approveProductionDeliverable`, `rejectProductionDeliverable`, `requestProductionRevision`).

---

## 6. Documents Ecosystem & KeedoHub Member ID

### Curated Document Catalog (`src/data/curatedDocumentCatalog.ts`, `ClientStudio.tsx`, `src/utils/pdfGenerator.ts`)
- **32 Curated Document Suites** tailored for managed client submission and Admin-governed templates:
  - **16 Artist Document Suites** (`CURATED_ARTIST_DOCUMENTS`): EPK, Multi-Version Artist Biography, Artist Profile & Brand Deck, Discography Sheet, Tracklist & Credits Sheet (ISRC/UPC), Release Press Release, Split Sheet Agreement, Producer Fee & Royalty Memo, Master Recording Authorization, Music Video Release Form, Feature/Vocalist Consent, Single/Album Rollout Brief, Music Promotion Scope, Tour/Performance Rider & Tech Sheet, Sync Licensing Spec, Booking/Management One-Sheet.
  - **16 Brand Document Suites** (`CURATED_BRAND_DOCUMENTS`): Brand Guidelines Manual, Company Profile, Capability Deck, Official Proposal/Quotation Brief, Letterhead & Memo Suite, Business Card Suite, Staff ID Credential Suite, Email Signature Suite, Product Brochure/Lookbook, Church & Ministry Programme Pack, Hospitality/Menu Spec Sheet, Real Estate Property Dossier, Corporate NDA/Confidentiality Brief, Service Scope/SOW Brief, Investor Summary Deck, Campaign Media Brief.
- Operational/legal template governance in Admin HQ uses `CorporateDocuments.tsx` (`DocumentTemplateManager.tsx`, `BusinessCardDesigner.tsx`, `StaffIdCardDesigner.tsx`, `EmailSignatureDesigner.tsx`) backed by `/documentTemplates` in Firestore, with `STANDARD_LEGAL_DISCLAIMER` appended where `requiresLegalReview` applies.
- **Security Boundary**: Clients cannot self-approve documents (`status: 'Approved'`) or mount DIY client editors/Brand Guidelines/Business Card/EPK generators (`ArtistDocumentLibrary`, `BrandDocumentLibrary`, `DocumentsView`). Admin HQ controls official template governance, approvals, and PDF issuance (`generateStructuredPdf...` in `pdfGenerator.ts`, prefixed `KH-DOC-`).

### Digital KeedoHub Member ID (`functions/src/memberIdEngine.ts`, `src/lib/memberIdService.ts`, `src/components/client/MemberIdCard.tsx`)
- Format: **`KH-ART-XXXXXX`** (Artist) or **`KH-BRD-XXXXXX`** (Brand) using unambiguous alphanumeric characters (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`).
- `ensureClientMemberId` callable deterministically derives a candidate ID from `uid` + department inside a Firestore transaction, checking `/memberCredentials/{memberId}` to guarantee collision-free uniqueness and persisting `memberId`, `memberSince`, and `membershipTier` on both `/clientProfiles/{uid}` and `/memberCredentials/{memberId}`.
- **Zero-PII Public Verification (`verifyPublicMemberId`)**: Anyone opening `?verifyMember=KH-...` queries `verifyPublicMemberId`, which returns only `{ valid, registered, memberId, department, membershipTier, status ('Verified Active' | 'Verified Suspended' | 'Unregistered Member ID' | 'Invalid Member ID'), memberSinceYear, verifiedAt }` — never leaking client emails, UIDs, workspace IDs, phone numbers, or billing data.
- Supports export to standalone `SVG` and CR80 PVC-sized `PDF` (`54 × 85.6 mm` front & back with verification URL/QR metadata).

---

## 7. Finance, Subscriptions & Payments

Implemented across `AdminFinanceConsole.tsx`, `AdminInvoicesManagement.tsx`, `AdminProposalsManagement.tsx`, `AdminSubscriptionsPanel.tsx`, `ClientBillingCenter.tsx`, `CheckoutModal.tsx`, `src/lib/financeDocuments.ts`, `src/lib/subscriptions.ts`, `functions/src/financeValidation.ts`, `functions/src/subscriptionEngine.ts`, and `functions/src/subscriptionFunctions.ts`.

### Commercial Finance Authority Matrix
- **Firestore Collections**: `/invoices`, `/proposals`, `/subscriptionPlans`, `/subscriptions`, `/subscriptionEvents`, `/paymentTransactions`, `/oneTimePurchases`, `/paymentWebhookEvents`.
- **Server-Only Write Enforcement**: Clients have **zero** direct Firestore write permission to commercial billing collections or workspace subscription/entitlement fields.
  - Admin commercial operations run through `adminSaveInvoice`, `adminRecordManualPayment`, `adminSaveProposal` (with server-computed totals, currency validation, immutable audit logs, and client notifications).
  - Client proposal actions (`Approved`, `Declined`, `Revision Requested`) execute exclusively through `clientRespondProposal`.
  - Clients cannot create/mutate commercial billing document types (`invoice`, `receipt`, `quotation`, `partnership_proposal`, `sponsorship_proposal`, etc.) in `/workspaces/{ws}/documents` (`firestore.rules:538-553`).
- **Legacy Import Helper**: `src/lib/legacyFinanceMigration.ts` (`readLegacyFinanceSnapshot`, `migrateLegacyFinanceToFirestore`) remains available in `AdminInvoicesManagement` to safely inspect and migrate legacy localStorage invoices/proposals via Cloud Functions without destructive overwrites.

### Payment Gateways, Subscriptions & Entitlements
- **Supported Gateways**: **Paystack** (`x-paystack-signature` HMAC SHA-512) and **Flutterwave** (`verif-hash` signature), with server-side secrets (`PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_SECRET_HASH`) declared via Firebase Secret Manager (`defineSecret` + `runWith({ secrets })` in `subscriptionFunctions.ts`) and public config served safely via `getPaymentSystemConfig`.
- **Supported Checkout Intents**: Recurring subscription plan (`subscription`), invoice balance payment (`invoice`), one-time Creative Product or Service Package unlock (`product` / `service_package`), and extra production request credit pack (`extra_production_request`).
- **Server-Authoritative Fulfillment**:
  - `initializeCheckoutPayment` verifies eligibility and calculates exact server-side amounts/currency (`NGN`, `USD`, `GBP`, `EUR`, `CAD`).
  - `verifyPaymentTransaction`, `paystackWebhook`, and `flutterwaveWebhook` re-verify transactions against provider APIs, enforce `/paymentWebhookEvents/{id}` transaction idempotency, mark invoices `Paid`/`Partially Paid` with receipt numbers, record `/paymentTransactions` & `/oneTimePurchases`, extend `/subscriptions`, and synchronize workspace fields (`activeSubscriptionId`, `activeSubscriptionStatus`, `activeSubscriptionPlanId`, `subscriptionExpiresAt`, `subscriptionRequestAllowance`, `subscriptionRequestsUsed`, `subscriptionCreditsTotal`, `subscriptionCreditsUsed`, `subscriptionEntitledCategories`, `subscriptionEntitledProductIds`, `purchasedProductIds`, `activePackageIds`).
  - Scheduled `processSubscriptionLifecycles` job handles renewals/grace-period/expiry transitions automatically.

---

## 8. Admin HQ Architecture (8 Canonical Pillars)

Implemented in `src/components/admin/AdminHQ.tsx` + `src/lib/adminHQNavigation.ts` (hash format `#/admin/<section>/<subTab>`, supporting legacy hash aliases):

1. **`hq-overview` — HQ Overview** (`AdminHQOverview.tsx`): Platform KPIs across Artist Dept, Brand Dept, Shared Ops, Finance, and recent `adminAuditLogs`.
2. **`artist-department` — Artist Department** (`AdminDepartmentConsole.tsx` with `department="Artist"`):
   - Subtabs: `accounts-workspaces`, `requests-projects`, `releases`, `deliverables-reviews`, `templates-documents` (`AdminDesignLibrary` + Artist-scoped `CorporateDocuments`).
3. **`brand-department` — Brand Department** (`AdminDepartmentConsole.tsx` with `department="Brand"`):
   - Subtabs: `accounts-workspaces`, `requests-projects`, `deliverables-reviews`, `templates-collateral` (`AdminDesignLibrary` + Brand-scoped `CorporateDocuments`, `BusinessCardDesigner`, `StaffIdCardDesigner`, `EmailSignatureDesigner`).
4. **`shared-operations` — Shared Operations** (`AdminSharedOperations.tsx`):
   - Subtabs: `requests-enquiries` (Public enquiries + triage), `master-studio` (`AdminProduction` cross-department pipeline/SLA + Shared document templates archive), `qa-reviews`, `services-packages` (`ServicesPackagesManagement.tsx`).
5. **`creative-products` — Creative Products** (`AdminCreativeProducts.tsx`):
   - Subtabs/segments: `all`, `artist`, `brand`, `shared` (catalog management, Canvas-to-product studio draft bridge, pack item builder, upload/deliverable approval, starter catalog seeding/audit, monthly drops management, and download analytics).
6. **`finance` — Finance** (`AdminFinanceConsole.tsx`):
   - Subtabs: `overview`, `subscriptions`, `plans`, `payments` (`AdminSubscriptionsPanel.tsx`), `invoices` (`AdminInvoicesManagement.tsx`), `proposals` (`AdminProposalsManagement.tsx`).
7. **`brand-room` — KeedoHub Brand Room** (`src/components/admin/brand-room/BrandRoom.tsx`):
   - Strictly internal marketing studio for KeedoHub itself (Brand Identity Vault, Collection 001 flagship campaign designs, Marketing Studio, Content Strategy/Pillars/Series, Marketing Asset Library, Calendar/Publishing, Analytics, and Portfolio Showcases).
8. **`platform-settings` — Platform Settings** (`AdminPlatformSettingsConsole.tsx`):
   - Subtabs: `administrators` (`AdminManagement.tsx`), `security-access` (`SecurityAccessManagement.tsx`), `audit-history` (`AuditHistoryManagement.tsx`), `platform-settings` (`PlatformSettingsManagement.tsx` including Industry Taxonomy manager), `concierge` (`AdminConciergeConsole.tsx`), `website-cms` (`AdminWebsiteCmsConsole.tsx`), `launch-validation` (`AdminLaunchConsole.tsx`).

---

## 9. Strictly Admin-Only Studio Boundaries

### Admin-Only Canvas Editor (`DesignCanvasEditor.tsx`)
- `DesignCanvasEditor` is **exclusively** an internal Admin production and template-authoring tool mounted inside `AdminProduction`, `AdminDesignLibrary`, `AdminCreativeProducts`, and `BrandRoom`.
- Enforces fail-closed auth inside the component (`canAccessAdminCenter` + live server read of `/admins/{uid}`) and exports only to Admin-authorized paths.
- Zero client components (`ClientWorkspace`, `ClientStudio`, `ClientCreativeHub`, `WorkspaceStudioHub`, `DocumentsView`) mount `DesignCanvasEditor` or DIY design canvas editors; automated tests enforce this invariant.

### Brand Room Isolation (`brandRoomService.ts`, `firestore.rules`, `storage.rules`)
- All Brand Room collections (`/brandRoomIdentity`, `/brandRoomPillars`, `/brandRoomSeries`, `/brandRoomAssets`) and Storage `/brand-room/**` require `isPlatformAdmin()`.
- Brand Room assets never mix into client `creativeProducts`.
- **Showcase Opt-In Privacy Gate** (`isProjectShowcaseEligible` in `src/lib/adminHQNavigation.ts` + `PortfolioShowcasesPanel.tsx`): Client projects never appear as Brand Room showcase sources unless `project.allowPublicShowcase === true` (or explicit opt-in showcase approval exists) **and** the project is completed/delivered (`status === 'Completed' || stage === 'Delivered' || progress >= 80`).

---

## 10. Firebase Infrastructure, AI Concierge & Security Rules

### Project & Named Database
- **Production Project**: `alpine-scion-kds98` (`firebase-applet-config.json`, `.firebaserc` alias `production`, and explicit `--project alpine-scion-kds98` in `package.json` `deploy:*:prod` and `functions/package.json` `deploy` scripts)
- **Local Emulator Project**: `demo-keedohub` (`.firebaserc` `default` / `emulator` alias, `emulators:*` scripts, and `functions/package.json` `serve` script — prevents accidental production writes during local QA)
- **Named Firestore Database**: `ai-studio-lyricalentbrandl-85ee0d5d-6fc2-41f3-a410-3e059e509c38` (pinned in `src/lib/firebase.ts`, `functions/src/index.ts`, `firebase.json`, `firestore.rules`, and `storage.rules`). Never change this database ID without full DB migration and simultaneous rules/functions redeployment.
- **Rules & Indexes**:
  - `firestore.rules` (1,526 lines) — default deny fallback, active admin checks, dual-read legacy workspace/account helpers, unlimited package/subscription entitlement matching (`activePackageIds` + `contractedPackageIds`), commercial billing write locks, unpublished deliverable/internal note/internal spec isolation.
  - `storage.rules` (398 lines) — MIME & byte-size validation, `/workspaces/{wsId}/internal/**` and `/products/{id}/internal/**` Admin-only lock, `/brand-room/**` Admin-only lock, client-gated deliverable downloads.
  - `firestore.indexes.json` — 11 composite indexes supporting `creativeProducts`, `clientProjects`, and `invoices` queries.

### Cloud Functions Inventory (`functions/src/index.ts` — 61 Exports)
- **Core / Admin / Profile / Enquiry**: `adminUpdateClientProfile`, `submitPublicEnquiry`, `reviewPublicEnquiry`, `convertServiceEnquiryToProject`, `adminCreateClientWorkspace`, `adminUpdateWorkspace`, `adminListPlatformRoles`, `adminSaveServicePackage`, `adminSetServicePackageActive`, `adminDeleteServicePackage`, `adminUpdatePlatformRole`, `adminUpdatePlatformSettings`.
- **Production & Notifications**: `submitProductionRequest`, `reviewProductionRequest`, `replyToProductionRequest`, `requestProductionRevision`, `approveProductionDeliverable`, `rejectProductionDeliverable`, `adminUpdateProjectWorkflowStage`, `adminUpdateProjectAssignment`, `adminRecordProjectQC`, `clientSubmitProjectRevision`, `adminUpdateCapacitySettings`, triggers (`productionProjectCreated`, `productionProjectUpdated`, `productionTaskCreated`, `productionTaskUpdated`, `productionTaskAssignmentChanged`, `productionDeliverableCreated`, `productionDeliverableUpdated`, `productionRevisionCreated`, `productionRevisionUpdated`), scheduled `productionDeadlineReminders`.
- **Commercial Finance & Member ID**: `adminSaveInvoice`, `adminRecordManualPayment`, `adminSaveProposal`, `clientRespondProposal`, `ensureClientMemberId`, `verifyPublicMemberId`.
- **Creative Ecosystem**: `adminSyncWorkspaceEntitlements`, `verifyCreativeResourceAccess`, `recordCreativeResourceEvent`.
- **Subscriptions & Payments**: `getPaymentSystemConfig`, `adminSaveSubscriptionPlan`, `adminSetSubscriptionPlanStatus`, `adminUpdatePaymentSettings`, `initializeCheckoutPayment`, `verifyPaymentTransaction`, `cancelWorkspaceSubscription`, `changeWorkspaceSubscriptionPlan`, `adminManageSubscription`, `adminProcessRefund`, `paystackWebhook`, `flutterwaveWebhook`, `processSubscriptionLifecycles`.
- **AI Creative Concierge (`conciergeFunctions.ts`, `conciergeEngine.ts`)**: `getConciergeConfigAndThreads`, `runCreativeConcierge`, `updateConciergeThreadArtifacts`, `submitConciergeBriefToProduction`, `adminUpdateConciergeSettings`, `adminGetConciergeTelemetry`. Uses server-side `@google/genai` (`GEMINI_API_KEY` via Firebase Secret Manager `defineSecret` + `runWith({ secrets })`, never exposed to client bundles), enforcing workspace rate limits (`/conciergeRateLimits`) and usage logging (`/conciergeUsageLogs`).

---

## 11. Verification, Testing & Release Governance

- **Client Typecheck / Lint**: `npm run lint` (`tsc --noEmit`)
- **Client Production Build**: `npm run build` (`vite build`)
- **Cloud Functions TypeScript Build**: `npm --prefix functions run build` (`tsc`)
- **Unit & Architecture Suites (`tests/*.unit.test.ts`, 25 suites)**: Executable locally via `npx tsx tests/<suite>.unit.test.ts` covering account normalization, admin auth, Brand Room isolation, Client OS routing, AI Concierge engine, creative ecosystem quality/catalog/packager/security, 16-stage production scaling, finance/documents, Member IDs, Paystack/Flutterwave subscriptions, CMS/Journal, and launch validation.
- **Firebase Emulator Integration Suites** (`npm run test:firebase`, requires Java JRE 11+ & Firebase Emulators via `npm run emulators:start`): `test:firestore-rules`, `test:firestore-phase3c`, `test:storage-rules`, `test:functions`, plus `npm run test:security` (`test-pilot-security.ts`). See `QA_SETUP.md` and `ADMIN_SETUP.md`.
- **Release Rule**: Never run autonomous `firebase deploy` commands or mutate live production records in `alpine-scion-kds98` without explicit owner authorization. When authorized, use explicit `--project alpine-scion-kds98` targets (`npm run deploy:firestore:prod`, `npm run deploy:storage:prod`, `npm run deploy:functions:prod`).
