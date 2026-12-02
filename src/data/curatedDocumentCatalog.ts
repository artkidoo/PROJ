export interface CuratedDocumentIntakeField {
  key: string;
  label: string;
  placeholder?: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  required?: boolean;
}

export interface CuratedDocumentSuite {
  id: string;
  docType: string;
  audience: 'Artist' | 'Brand';
  category: string;
  title: string;
  subtitle: string;
  purpose: string;
  pageCountLabel: string;
  formats: string[];
  includedSections: string[];
  serviceCategory: string;
  turnaroundHint: string;
  linkedProductId?: string;
  spreadArchetype: 'epk' | 'credits' | 'split' | 'rider' | 'profile' | 'guidelines' | 'proposal' | 'stationery' | 'deck';
  version: string;
  requiresLegalReview?: boolean;
  legalDisclaimer?: string;
  intakeFields: CuratedDocumentIntakeField[];
}

export const STANDARD_LEGAL_DISCLAIMER =
  'NOTICE & DISCLAIMER: This document is an operational brief and formatted memorandum prepared inside KeedoHub Studio for workspace collaboration and administrative record-keeping. It does not constitute formal legal advice. Parties should obtain qualified legal or entertainment counsel review prior to binding commercial execution.';

export const CURATED_ARTIST_DOCUMENTS: CuratedDocumentSuite[] = [
  // 1. Artist Identity & Career Documents
  {
    id: 'doc-suite-artist-epk',
    docType: 'epk',
    audience: 'Artist',
    category: 'Identity & Press',
    title: 'Official Artist Electronic Press Kit (EPK)',
    subtitle: 'Editorial multi-page artist dossier for booking agents, festivals, DSP editors & press.',
    purpose: 'Presents artist story, verified streaming milestones, press photography, key track links, and management booking contacts in one cohesive PDF.',
    pageCountLabel: '6–8 Pages · Editorial A4 PDF',
    formats: ['PDF', 'PNG Press Stills', 'ZIP'],
    includedSections: [
      'Artist Editorial Cover & Pull-Quote',
      'Full Biography & Career Narrative',
      'Discography, Key Releases & Streaming Metrics',
      'High-Res Press Stills & Stage Captures',
      'Press Highlights & Booking / Management Desk',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '3–5 business days',
    linkedProductId: 'prod-artist-epk-press-kit',
    spreadArchetype: 'epk',
    version: 'v1.0',
    intakeFields: [
      { key: 'eraFocus', label: 'Current Release / Tour Era', placeholder: 'e.g. "Midnight Echoes" Deluxe Rollout', type: 'text', required: true },
      { key: 'milestones', label: 'Key Press, Playlist & Milestone Highlights', placeholder: 'List radio plays, editorial playlists, festival slots, or stream counts…', type: 'textarea', required: true },
      { key: 'bookingContact', label: 'Booking / Management Contact Line', placeholder: 'Name, agency email, city/region…', type: 'text' },
      { key: 'photoNotes', label: 'Visual Mood & Selected Press Asset Note', placeholder: 'Specify which workspace press photo or cover artwork should lead the cover…', type: 'textarea' },
    ],
  },
  {
    id: 'doc-suite-artist-biography',
    docType: 'artist_biography',
    audience: 'Artist',
    category: 'Identity & Press',
    title: 'Multi-Version Artist Biography (Short / Medium / Long)',
    subtitle: 'Calibrated short DSP blurb, medium festival bio & long-form editorial feature story.',
    purpose: 'Gives publicists, Spotify/Apple profiles, festival programs, and magazine editors ready-to-paste copy across three lengths.',
    pageCountLabel: '2–3 Pages · Editorial PDF',
    formats: ['PDF'],
    includedSections: [
      '50-Word DSP & Streaming Profile Blurb',
      '150-Word Festival & Press Wire Biography',
      '400-Word Full Origin, Sound & Artistic Vision Essay',
      'Verified Discography Highlights & Quotes',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '2–3 business days',
    linkedProductId: 'prod-artist-bio-press-release',
    spreadArchetype: 'profile',
    version: 'v1.0',
    intakeFields: [
      { key: 'originAndSound', label: 'Hometown, Genre Influences & Sonic Signature', placeholder: 'Describe your roots, sonic palette, and creative DNA…', type: 'textarea', required: true },
      { key: 'careerMilestones', label: 'Key Collaborations, Stages & Career Moments', placeholder: 'Notable producers, venues, awards, or breakout tracks…', type: 'textarea', required: true },
      { key: 'upcomingFocus', label: 'Current / Upcoming Project Hook', placeholder: 'What should listeners look out for next?', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-profile',
    docType: 'artist_profile',
    audience: 'Artist',
    category: 'Identity & Press',
    title: 'Artist Profile, Introduction & Brand Deck',
    subtitle: 'Executive artist identity presentation for label A&R, brand sponsorships & partners.',
    purpose: 'Communicates visual identity, audience demographics, aesthetic positioning, and partnership readiness cleanly.',
    pageCountLabel: '6–10 Pages · Presentation PDF',
    formats: ['PDF', '16:9 Slide Masters'],
    includedSections: [
      'Artist Introduction & Aesthetic Manifesto',
      'Visual Identity, Color Palette & Typography Rules',
      'Audience Footprint & Cultural Positioning',
      'Brand Partnership & Sync Collaboration Fit',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '3–5 business days',
    spreadArchetype: 'deck',
    version: 'v1.0',
    intakeFields: [
      { key: 'positioning', label: 'Core Artistic Positioning & Brand Values', placeholder: 'How do you position your artistry to labels, brands, and media?', type: 'textarea', required: true },
      { key: 'audienceSummary', label: 'Primary Markets, Demographics & Live Footprint', placeholder: 'Top cities, listener age bracket, social reach…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-artist-discography',
    docType: 'discography',
    audience: 'Artist',
    category: 'Identity & Press',
    title: 'Official Discography & Catalogue Dossier',
    subtitle: 'Chronological catalogue sheet indexing albums, EPs, singles, label imprints & ISRCs.',
    purpose: 'Provides sync supervisors, booking agents, and media desks an accurate master catalog index.',
    pageCountLabel: '2–4 Pages · Editorial PDF',
    formats: ['PDF'],
    includedSections: [
      'Catalogue Summary & Key Streaming Totals',
      'Chronological Albums & EPs Breakdown',
      'Lead Singles, Features & Producer Credits',
      'Publisher & Master Rights Contact Ledger',
    ],
    serviceCategory: 'Music Cover Artwork',
    turnaroundHint: '2–3 business days',
    spreadArchetype: 'credits',
    version: 'v1.0',
    intakeFields: [
      { key: 'catalogueEntries', label: 'Releases List (Title, Year, Format, Key Credits)', placeholder: '2026 — Midnight Echoes (EP) · Prod. Studio K\n2025 — Neon Signal (Single)…', type: 'textarea', required: true },
      { key: 'rightsHolder', label: 'Label Imprint / Rights & Sync Contact', placeholder: 'Label name, licensing email…', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-press-release',
    docType: 'press_release',
    audience: 'Artist',
    category: 'Identity & Press',
    title: 'Editorial Press Release & Media Kit',
    subtitle: 'Journalist-ready release announcement layout styled with release art & pull-quotes.',
    purpose: 'Equipped for music blogs, radio editors, playlist curators, and editorial publications covering a new single or album.',
    pageCountLabel: '2 Pages · Media PDF',
    formats: ['PDF', 'PNG Quote Card'],
    includedSections: [
      'Embargo / Immediate Release Editorial Masthead',
      'Headline Hook, Single/Album Story & Artist Quotes',
      'High-Res Download Links, Streaming URL & Credits',
      'PR & Interview Request Contact Block',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '2–3 business days',
    linkedProductId: 'prod-artist-bio-press-release',
    spreadArchetype: 'epk',
    version: 'v1.0',
    intakeFields: [
      { key: 'headlineHook', label: 'Release Angle / Story Headline', placeholder: 'What makes this release compelling right now?', type: 'text', required: true },
      { key: 'artistQuote', label: 'Direct Artist Quote on the Track/Project', placeholder: 'Paste quote in the artist’s own voice…', type: 'textarea', required: true },
      { key: 'embargoDate', label: 'Embargo or Immediate Release Date', placeholder: 'e.g. For Immediate Release — Dec 12', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-booking-profile',
    docType: 'booking_performance_profile',
    audience: 'Artist',
    category: 'Live & Touring',
    title: 'Booking, Event & Live Performance Profile',
    subtitle: 'Show-ready promoter sheet covering live set formats, fee tier notes & routing windows.',
    purpose: 'Presents live show readiness, band/DJ configurations, set durations, and event production needs to festival buyers.',
    pageCountLabel: '3–4 Pages · Touring PDF',
    formats: ['PDF'],
    includedSections: [
      'Live Act Overview & Performance Formats',
      'Recent Venues, Festivals & Crowd Highlights',
      'Set Lengths, Routing Availability & Event Logistics',
      'Promoter & Booking Desk Direct Contact',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '2–4 business days',
    linkedProductId: 'prod-artist-posters-tour-graphics',
    spreadArchetype: 'rider',
    version: 'v1.0',
    intakeFields: [
      { key: 'showFormats', label: 'Available Live Show Formats & Set Times', placeholder: 'e.g. 45-min Festival Set (DJ + Live Vocals), 75-min Full Band Headline…', type: 'textarea', required: true },
      { key: 'routingWindow', label: 'Available Touring Windows & Territories', placeholder: 'Regions, Q1/Q2 availability, visa/travel base city…', type: 'text', required: true },
    ],
  },
  {
    id: 'doc-suite-artist-stage-rider',
    docType: 'stage_plot_rider',
    audience: 'Artist',
    category: 'Live & Touring',
    title: 'Stage Plot, Input List & Technical Rider',
    subtitle: 'Touring-grade hospitality, audio input patch list & vector stage diagram package.',
    purpose: 'Gives festival sound engineers, venue production managers, and promoters clear FOH/monitor specs before arrival.',
    pageCountLabel: '3 Pages · Touring PDF',
    formats: ['PDF', 'PNG Stage Diagram'],
    includedSections: [
      'Visual Stage Layout & Monitor Wedge / IEM Placement',
      'Channel-by-Channel Audio Input Patch Table',
      'Backline, DJ/Playback Rig & Lighting Cues',
      'Hospitality, Green Room & Load-In Requirements',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '3–4 business days',
    linkedProductId: 'prod-artist-posters-tour-graphics',
    spreadArchetype: 'rider',
    version: 'v1.0',
    intakeFields: [
      { key: 'ensembleSetup', label: 'Live Setup Type', type: 'select', options: ['Solo + DJ / Playback', 'Live Band (3–5 Piece)', 'Full Ensemble + Backing Vocalists', 'Acoustic Set'], required: true },
      { key: 'gearList', label: 'Microphones, IEMs, Playback & Backline Needs', placeholder: 'e.g. Pioneer CDJ-3000s, wireless handheld Shure Axient, 4x floor wedges…', type: 'textarea', required: true },
      { key: 'tourManager', label: 'Tour / Production Manager Contact', placeholder: 'Name, email, phone for soundcheck coordination', type: 'text' },
    ],
  },

  // 2. Music Production & Release Documents
  {
    id: 'doc-suite-artist-release-rollout',
    docType: 'release_checklist',
    audience: 'Artist',
    category: 'Release Strategy',
    title: 'Release Rollout, Checklist & Promotional Plan',
    subtitle: 'Structured pre-save, release week & post-launch creative milestone briefing packet.',
    purpose: 'Aligns management, label partners, PR agencies, and content crews around a unified release schedule and promo cadence.',
    pageCountLabel: '4 Pages · Strategy PDF',
    formats: ['PDF', 'PNG Summary Cards'],
    includedSections: [
      'Release Identity & DSP Delivery Windows',
      'Pre-Save / Teaser Phase Schedule & Asset Checklist',
      'Launch Day Press, Radio & Playlist Activation Plan',
      'Post-Release Acoustic, Remix & Visual Extensions',
    ],
    serviceCategory: 'Streaming Pack',
    turnaroundHint: '2–4 business days',
    linkedProductId: 'prod-shared-campaign-launch-checklist',
    spreadArchetype: 'deck',
    version: 'v1.0',
    intakeFields: [
      { key: 'releaseFormat', label: 'Release Format', type: 'select', options: ['Single', 'EP', 'Album', 'Deluxe Edition'], required: true },
      { key: 'targetDate', label: 'Target Release Date', placeholder: 'YYYY-MM-DD', type: 'text', required: true },
      { key: 'distributor', label: 'Distributor & DSP Pitch Window', placeholder: 'e.g. TuneCore / DistroKid / Believe / Virgin', type: 'text' },
      { key: 'campaignGoals', label: 'Campaign Objectives & Focus Markets', placeholder: 'Describe key territories, radio goals, and content cadence…', type: 'textarea' },
    ],
  },
  {
    id: 'doc-suite-artist-song-info',
    docType: 'song_info_sheet',
    audience: 'Artist',
    category: 'Release Documentation',
    title: 'Song & Music Release Information Sheet',
    subtitle: 'Comprehensive single-sheet brief capturing audio specs, BPM/key, pitch copy & distribution tags.',
    purpose: 'Centralizes all editorial, DSP editorial pitch, mood tags, and release identifiers for one song or EP.',
    pageCountLabel: '2 Pages · Release PDF',
    formats: ['PDF'],
    includedSections: [
      'Track Metadata (Title, BPM, Key, Duration, Explicit Flag)',
      'Editorial Pitch Synopsis & Story Behind the Song',
      'Sonic Mood, Sub-Genre & Comparable Artist Tags',
      'ISRC, UPC, Label Imprint & Delivery Dates',
    ],
    serviceCategory: 'Music Cover Artwork',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'credits',
    version: 'v1.0',
    intakeFields: [
      { key: 'songMeta', label: 'Track Title, BPM, Musical Key & Duration', placeholder: 'e.g. Midnight Echoes · 118 BPM · F# Minor · 3:14', type: 'text', required: true },
      { key: 'pitchNarrative', label: 'DSP Editorial Pitch Story & Mood Tags', placeholder: 'Describe sonic textures, instrumentation, mood, and target playlists…', type: 'textarea', required: true },
      { key: 'codes', label: 'ISRC / UPC & Distributor Reference', placeholder: 'US-XXX-26-00001 / UPC…', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-tracklist-credits',
    docType: 'tracklist_credits',
    audience: 'Artist',
    category: 'Release Documentation',
    title: 'Official Tracklist & Liner Credits Dossier',
    subtitle: 'Typography-calibrated liner notes, ISRC/UPC registry & full production credits sheet.',
    purpose: 'Ensures accurate metadata indexing across vinyl sleeves, DSP editorial pitches, press handouts, and PRO registrations.',
    pageCountLabel: '2–4 Pages · Print & Digital PDF',
    formats: ['PDF', 'PNG Square Slide'],
    includedSections: [
      'Master Release & Artwork Header',
      'Numbered Tracklist with Durations & ISRC Codes',
      'Producers, Songwriters, Mixing & Mastering Credits',
      'Label, P/C Copyright & Publishing Notice',
    ],
    serviceCategory: 'Music Cover Artwork',
    turnaroundHint: '2–3 business days',
    linkedProductId: 'prod-out-now-tracklist-pack',
    spreadArchetype: 'credits',
    version: 'v1.0',
    intakeFields: [
      { key: 'tracklistRaw', label: 'Tracklist & Durations', placeholder: '01. Track Title (feat. Artist) — 3:14\n02. Track Title — 2:58…', type: 'textarea', required: true },
      { key: 'productionTeam', label: 'Producers, Engineers & Featured Credits', placeholder: 'Produced by…, Mixed by…, Mastered by…', type: 'textarea', required: true },
      { key: 'codes', label: 'UPC / ISRC / Label Imprint Line', placeholder: '℗ & © Year Label Name', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-music-production-brief',
    docType: 'music_production_brief',
    audience: 'Artist',
    category: 'Music Production',
    title: 'Music Production & Recording Service Brief',
    subtitle: 'Studio direction packet aligning producers, vocal engineers, mixing & mastering sessions.',
    purpose: 'Defines sonic references, tempo/arrangement structure, vocal chain preferences, stem format, and delivery milestones.',
    pageCountLabel: '2–3 Pages · Studio PDF',
    formats: ['PDF'],
    includedSections: [
      'Project Scope & Production Format',
      'Sonic Reference Tracks & Instrumentation Direction',
      'Stem / DAW Specs (Sample Rate, Bit Depth, Headroom)',
      'Session Schedule & Deliverable Milestones',
    ],
    serviceCategory: 'Music Production',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'credits',
    version: 'v1.0',
    intakeFields: [
      { key: 'serviceScope', label: 'Production Service Scope', type: 'select', options: ['Full Beat + Arrangement', 'Vocal Recording & Comping', 'Mixing & Mastering', 'Executive Album Production'], required: true },
      { key: 'references', label: 'Sonic References & Arrangement Notes', placeholder: 'List 2–3 reference songs, desired tempo/vibe, and vocal/mix goals…', type: 'textarea', required: true },
      { key: 'techSpecs', label: 'Required Stem / Master Specs', placeholder: 'e.g. 24-bit / 48kHz WAV, Instrumental + TV Track + Acapella', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-distribution-info',
    docType: 'distribution_info_sheet',
    audience: 'Artist',
    category: 'Release Documentation',
    title: 'Distribution & Metadata Delivery Information Sheet',
    subtitle: 'Pre-flight DSP ingestion checklist covering artwork specs, territory clearance & P/C lines.',
    purpose: 'Prevents distributor rejections across Spotify, Apple Music, Tidal, Audiomack, Boomplay, and YouTube Content ID.',
    pageCountLabel: '2 Pages · Ops PDF',
    formats: ['PDF'],
    includedSections: [
      'Cover Art Technical Verification (3000x3000px sRGB)',
      'Primary Artist, Featured Artist & Remixer Formatting',
      'Explicit Advisory, Language & Territory Rights Check',
      'Pitch Window (Min 14–21 Days Prior to Street Date)',
    ],
    serviceCategory: 'Streaming Pack',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'credits',
    version: 'v1.0',
    intakeFields: [
      { key: 'distributorPartner', label: 'Distributor / Aggregator Partner', placeholder: 'e.g. DistroKid, TuneCore, Believe, Empire', type: 'text', required: true },
      { key: 'territories', label: 'Territories & Delivery Notes', placeholder: 'Worldwide or territory exclusions, Apple Digital Master / Dolby status…', type: 'textarea', required: true },
    ],
  },

  // 3. Rights, Agreements & Commercial Briefs (With Mandatory Legal Review Disclaimers)
  {
    id: 'doc-suite-artist-split-sheet',
    docType: 'split_sheet',
    audience: 'Artist',
    category: 'Rights & Publishing',
    title: 'Songwriter & Producer Split Sheet Memorandum',
    subtitle: 'Studio-typeset copyright ownership split memorandum prepared for contributor sign-off.',
    purpose: 'Documents agreed composition and master percentages cleanly for PRO registration (ASCAP/BMI/PRS/MCSN) and distributor clearance.',
    pageCountLabel: '2 Pages · Print-Ready PDF',
    formats: ['PDF'],
    includedSections: [
      'Track Metadata, Recording Date & ISRC Header',
      'Master & Publishing Ownership Percentage Matrix',
      'PRO Affiliation, IPI Numbers & Publisher Details',
      'Contributor Acknowledgement & Legal Review Notice',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'split',
    version: 'v1.0',
    requiresLegalReview: true,
    legalDisclaimer: STANDARD_LEGAL_DISCLAIMER,
    intakeFields: [
      { key: 'compositionTitle', label: 'Song Title & Studio Session Date', placeholder: 'Track name & recording studio/date', type: 'text', required: true },
      { key: 'contributors', label: 'Contributors, Roles, PRO & Split Percentages (must total 100%)', placeholder: 'Name — Role (Writer/Producer) — % Ownership — PRO / IPI…', type: 'textarea', required: true },
      { key: 'isrc', label: 'ISRC / Publisher Admin Note (optional)', placeholder: 'Existing ISRC or publishing administrator…', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-collab-agreement',
    docType: 'collaboration_agreement_memo',
    audience: 'Artist',
    category: 'Rights & Publishing',
    title: 'Artist Collaboration & Producer Deal Memo',
    subtitle: 'Structured deal points memo summarizing feature billing, master points & clearance terms.',
    purpose: 'Captures commercial intent between collaborating artists or producers before formal entertainment counsel drafts final long-form contracts.',
    pageCountLabel: '2–3 Pages · Memorandum PDF',
    formats: ['PDF'],
    includedSections: [
      'Collaborating Parties & Artist Billing Format',
      'Master Royalty Points, Advance / Fee & Credit Line',
      'Music Video Likeness & Promotional Obligations',
      'Counsel Review Notice & Signatory Acknowledgement',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'split',
    version: 'v1.0',
    requiresLegalReview: true,
    legalDisclaimer: STANDARD_LEGAL_DISCLAIMER,
    intakeFields: [
      { key: 'parties', label: 'Collaborating Parties & Legal / Stage Names', placeholder: 'Primary Artist, Featured Artist / Producer…', type: 'text', required: true },
      { key: 'dealTerms', label: 'Agreed Credit Line, Fee / Royalty Summary & Exclusivity Notes', placeholder: 'Summarize agreed billing, split points, and release window…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-artist-licensing-memo',
    docType: 'music_licensing_memo',
    audience: 'Artist',
    category: 'Rights & Publishing',
    title: 'Music Sync & Master Licensing Brief',
    subtitle: 'Structured sync licensing clearance summary for film, ads, gaming & brand campaigns.',
    purpose: 'Organizes master/sync ownership confirmation, usage territory, term length, and fee summary for licensing partners.',
    pageCountLabel: '2 Pages · Licensing PDF',
    formats: ['PDF'],
    includedSections: [
      'Licensed Composition & Master Recording Identifiers',
      'Usage Media Scope, Territory & Term Window',
      'Clearance Contacts (Master Holder & Publishing Split)',
      'Legal Counsel Disclaimer & Sign-Off Block',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'split',
    version: 'v1.0',
    requiresLegalReview: true,
    legalDisclaimer: STANDARD_LEGAL_DISCLAIMER,
    intakeFields: [
      { key: 'licenseeAndProject', label: 'Licensee Brand / Production & Project Name', placeholder: 'Brand, Agency, Film or Campaign Title…', type: 'text', required: true },
      { key: 'scopeAndTerm', label: 'Media Scope, Territory & License Term', placeholder: 'e.g. Digital & Broadcast Social · Worldwide · 12 Months…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-artist-project-brief',
    docType: 'client_project_brief',
    audience: 'Artist',
    category: 'Business & Operations',
    title: 'Artist Creative Production & Campaign Brief',
    subtitle: 'Structured creative scope, deliverable checklist & budget outline for Artist projects.',
    purpose: 'Connects artistic direction directly with KeedoHub production teams, designers, and Finance quotation workflows.',
    pageCountLabel: '3 Pages · Production PDF',
    formats: ['PDF'],
    includedSections: [
      'Campaign / Project Objective & Visual Direction',
      'Deliverables Matrix (Artwork, Video, Motion, Press)',
      'Timeline Milestones & Release Alignment',
      'Budget Allocation & Production Approval Contact',
    ],
    serviceCategory: 'Artist Promotional Graphics',
    turnaroundHint: '2–3 business days',
    spreadArchetype: 'proposal',
    version: 'v1.0',
    intakeFields: [
      { key: 'projectScope', label: 'Creative Scope & Key Deliverables', placeholder: 'Cover artwork, Spotify Canvas, lyric visuals, press kit…', type: 'textarea', required: true },
      { key: 'timelineBudget', label: 'Target Delivery Date & Estimated Budget Tier', placeholder: 'Target launch window and budget guidance…', type: 'text', required: true },
    ],
  },
];

export const CURATED_BRAND_DOCUMENTS: CuratedDocumentSuite[] = [
  // 1. Brand Identity
  {
    id: 'doc-suite-brand-guidelines',
    docType: 'brand_guideline',
    audience: 'Brand',
    category: 'Brand Identity',
    title: 'Complete Brand Guidelines & Visual Book',
    subtitle: 'Comprehensive identity rulebook locking logo clear-space, color specs, typography & layout.',
    purpose: 'Protects brand consistency across internal teams, printers, social media managers, and external agency partners.',
    pageCountLabel: '12–16 Pages · Master Identity PDF',
    formats: ['PDF', 'SVG Logo Kit Reference'],
    includedSections: [
      'Brand Purpose, Positioning & Voice Guidelines',
      'Primary Logo, Wordmark & Clear-Space Geometry',
      'HEX, RGB & CMYK Color System Tokens',
      'Display, Body & Monospace Type Hierarchy',
      'Photography Direction, Co-Branding & Do/Don’t Rules',
    ],
    serviceCategory: 'Brand Identity',
    turnaroundHint: '5–8 business days',
    linkedProductId: 'prod-brand-guidelines-manual',
    spreadArchetype: 'guidelines',
    version: 'v1.0',
    intakeFields: [
      { key: 'brandScope', label: 'Guidelines Scope', type: 'select', options: ['Full Brand Identity Book', 'Logo & Color Refresh Standards', 'Social & Digital Visual Manual'], required: true },
      { key: 'existingAssets', label: 'Existing Logo / Palette / Font Notes', placeholder: 'Your workspace tokens will be attached automatically; note any print/Pantone rules…', type: 'textarea', required: true },
      { key: 'applications', label: 'Primary Brand Applications', placeholder: 'e.g. Packaging, website UI, retail signage, uniforms…', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-brand-logo-usage',
    docType: 'logo_usage_guide',
    audience: 'Brand',
    category: 'Brand Identity',
    title: 'Logo Usage, Clear-Space & Co-Branding Guide',
    subtitle: 'Focused visual standards sheet for primary marks, monograms, minimum sizing & contrast.',
    purpose: 'Equips sponsors, event partners, printers, and web developers with foolproof logo placement rules.',
    pageCountLabel: '4–6 Pages · Identity PDF',
    formats: ['PDF', 'SVG Reference'],
    includedSections: [
      'Primary Lockup, Stacked Mark & Monogram Variants',
      'Proportional Clear-Space Grid & Minimum Print/Digital Sizes',
      'Approved Light, Dark & Monochrome Surface Applications',
      'Misuse & Distortion Prohibition Matrix',
    ],
    serviceCategory: 'Brand Identity',
    turnaroundHint: '2–3 business days',
    linkedProductId: 'prod-brand-guidelines-manual',
    spreadArchetype: 'guidelines',
    version: 'v1.0',
    intakeFields: [
      { key: 'logoVariants', label: 'Logo Variants & Co-Branding Context', placeholder: 'Horizontal lockup, stacked icon, monochrome stamp…', type: 'textarea', required: true },
      { key: 'surfaceRules', label: 'Surface Contrast & Background Rules', placeholder: 'Dark, light, photography overlays…', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-brand-typography-color',
    docType: 'typography_guide',
    audience: 'Brand',
    category: 'Brand Identity',
    title: 'Typography, Color System & Visual Identity Standards',
    subtitle: 'Technical specification pairing brand font scales with HEX/RGB/CMYK/Pantone formulas.',
    purpose: 'Ensures UI engineers, social designers, and offset print houses produce exact color and typographic fidelity.',
    pageCountLabel: '4–6 Pages · Technical Spec PDF',
    formats: ['PDF'],
    includedSections: [
      'Display, Heading, Body & Monospace Type Specimen',
      'Line-Height, Tracking & Tabular Numeral Rules',
      'Primary, Neutral & Accent Palette Specs (HEX/RGB/CMYK)',
      'Grid Spacing, Corner Radius & Elevation Tokens',
    ],
    serviceCategory: 'Brand Identity',
    turnaroundHint: '2–4 business days',
    spreadArchetype: 'guidelines',
    version: 'v1.0',
    intakeFields: [
      { key: 'typePairings', label: 'Approved Display & Body Fonts + Fallback Rules', placeholder: 'Display font, body font, licensing/web notes…', type: 'textarea', required: true },
      { key: 'colorSystem', label: 'Color Formula Notes (CMYK / Pantone / Surface Hierarchy)', placeholder: 'Note any print PMS references or accessibility contrast rules…', type: 'textarea' },
    ],
  },

  // 2. Business Documents & Legal Templates
  {
    id: 'doc-suite-brand-company-profile',
    docType: 'company_profile',
    audience: 'Brand',
    category: 'Corporate Credentials',
    title: 'Executive Company Profile Booklet',
    subtitle: 'Authoritative corporate dossier covering mission, services, case studies & leadership.',
    purpose: 'Built for enterprise procurement tenders, partner onboarding, agency credentials, and investor introductions.',
    pageCountLabel: '8–12 Pages · Print & Digital PDF',
    formats: ['PDF', 'ZIP Web + Print'],
    includedSections: [
      'Executive Obsidian Cover & Brand Statement',
      'Company Overview, Vision & Core Pillars',
      'Service Capabilities & Methodology Matrix',
      'Featured Case Studies, Clients & Impact Stats',
      'Leadership Desk, Office Footprint & Contact Page',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '4–7 business days',
    linkedProductId: 'prod-company-profile-booklet',
    spreadArchetype: 'profile',
    version: 'v1.0',
    intakeFields: [
      { key: 'companyFocus', label: 'Target Reader / Use Case', type: 'select', options: ['Enterprise Clients & RFPs', 'Investor & Partner Briefing', 'General Agency / Brand Overview', 'Government / Institutional Vendor'], required: true },
      { key: 'coreServices', label: 'Core Services / Product Lines to Highlight', placeholder: 'List key divisions, services, or flagship offerings…', type: 'textarea', required: true },
      { key: 'metricsAndClients', label: 'Key Metrics, Client Logos or Case Studies', placeholder: 'e.g. Years active, notable clients, measurable outcomes…', type: 'textarea' },
    ],
  },
  {
    id: 'doc-suite-brand-proposal-deck',
    docType: 'business_proposal',
    audience: 'Brand',
    category: 'Commercial & Sales',
    title: 'Bespoke Commercial Proposal & Credentials Deck',
    subtitle: 'Persuasive client-ready project proposal layout aligned cleanly to your brand identity.',
    purpose: 'Wins high-value retainers and project contracts with crisp scope tables, timeline roadmaps, and executive summaries.',
    pageCountLabel: '6–10 Pages · Presentation PDF',
    formats: ['PDF', '16:9 Slide Stills'],
    includedSections: [
      'Client-Personalized Title & Brief Summary',
      'Strategic Challenge & Proposed Architecture',
      'Phased Timeline & Milestone Deliverables',
      'Investment Options, Terms & Acceptance Sign-Off',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '3–5 business days',
    linkedProductId: 'prod-proposals-quotations-suite',
    spreadArchetype: 'proposal',
    version: 'v1.0',
    intakeFields: [
      { key: 'prospectName', label: 'Recipient Company / Campaign Name', placeholder: 'Who is this proposal addressed to?', type: 'text', required: true },
      { key: 'scopeSummary', label: 'Project Scope, Phases & Deliverables', placeholder: 'Outline phases, key deliverables, and timeline expectations…', type: 'textarea', required: true },
      { key: 'commercialNotes', label: 'Pricing Tiers / Retainer Notes (Non-Binding Brief)', placeholder: 'Note investment ranges or payment schedule context for visual layout…', type: 'textarea' },
    ],
  },
  {
    id: 'doc-suite-brand-pitch-deck',
    docType: 'pitch_deck',
    audience: 'Brand',
    category: 'Presentations & Decks',
    title: 'Investor, Sponsorship & Partnership Pitch Deck (16:9)',
    subtitle: 'Boardroom-grade widescreen storytelling deck with bespoke data & traction spreads.',
    purpose: 'Built for seed/Series fundraising, brand sponsorships, retail distribution pitches, and keynote launches.',
    pageCountLabel: '12–15 Slides · 16:9 Widescreen PDF',
    formats: ['PDF', 'PNG Slide Masters'],
    includedSections: [
      'Title Hook & Market Thesis Slide',
      'Problem, Solution & Product Visual Spread',
      'Traction, Unit Economics & Growth Charts',
      'Go-To-Market Roadmap, Team & Ask Slide',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '5–8 business days',
    linkedProductId: 'prod-pitch-decks-presentations',
    spreadArchetype: 'deck',
    version: 'v1.0',
    intakeFields: [
      { key: 'deckPurpose', label: 'Pitch Objective', type: 'select', options: ['Investor Fundraising', 'Brand Partnership / Sponsorship', 'Enterprise Sales Keynote', 'Product Launch Presentation'], required: true },
      { key: 'slideOutline', label: 'Key Story Points, Traction Numbers & Slide Notes', placeholder: 'Share your headline metrics, product differentiators, and core narrative…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-nda',
    docType: 'nda_template',
    audience: 'Brand',
    category: 'Corporate Credentials',
    title: 'Mutual Non-Disclosure Agreement (NDA) Brief',
    subtitle: 'Branded confidentiality memorandum template prepared for partner & vendor review.',
    purpose: 'Protects confidential creative briefs, prototypes, and commercial discussions prior to engagement.',
    pageCountLabel: '2–3 Pages · Memorandum PDF',
    formats: ['PDF'],
    includedSections: [
      'Disclosing & Receiving Entity Identification',
      'Definition of Confidential Materials & Exclusions',
      'Confidentiality Term & Return/Destruction Clause',
      'Legal Counsel Review Notice & Dual Signatory Lines',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'proposal',
    version: 'v1.0',
    requiresLegalReview: true,
    legalDisclaimer: STANDARD_LEGAL_DISCLAIMER,
    intakeFields: [
      { key: 'counterparty', label: 'Counterparty Organization & Governing Jurisdiction', placeholder: 'Entity name, jurisdiction/state…', type: 'text', required: true },
      { key: 'purposeAndTerm', label: 'Engagement Purpose & Confidentiality Duration', placeholder: 'e.g. Product packaging evaluation · 24-month confidentiality term…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-client-onboarding',
    docType: 'client_onboarding_kit',
    audience: 'Brand',
    category: 'Client Experience',
    title: 'Client Welcome & Onboarding Packet',
    subtitle: 'Branded welcome dossier, SLA expectations, communication desk & kickoff guide.',
    purpose: 'Elevates the first 48 hours after closing a new client with clear timelines, portal access steps, and team contacts.',
    pageCountLabel: '4–6 Pages · Interactive PDF',
    formats: ['PDF'],
    includedSections: [
      'Welcome Letter from Leadership',
      '90-Day / Project Kickoff Roadmap',
      'Asset Submission & Approval Workflow Guide',
      'Escalation Desk & Support Hours Summary',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '3–4 business days',
    linkedProductId: 'prod-client-onboarding-documents',
    spreadArchetype: 'proposal',
    version: 'v1.0',
    intakeFields: [
      { key: 'serviceLine', label: 'Client Segment / Service Track', placeholder: 'Which client vertical receives this onboarding packet?', type: 'text', required: true },
      { key: 'milestonesCopy', label: 'Kickoff Steps, SLA Windows & Support Contacts', placeholder: 'Outline your onboarding phases, turnaround expectations, and point-of-contact details…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-official-letter',
    docType: 'official_letter',
    audience: 'Brand',
    category: 'Corporate Credentials',
    title: 'Executive Business Letter & Branded Letterhead',
    subtitle: 'Formal corporate dispatch layout framed with executive letterhead & signatory seal.',
    purpose: 'Standardizes official announcements, partner confirmations, embassy/bank letters, and formal client correspondence.',
    pageCountLabel: '1–2 Pages · A4 Print PDF',
    formats: ['PDF'],
    includedSections: [
      'Corporate Letterhead Masthead & Reference Strip',
      'Recipient Addressing & Formal Subject Line',
      'Editorial Body Copy & Structured Points',
      'Authorized Signatory & Workspace Seal',
    ],
    serviceCategory: 'Business Cards',
    turnaroundHint: '1–2 business days',
    linkedProductId: 'prod-letterheads-email-signatures',
    spreadArchetype: 'stationery',
    version: 'v1.0',
    intakeFields: [
      { key: 'addressee', label: 'Recipient Name, Organization & Email/Address', placeholder: 'To whom is this letter addressed?', type: 'text', required: true },
      { key: 'letterBody', label: 'Subject & Official Letter Message', placeholder: 'Write or outline the official message for formal typesetting…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-stationery-cards',
    docType: 'business_card_stationery',
    audience: 'Brand',
    category: 'Print & Identity Collateral',
    title: 'Executive Business Cards, Letterhead & Email Signatures',
    subtitle: 'Admin-crafted print stationery suite with bleed calibration, QR codes & HTML signature.',
    purpose: 'Equips founders, directors, and sales teams with unified tactile print stationery and responsive corporate email signatures.',
    pageCountLabel: 'Print + Digital Collateral Bundle',
    formats: ['PDF (300 DPI + 3mm Bleed)', 'PNG', 'HTML Signature'],
    includedSections: [
      'Double-Sided Business Card Master (3.5×2" + Bleed)',
      'A4 Official Corporate Letterhead & Envelope Layout',
      'Team Email Signature Visual & Responsive Markup',
    ],
    serviceCategory: 'Business Cards',
    turnaroundHint: '2–4 business days',
    linkedProductId: 'prod-brand-business-cards-stationery',
    spreadArchetype: 'stationery',
    version: 'v1.0',
    intakeFields: [
      { key: 'teamMembers', label: 'Staff Names, Titles & Contact Details', placeholder: 'List each team member’s name, role, phone, email, and QR destination URL…', type: 'textarea', required: true },
      { key: 'paperFinish', label: 'Print Finish & Paper Preference', type: 'select', options: ['Obsidian Matte + Spot Gloss / Foil', 'Minimalist Heavy Uncoated Cotton', 'Standard Full-Bleed Gloss'], required: true },
    ],
  },

  // 3. Marketing, Communication & Literature
  {
    id: 'doc-suite-brand-marketing-report',
    docType: 'business_report',
    audience: 'Brand',
    category: 'Marketing Literature',
    title: 'Marketing, Brand & Campaign Performance Report',
    subtitle: 'Executive quarterly report pairing campaign metrics with visual creative highlights.',
    purpose: 'Presents ROI, audience growth, retail sell-through, and next-quarter initiatives to stakeholders and leadership.',
    pageCountLabel: '6–10 Pages · Report PDF',
    formats: ['PDF'],
    includedSections: [
      'Executive Summary & Headline KPIs',
      'Channel-by-Channel Campaign Performance',
      'Creative Asset Spotlight & Engagement Insights',
      'Strategic Next-Quarter Roadmap',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '3–5 business days',
    linkedProductId: 'prod-brochures-business-reports',
    spreadArchetype: 'deck',
    version: 'v1.0',
    intakeFields: [
      { key: 'reportingPeriod', label: 'Reporting Period & Audience', placeholder: 'e.g. Q4 2026 Leadership & Board Report', type: 'text', required: true },
      { key: 'highlightsAndData', label: 'Key Performance Metrics & Strategic Highlights', placeholder: 'Summarize campaign wins, spend efficiency, growth metrics…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-campaign-brief',
    docType: 'campaign_brief',
    audience: 'Brand',
    category: 'Marketing Literature',
    title: 'Multi-Channel Campaign & Creative Project Brief',
    subtitle: 'Unified creative brief aligning internal marketing leads, designers & media buyers.',
    purpose: 'Eliminates misaligned deliverables by defining target persona, messaging hierarchy, formats, and launch gates.',
    pageCountLabel: '3–4 Pages · Strategy PDF',
    formats: ['PDF'],
    includedSections: [
      'Campaign Objective & Target Customer Persona',
      'Core Value Proposition & Messaging Pillars',
      'Deliverables Matrix (Social, OOH, Email, Landing)',
      'Production Timeline & Sign-Off Owners',
    ],
    serviceCategory: 'Social Media Design',
    turnaroundHint: '2–3 business days',
    spreadArchetype: 'proposal',
    version: 'v1.0',
    intakeFields: [
      { key: 'campaignTitle', label: 'Campaign Name & Launch Window', placeholder: 'e.g. Holiday Collection Drop — Dec 15', type: 'text', required: true },
      { key: 'deliverableList', label: 'Required Deliverables, Channels & Key Messaging', placeholder: 'Specify social formats, print items, promotional offer, and CTA…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-brochure-catalogue',
    docType: 'brochure_catalogue',
    audience: 'Brand',
    category: 'Marketing Literature',
    title: 'Corporate Brochure, Product Catalogue & Promo Sheet',
    subtitle: 'Tri-fold brochure, SKU product sheet & seasonal lookbook spreads.',
    purpose: 'Showcases product lines, real estate developments, collections, or brand offerings in print and downloadable web PDFs.',
    pageCountLabel: '4–12 Pages · Print & Digital PDF',
    formats: ['PDF', 'PNG Promo Previews'],
    includedSections: [
      'Hero Cover Panel & Brand Story',
      'Product Information Grid & SKU Specifications',
      'Product Photography & Feature Callouts',
      'QR Ordering / Consultation Booking Panel',
    ],
    serviceCategory: 'Flyers & Posters',
    turnaroundHint: '4–6 business days',
    linkedProductId: 'prod-brochures-business-reports',
    spreadArchetype: 'profile',
    version: 'v1.0',
    intakeFields: [
      { key: 'formatType', label: 'Document Format', type: 'select', options: ['Tri-Fold A4 Brochure', 'Multi-Page Product Catalogue', 'Single-Page Product Info Sheet', 'Promotional Campaign Flyer'], required: true },
      { key: 'lineItemsCopy', label: 'Products, SKUs, Features & Descriptions', placeholder: 'Paste SKU titles, features, materials, and highlights…', type: 'textarea', required: true },
    ],
  },
  {
    id: 'doc-suite-brand-menu-pricelist',
    docType: 'price_list',
    audience: 'Brand',
    category: 'Marketing Literature',
    title: 'Commercial Price List, Service Menu & Rate Card',
    subtitle: 'Cleanly spaced menu & rate card design for hospitality, salons, clinics & B2B services.',
    purpose: 'Structures tiered services, hospitality dishes/beverages, or wholesale pricing cleanly for print or QR menu view.',
    pageCountLabel: '2–6 Pages · Menu / Rate Card PDF',
    formats: ['PDF', 'PNG Menu Cards'],
    includedSections: [
      'Editorial Masthead & Category Headers',
      'Right-Aligned Tabular Price Rows',
      'Add-On Tiers, Package Notes & QR Link',
      'Booking Desk / Table Reservation Footer',
    ],
    serviceCategory: 'Flyers & Posters',
    turnaroundHint: '2–4 business days',
    spreadArchetype: 'profile',
    version: 'v1.0',
    intakeFields: [
      { key: 'menuStyle', label: 'Menu / Price List Format', type: 'select', options: ['Hospitality / Restaurant Menu', 'B2B Commercial Rate Card', 'Beauty / Salon / Clinic Service Menu', 'Wholesale Price List'], required: true },
      { key: 'pricingItems', label: 'Categories, Items & Prices', placeholder: 'List sections, item names, descriptions, and prices…', type: 'textarea', required: true },
    ],
  },

  // 4. Business Collateral & Credentials
  {
    id: 'doc-suite-brand-staff-accreditation',
    docType: 'staff_id_accreditation',
    audience: 'Brand',
    category: 'Business Collateral',
    title: 'Staff ID Card Designs & Event Credentials',
    subtitle: 'CR80 corporate staff badges, VIP lanyard passes & zone-coded event credentials (creative product for Brands).',
    purpose: 'Equips client organizations with company-branded employee badges and launch/conference accreditation passes.',
    pageCountLabel: 'Print-Ready Badge Masters · PDF/PNG',
    formats: ['PDF (CMYK)', 'PNG'],
    includedSections: [
      'Vertical & Horizontal CR80 Staff ID Card Masters',
      'Role / Clearance Access Color Strip Variants',
      'Event Lanyard Pass & Back-of-Card Security Notice',
    ],
    serviceCategory: 'Business Cards',
    turnaroundHint: '2–4 business days',
    linkedProductId: 'prod-letterheads-email-signatures',
    spreadArchetype: 'stationery',
    version: 'v1.0',
    intakeFields: [
      { key: 'badgeList', label: 'Staff / Pass Holders & Access Tiers', placeholder: 'List names, departments/roles, badge ID numbers, and access levels…', type: 'textarea', required: true },
      { key: 'orientation', label: 'Badge Orientation', type: 'select', options: ['Vertical Lanyard (54×86mm)', 'Horizontal CR80', 'Event Oversize Pass (90×130mm)'], required: true },
    ],
  },
  {
    id: 'doc-suite-brand-packaging-signage',
    docType: 'packaging_spec',
    audience: 'Brand',
    category: 'Business Collateral',
    title: 'Packaging Information, Signage & Print Preflight Spec',
    subtitle: 'Production specification sheet covering dielines, CMYK inks, signage dimensions & print QA.',
    purpose: 'Ensures manufacturers, retail sign makers, and offset printers execute physical brand touchpoints with zero guesswork.',
    pageCountLabel: '3–4 Pages · Print Spec PDF',
    formats: ['PDF (Print Spec)'],
    includedSections: [
      'Material Substrate, Finish & Varnish / Foil Notes',
      'Trim, Bleed (3mm+) & Safe Zone Callouts',
      'Signage Installation & Retail Facade Dimensions',
      'Vendor Preflight Verification Checklist',
    ],
    serviceCategory: 'Packaging & Print',
    turnaroundHint: '3–4 business days',
    spreadArchetype: 'stationery',
    version: 'v1.0',
    intakeFields: [
      { key: 'specTarget', label: 'Collateral Type', type: 'select', options: ['Product Packaging & Box Dieline Spec', 'Retail / Exterior Signage Spec', 'Full Print Preflight Package'], required: true },
      { key: 'dimensionsAndFinish', label: 'Dimensions, Substrate & Print Finish Details', placeholder: 'Specify width x height x depth, paper/board GSM, matte/foil/spot UV…', type: 'textarea', required: true },
    ],
  },
];

/**
 * Assembles cleanly structured Markdown-free editorial sections from a curated suite and client intake answers.
 */
export function validateCuratedSuiteIntake(
  suite: Pick<CuratedDocumentSuite, 'intakeFields'>,
  answers: Record<string, string>,
): { valid: boolean; missingFieldKey?: string; missingFieldLabel?: string; error?: string } {
  for (const field of suite.intakeFields || []) {
    if (field.required && !(answers[field.key] || '').trim()) {
      return {
        valid: false,
        missingFieldKey: field.key,
        missingFieldLabel: field.label,
        error: `Please complete "${field.label}" before continuing.`,
      };
    }
  }
  return { valid: true };
}

export function assembleCuratedDocumentBody(params: {
  suite: CuratedDocumentSuite;
  workspaceName: string;
  answers: Record<string, string>;
  brandTokensSummary?: string;
  linkedReleaseTitle?: string;
  selectedAssetNames?: string[];
}): string {
  const { suite, workspaceName, answers, brandTokensSummary, linkedReleaseTitle, selectedAssetNames } = params;
  const blocks: string[] = [];

  blocks.push(`## OVERVIEW & PURPOSE\n${suite.purpose}`);
  blocks.push(`## CLIENT WORKSPACE\nPrepared for ${workspaceName} (${suite.audience} Department · ${suite.category})`);

  if (linkedReleaseTitle) {
    blocks.push(`## LINKED MUSIC RELEASE\n${linkedReleaseTitle}`);
  }

  if (brandTokensSummary) {
    blocks.push(`## BRAND IDENTITY TOKENS\n${brandTokensSummary}`);
  }

  if (selectedAssetNames && selectedAssetNames.length > 0) {
    blocks.push(`## ATTACHED WORKSPACE ASSETS\n${selectedAssetNames.map(a => `• ${a}`).join('\n')}`);
  }

  const submittedDetails = suite.intakeFields
    .map(field => {
      const val = (answers[field.key] || '').trim();
      if (!val) return null;
      return `## ${field.label.toUpperCase()}\n${val}`;
    })
    .filter(Boolean);

  if (submittedDetails.length > 0) {
    blocks.push(...(submittedDetails as string[]));
  }

  blocks.push(
    `## INCLUDED DOCUMENT ARCHITECTURE (${suite.pageCountLabel})\n${suite.includedSections
      .map((sec, idx) => `${String(idx + 1).padStart(2, '0')}. ${sec}`)
      .join('\n')}`,
  );

  if (suite.legalDisclaimer || suite.requiresLegalReview) {
    blocks.push(`## LEGAL & USE NOTICE\n${suite.legalDisclaimer || STANDARD_LEGAL_DISCLAIMER}`);
  }

  return blocks.join('\n\n');
}

function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates an editorial two-page document spread visual SVG data URI for curated inspection.
 */
export function buildDocumentSpreadSvgDataUrl(
  docSuite: CuratedDocumentSuite,
  workspaceName = 'KEEDOHUB STUDIO',
  colors?: { primary?: string; secondary?: string; accent?: string },
): string {
  const accent = colors?.accent && /^#[0-9a-fA-F]{6}$/.test(colors.accent) ? colors.accent : '#FF1E1E';
  const primary = colors?.primary && /^#[0-9a-fA-F]{6}$/.test(colors.primary) ? colors.primary : '#0D0D10';
  const sections = docSuite.includedSections.slice(0, 4);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="820" viewBox="0 0 1200 820">
  <rect width="1200" height="820" fill="#070709" />
  <rect x="28" y="28" width="1144" height="764" fill="#0D0D11" stroke="#24242A" stroke-width="1.5" />

  <!-- Left Page: Dark Editorial Cover -->
  <rect x="64" y="72" width="510" height="676" fill="${primary}" stroke="#2A2A32" stroke-width="1.5" />
  <rect x="64" y="72" width="510" height="8" fill="${accent}" />
  <text x="102" y="132" fill="${accent}" font-family="Courier, monospace" font-size="14" font-weight="bold" letter-spacing="3">${escapeSvgText(`${docSuite.audience.toUpperCase()} DOCUMENT SUITE  ·  ${docSuite.category.toUpperCase()}`)}</text>
  <text x="102" y="182" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="24" font-weight="bold">${escapeSvgText(docSuite.title.slice(0, 36))}</text>
  <text x="102" y="220" fill="#A1A1AA" font-family="Helvetica, Arial, sans-serif" font-size="14">${escapeSvgText(docSuite.subtitle.slice(0, 58))}</text>
  <line x1="102" y1="254" x2="536" y2="254" stroke="#27272F" stroke-width="1.5" />
  <rect x="102" y="290" width="434" height="220" fill="#131319" stroke="#27272F" stroke-width="1" />
  <rect x="102" y="290" width="6" height="220" fill="${accent}" />
  <text x="128" y="330" fill="#E4E4E7" font-family="Courier, monospace" font-size="13" font-weight="bold">PREPARED FOR WORKSPACE</text>
  <text x="128" y="366" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="bold">${escapeSvgText(workspaceName.toUpperCase().slice(0, 26))}</text>
  <text x="128" y="408" fill="#A1A1AA" font-family="Courier, monospace" font-size="13">${escapeSvgText(docSuite.pageCountLabel)}</text>
  <text x="128" y="440" fill="#A1A1AA" font-family="Courier, monospace" font-size="13">FORMATS: ${escapeSvgText(docSuite.formats.join(' · '))}</text>
  <text x="128" y="472" fill="${accent}" font-family="Courier, monospace" font-size="12">VERSION ${escapeSvgText(docSuite.version || 'v1.0')} · KEEDOHUB STUDIO</text>
  <text x="102" y="712" fill="#71717A" font-family="Courier, monospace" font-size="12">PAGE 01  ·  MASTER COVER LAYOUT</text>

  <!-- Right Page: Clean Print / Digital Interior Spread -->
  <rect x="614" y="72" width="522" height="676" fill="#F8F8FA" stroke="#D4D4D8" stroke-width="1.5" />
  <rect x="614" y="72" width="522" height="58" fill="#111115" />
  <text x="646" y="106" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="bold">${escapeSvgText(docSuite.docType.replace(/_/g, ' ').toUpperCase())}</text>
  <text x="1104" y="106" fill="${accent}" font-family="Courier, monospace" font-size="13" font-weight="bold" text-anchor="end">INTERIOR SPREAD</text>

  <text x="646" y="172" fill="#18181B" font-family="Courier, monospace" font-size="13" font-weight="bold">INCLUDED SECTIONS &amp; LAYOUT ARCHITECTURE</text>
  ${sections
    .map(
      (sec, idx) => `
    <rect x="646" y="${196 + idx * 108}" width="458" height="88" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="1.5" />
    <rect x="646" y="${196 + idx * 108}" width="6" height="88" fill="${accent}" />
    <text x="668" y="${228 + idx * 108}" fill="${accent}" font-family="Courier, monospace" font-size="12" font-weight="bold">SECTION 0${idx + 1}</text>
    <text x="668" y="${258 + idx * 108}" fill="#18181B" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="bold">${escapeSvgText(sec.slice(0, 44))}</text>
  `,
    )
    .join('')}

  <line x1="646" y1="670" x2="1104" y2="670" stroke="#D4D4D8" stroke-width="1" />
  <text x="646" y="712" fill="#71717A" font-family="Courier, monospace" font-size="12">PAGE 02  ·  ADMIN TYPESETTING &amp; DELIVERABLE QA</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
