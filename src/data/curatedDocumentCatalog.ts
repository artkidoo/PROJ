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
  intakeFields: CuratedDocumentIntakeField[];
}

export const CURATED_ARTIST_DOCUMENTS: CuratedDocumentSuite[] = [
  {
    id: 'doc-suite-artist-epk',
    docType: 'epk',
    audience: 'Artist',
    category: 'Press & Media',
    title: 'Official Artist Electronic Press Kit (EPK)',
    subtitle: 'Editorial multi-page artist dossier for booking agents, festivals, DSP editors & press.',
    purpose: 'Presents artist story, verified streaming milestones, press photography, key track embeds, and management booking contacts in one cohesive PDF.',
    pageCountLabel: '6–8 Pages · Editorial PDF',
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
    intakeFields: [
      { key: 'eraFocus', label: 'Current Release / Tour Era', placeholder: 'e.g. "Midnight Echoes" Deluxe Rollout', type: 'text', required: true },
      { key: 'milestones', label: 'Key Press, Playlist & Milestone Highlights', placeholder: 'List radio plays, editorial playlists, festival slots, or stream counts…', type: 'textarea', required: true },
      { key: 'bookingContact', label: 'Booking / Management Contact Line', placeholder: 'Name, agency email, city/region…', type: 'text' },
      { key: 'photoNotes', label: 'Visual Mood & Press Photo Links', placeholder: 'Share Dropbox/Drive link or describe desired visual direction…', type: 'textarea' },
    ],
  },
  {
    id: 'doc-suite-artist-release-rollout',
    docType: 'release_checklist',
    audience: 'Artist',
    category: 'Release Strategy',
    title: 'Release Rollout & Campaign Blueprint',
    subtitle: 'Structured pre-save, release week & post-launch creative milestone briefing packet.',
    purpose: 'Aligns management, label partners, PR agencies, and content crews around a unified release schedule and asset checklist.',
    pageCountLabel: '4 Pages · Strategy PDF',
    formats: ['PDF', 'PNG Summary Cards'],
    includedSections: [
      'Release Identity & DSP Delivery Windows',
      'Pre-Save / Teaser Phase Schedule',
      'Launch Day Press & Playlist Activation Plan',
      'Post-Release Remix, Acoustic & Tour Extensions',
    ],
    serviceCategory: 'Streaming Pack',
    turnaroundHint: '2–4 business days',
    linkedProductId: 'prod-shared-campaign-launch-checklist',
    spreadArchetype: 'deck',
    intakeFields: [
      { key: 'releaseFormat', label: 'Release Format', type: 'select', options: ['Single', 'EP', 'Album', 'Deluxe Edition'], required: true },
      { key: 'targetDate', label: 'Target Release Date', placeholder: 'YYYY-MM-DD', type: 'text', required: true },
      { key: 'distributor', label: 'Distributor & DSP Pitch Window', placeholder: 'e.g. TuneCore / DistroKid / Believe / Virgin', type: 'text' },
      { key: 'campaignGoals', label: 'Campaign Objectives & Focus Markets', placeholder: 'Describe key territories, radio goals, and content cadence…', type: 'textarea' },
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
    intakeFields: [
      { key: 'tracklistRaw', label: 'Tracklist & Durations', placeholder: '01. Track Title (feat. Artist) — 3:14\n02. Track Title — 2:58…', type: 'textarea', required: true },
      { key: 'productionTeam', label: 'Producers, Engineers & Featured Credits', placeholder: 'Produced by…, Mixed by…, Mastered by…', type: 'textarea', required: true },
      { key: 'codes', label: 'UPC / ISRC / Label Imprint Line', placeholder: '℗ & © Year Label Name', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-split-sheet',
    docType: 'split_sheet',
    audience: 'Artist',
    category: 'Rights & Publishing',
    title: 'Formal Songwriter & Producer Split Sheet',
    subtitle: 'Studio-typeset copyright ownership split memorandum prepared for signature.',
    purpose: 'Documents agreed composition and master percentages cleanly for PRO registration (ASCAP/BMI/PRS/MCSN) and distributor clearance.',
    pageCountLabel: '2 Pages · Print-Ready PDF',
    formats: ['PDF'],
    includedSections: [
      'Track Metadata, Recording Date & ISRC Header',
      'Master & Publishing Ownership Percentage Matrix',
      'PRO Affiliation, IPI Numbers & Publisher Details',
      'Witnessed Contributor Signature Blocks',
    ],
    serviceCategory: 'Other Creative Work',
    turnaroundHint: '1–2 business days',
    spreadArchetype: 'split',
    intakeFields: [
      { key: 'compositionTitle', label: 'Song Title & Studio Session Date', placeholder: 'Track name & recording studio/date', type: 'text', required: true },
      { key: 'contributors', label: 'Contributors, Roles, PRO & Split Percentages', placeholder: 'Name — Role (Writer/Producer) — % Ownership — PRO / IPI…', type: 'textarea', required: true },
      { key: 'isrc', label: 'ISRC / Publisher Admin Note (optional)', placeholder: 'Existing ISRC or publishing administrator…', type: 'text' },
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
    intakeFields: [
      { key: 'ensembleSetup', label: 'Live Setup Type', type: 'select', options: ['Solo + DJ / Playback', 'Live Band (3–5 Piece)', 'Full Ensemble + Backing Vocalists', 'Acoustic Set'], required: true },
      { key: 'gearList', label: 'Microphones, IEMs, Playback & Backline Needs', placeholder: 'e.g. Pioneer CDJ-3000s, wireless handheld Shure Axient, 4x floor wedges…', type: 'textarea', required: true },
      { key: 'tourManager', label: 'Tour / Production Manager Contact', placeholder: 'Name, email, phone for soundcheck coordination', type: 'text' },
    ],
  },
  {
    id: 'doc-suite-artist-press-release',
    docType: 'press_release',
    audience: 'Artist',
    category: 'Press & Media',
    title: 'Editorial Press Release & Media Pitch Sheet',
    subtitle: 'Journalist-ready release announcement layout styled with release art & quotes.',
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
    intakeFields: [
      { key: 'headlineHook', label: 'Release Angle / Story Headline', placeholder: 'What makes this release compelling right now?', type: 'text', required: true },
      { key: 'artistQuote', label: 'Direct Artist Quote on the Track/Project', placeholder: 'Paste quote in the artist’s own voice…', type: 'textarea', required: true },
      { key: 'embargoDate', label: 'Embargo or Immediate Release Date', placeholder: 'e.g. For Immediate Release — Nov 14', type: 'text' },
    ],
  },
];

export const CURATED_BRAND_DOCUMENTS: CuratedDocumentSuite[] = [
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
    intakeFields: [
      { key: 'companyFocus', label: 'Target Reader / Use Case', type: 'select', options: ['Enterprise Clients & RFPs', 'Investor & Partner Briefing', 'General Agency / Brand Overview', 'Government / Institutional Vendor'], required: true },
      { key: 'coreServices', label: 'Core Services / Product Lines to Highlight', placeholder: 'List key divisions, services, or flagship offerings…', type: 'textarea', required: true },
      { key: 'metricsAndClients', label: 'Key Metrics, Client Logos or Case Studies', placeholder: 'e.g. Years active, notable clients, measurable outcomes…', type: 'textarea' },
    ],
  },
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
    intakeFields: [
      { key: 'brandScope', label: 'Guidelines Scope', type: 'select', options: ['Full Brand Identity Book', 'Logo & Color Refresh Standards', 'Social & Digital Visual Manual'], required: true },
      { key: 'existingAssets', label: 'Existing Logo / Palette / Font Notes', placeholder: 'Your workspace tokens will be attached automatically; note any print/Pantone rules…', type: 'textarea', required: true },
      { key: 'applications', label: 'Primary Brand Applications', placeholder: 'e.g. Packaging, website UI, retail signage, uniforms…', type: 'text' },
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
    title: 'Investor & Partnership Pitch Deck (16:9)',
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
    intakeFields: [
      { key: 'deckPurpose', label: 'Pitch Objective', type: 'select', options: ['Investor Fundraising', 'Brand Partnership / Sponsorship', 'Enterprise Sales Keynote', 'Product Launch Presentation'], required: true },
      { key: 'slideOutline', label: 'Key Story Points, Traction Numbers & Slide Notes', placeholder: 'Share your headline metrics, product differentiators, and core narrative…', type: 'textarea', required: true },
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
    intakeFields: [
      { key: 'teamMembers', label: 'Staff Names, Titles & Contact Details', placeholder: 'List each team member’s name, role, phone, email, and QR destination URL…', type: 'textarea', required: true },
      { key: 'paperFinish', label: 'Print Finish & Paper Preference', type: 'select', options: ['Obsidian Matte + Spot Gloss / Foil', 'Minimalist Heavy Uncoated Cotton', 'Standard Full-Bleed Gloss'], required: true },
    ],
  },
  {
    id: 'doc-suite-brand-staff-accreditation',
    docType: 'staff_id_accreditation',
    audience: 'Brand',
    category: 'Operations & Events',
    title: 'Staff ID Badges & Event Accreditation Suite',
    subtitle: 'CR80 access badges, VIP lanyard passes & zone-coded staff credentials.',
    purpose: 'Standardizes company security badges, launch event VIP passes, and backstage/press team identification.',
    pageCountLabel: 'Print-Ready Badge Templates · PDF/PNG',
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
    intakeFields: [
      { key: 'badgeList', label: 'Staff / Pass Holders & Access Tiers', placeholder: 'List names, departments/roles, badge ID numbers, and access levels…', type: 'textarea', required: true },
      { key: 'orientation', label: 'Badge Orientation', type: 'select', options: ['Vertical Lanyard (54×86mm)', 'Horizontal CR80', 'Event Oversize Pass (90×130mm)'], required: true },
    ],
  },
  {
    id: 'doc-suite-brand-brochure-catalogue',
    docType: 'brochure_catalogue',
    audience: 'Brand',
    category: 'Marketing Literature',
    title: 'Corporate Brochure, Service Menu & Rate Card',
    subtitle: 'Tri-fold brochure, commercial pricing sheet & seasonal lookbook spreads.',
    purpose: 'Showcases packages, hospitality menus, real estate developments, or product SKUs in print and downloadable web PDFs.',
    pageCountLabel: '4–8 Pages · Print & Digital PDF',
    formats: ['PDF', 'PNG Promo Previews'],
    includedSections: [
      'Hero Cover Panel & Brand Story',
      'Structured Service / Product Pricing Grid',
      'Product Photography & Feature Callouts',
      'QR Ordering / Consultation Booking Panel',
    ],
    serviceCategory: 'Flyers & Posters',
    turnaroundHint: '4–6 business days',
    linkedProductId: 'prod-brochures-business-reports',
    spreadArchetype: 'profile',
    intakeFields: [
      { key: 'formatType', label: 'Document Format', type: 'select', options: ['Tri-Fold A4 Brochure', 'Single-Page Executive Rate Card', 'Multi-Page Product / Service Catalogue', 'Hospitality Menu Booklet'], required: true },
      { key: 'lineItemsCopy', label: 'Services, SKUs & Pricing Copy', placeholder: 'Paste descriptions, package names, and display prices…', type: 'textarea', required: true },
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
    intakeFields: [
      { key: 'serviceLine', label: 'Client Segment / Service Track', placeholder: 'Which client vertical receives this onboarding packet?', type: 'text', required: true },
      { key: 'milestonesCopy', label: 'Kickoff Steps, SLA Windows & Support Contacts', placeholder: 'Outline your onboarding phases, turnaround expectations, and point-of-contact details…', type: 'textarea', required: true },
    ],
  },
];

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
  <text x="102" y="132" fill="${accent}" font-family="Courier, monospace" font-size="14" font-weight="bold" letter-spacing="3">${escapeSvgText(`${docSuite.audience.toUpperCase()} DOCUMENT SUITE  //  ${docSuite.category.toUpperCase()}`)}</text>
  <text x="102" y="182" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="26" font-weight="bold">${escapeSvgText(docSuite.title.slice(0, 34))}</text>
  <text x="102" y="220" fill="#A1A1AA" font-family="Helvetica, Arial, sans-serif" font-size="15">${escapeSvgText(docSuite.subtitle.slice(0, 56))}</text>
  <line x1="102" y1="254" x2="536" y2="254" stroke="#27272F" stroke-width="1.5" />
  <rect x="102" y="290" width="434" height="210" fill="#131319" stroke="#27272F" stroke-width="1" />
  <rect x="102" y="290" width="6" height="210" fill="${accent}" />
  <text x="128" y="330" fill="#E4E4E7" font-family="Courier, monospace" font-size="13" font-weight="bold">PREPARED FOR WORKSPACE</text>
  <text x="128" y="366" fill="#FFFFFF" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="bold">${escapeSvgText(workspaceName.toUpperCase().slice(0, 26))}</text>
  <text x="128" y="408" fill="#A1A1AA" font-family="Courier, monospace" font-size="13">${escapeSvgText(docSuite.pageCountLabel)}</text>
  <text x="128" y="440" fill="#A1A1AA" font-family="Courier, monospace" font-size="13">FORMATS: ${escapeSvgText(docSuite.formats.join(' · '))}</text>
  <text x="128" y="472" fill="${accent}" font-family="Courier, monospace" font-size="12">CRAFTED &amp; QA-APPROVED BY KEEDOHUB STUDIO</text>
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
    <text x="668" y="${258 + idx * 108}" fill="#18181B" font-family="Helvetica, Arial, sans-serif" font-size="17" font-weight="bold">${escapeSvgText(sec.slice(0, 42))}</text>
  `,
    )
    .join('')}

  <line x1="646" y1="670" x2="1104" y2="670" stroke="#D4D4D8" stroke-width="1" />
  <text x="646" y="712" fill="#71717A" font-family="Courier, monospace" font-size="12">PAGE 02  ·  ADMIN TYPESETTING &amp; DELIVERABLE QA</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
