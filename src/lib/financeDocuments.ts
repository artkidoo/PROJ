import type {
  CommercialCurrency,
  CorporateDocument,
  DocumentItem,
  DocumentType,
  InvoiceRecord,
  InvoiceStatus,
} from '../types';

export const COMMERCIAL_CURRENCIES: CommercialCurrency[] = ['USD', 'GBP', 'EUR', 'NGN', 'CAD'];

export const COMMERCIAL_DOCUMENT_TYPES = [
  'invoice',
  'receipt',
  'proposal',
  'quotation',
  'partnership_proposal',
  'sponsorship_proposal',
  'commercial_contract',
] as const;

export const ARTIST_DOCUMENT_TYPE_OPTIONS: Array<{
  type: DocumentType;
  label: string;
  shortDesc: string;
}> = [
  { type: 'epk', label: 'Artist EPK (Press Kit)', shortDesc: 'Biography, highlights, streaming links & releases' },
  { type: 'artist_biography', label: 'Artist Biography (Short/Med/Long)', shortDesc: 'Calibrated press, DSP & feature story versions' },
  { type: 'artist_profile', label: 'Artist Profile & Brand Deck', shortDesc: 'Artist positioning, visual identity & intro deck' },
  { type: 'discography', label: 'Discography & Catalogue Dossier', shortDesc: 'Chronological albums, EPs, singles & ISRCs' },
  { type: 'press_release', label: 'Editorial Press Release & Media Kit', shortDesc: 'Announcement copy, quotes & media pitch pack' },
  { type: 'booking_performance_profile', label: 'Booking & Performance Profile', shortDesc: 'Live formats, touring availability & promoter desk' },
  { type: 'stage_plot_rider', label: 'Stage Plot & Technical Rider', shortDesc: 'FOH input list, stage diagram & hospitality rider' },
  { type: 'release_checklist', label: 'Release Rollout & Promo Plan', shortDesc: 'Pre-save, release week & marketing milestones' },
  { type: 'song_info_sheet', label: 'Song & Music Release Info Sheet', shortDesc: 'BPM, key, DSP pitch synopsis & release IDs' },
  { type: 'tracklist_credits', label: 'Tracklist & Credit Sheet', shortDesc: 'Track sequence, ISRC, producer & writers' },
  { type: 'music_production_brief', label: 'Music Production & Recording Brief', shortDesc: 'Sonic references, stem specs & studio plan' },
  { type: 'distribution_info_sheet', label: 'Distribution Information Sheet', shortDesc: 'DSP ingestion specs, territory & P/C check' },
  { type: 'split_sheet', label: 'Songwriter & Producer Split Sheet', shortDesc: '100% publishing & composer allocation memo' },
  { type: 'collaboration_agreement_memo', label: 'Collaboration Agreement Memo', shortDesc: 'Feature billing, master points & deal summary' },
  { type: 'producer_agreement_memo', label: 'Producer Engagement Memo', shortDesc: 'Beat fee & master points record' },
  { type: 'music_licensing_memo', label: 'Music Sync & Licensing Memo', shortDesc: 'Sync usage scope, territory & term summary' },
  { type: 'video_release_memo', label: 'Video Likeness & Location Release', shortDesc: 'Broadcast & music video clearance' },
  { type: 'master_authorization', label: 'Master Release Authorization', shortDesc: 'DSP distribution & release sign-off' },
  { type: 'artist_onboarding', label: 'Artist Legal & PRO Intake', shortDesc: 'Legal entity, PRO/IPI & SoundExchange dossier' },
  { type: 'client_project_brief', label: 'Artist Creative Production Brief', shortDesc: 'Artwork, video & campaign scope brief' },
  { type: 'album_budget', label: 'Release Budget Sheet', shortDesc: 'Recording, mixing, artwork & promo cost plan' },
  { type: 'asset_handover', label: 'Master & Stem Handover', shortDesc: 'Custody log for WAV stems and master files' },
  { type: 'official_letter', label: 'Official Artist Correspondence', shortDesc: 'General representation & press correspondence' },
];

export const BRAND_DOCUMENT_TYPE_OPTIONS: Array<{
  type: DocumentType;
  label: string;
  shortDesc: string;
}> = [
  { type: 'brand_guideline', label: 'Brand Guidelines & Visual Book', shortDesc: 'Logo clear-space, color & typography standards' },
  { type: 'logo_usage_guide', label: 'Logo Usage & Co-Branding Guide', shortDesc: 'Mark placement, sizing & contrast rules' },
  { type: 'typography_guide', label: 'Typography & Color System Spec', shortDesc: 'Type scale, HEX/RGB/CMYK & visual standards' },
  { type: 'company_profile', label: 'Executive Company Profile', shortDesc: 'Brand overview, capability brief & mission' },
  { type: 'pitch_deck', label: 'Investor & Partnership Pitch Deck', shortDesc: '16:9 presentation storytelling & traction slides' },
  { type: 'client_onboarding_kit', label: 'Client Welcome & Onboarding Packet', shortDesc: 'Kickoff roadmap, SLA windows & portal guide' },
  { type: 'nda_template', label: 'Mutual NDA Memorandum Template', shortDesc: 'Confidentiality brief with legal review notice' },
  { type: 'official_letter', label: 'Official Business Letter', shortDesc: 'Formal partner & executive correspondence' },
  { type: 'letterhead', label: 'Brand Letterhead Template', shortDesc: 'Stationery copy & formal dispatch layout' },
  { type: 'business_report', label: 'Marketing & Campaign Report', shortDesc: 'Executive performance & creative summary' },
  { type: 'campaign_brief', label: 'Multi-Channel Campaign Brief', shortDesc: 'Target persona, messaging & channel deliverables' },
  { type: 'brochure_catalogue', label: 'Brochure & Product Catalogue', shortDesc: 'Tri-fold brochure, SKU sheet & lookbook spreads' },
  { type: 'price_list', label: 'Price List, Menu & Rate Card', shortDesc: 'Hospitality menu, service menu or commercial rates' },
  { type: 'staff_id_accreditation', label: 'Staff ID Cards & Event Credentials', shortDesc: 'Creative product badges & VIP passes for Brands' },
  { type: 'packaging_spec', label: 'Packaging, Signage & Print Preflight', shortDesc: 'Dielines, substrates, CMYK & signage specs' },
  { type: 'asset_handover', label: 'Asset Handover Certificate', shortDesc: 'Delivery sign-off for files & brand kits' },
  { type: 'meeting_agenda', label: 'Meeting Agenda', shortDesc: 'Structured stakeholder or creative call agenda' },
  { type: 'meeting_minutes', label: 'Meeting Minutes', shortDesc: 'Decisions & action items log' },
  { type: 'internal_memo', label: 'Internal Brand Memo', shortDesc: 'Team alignment & operational note' },
  { type: 'business_card', label: 'Business Card Record', shortDesc: 'Saved executive print/digital card brief' },
  { type: 'business_card_stationery', label: 'Stationery & Card Bundle', shortDesc: 'Full business card, letterhead & signature brief' },
  { type: 'email_signature', label: 'Email Signature Spec', shortDesc: 'Saved HTML signature specification' },
];

export const LEGAL_REVIEW_DOCUMENT_TYPES = new Set<string>([
  'split_sheet',
  'collaboration_agreement_memo',
  'producer_agreement_memo',
  'music_licensing_memo',
  'video_release_memo',
  'master_authorization',
  'nda_template',
  'service_agreement_memo',
]);

export function requiresLegalDisclaimer(docType: unknown): boolean {
  if (typeof docType !== 'string') return false;
  return LEGAL_REVIEW_DOCUMENT_TYPES.has(docType.trim().toLowerCase());
}

export function isCommercialDocumentType(rawType: unknown): boolean {
  if (typeof rawType !== 'string') return false;
  const normalized = rawType.trim().toLowerCase();
  return (COMMERCIAL_DOCUMENT_TYPES as readonly string[]).includes(normalized);
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  GBP: '£',
  EUR: '€',
  NGN: '₦',
  CAD: 'CA$',
};

export function formatMoney(amount: number, currency: string = 'USD'): string {
  const safeCurrency = COMMERCIAL_CURRENCIES.includes(currency as CommercialCurrency)
    ? currency
    : 'USD';
  const symbol = CURRENCY_SYMBOLS[safeCurrency] || `${safeCurrency} `;
  const val = roundMoney(Number.isFinite(amount) ? amount : 0);
  return `${symbol}${val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateCommercialTotals(params: {
  items: DocumentItem[];
  taxRate?: number;
  discountAmount?: number;
}): {
  items: Array<{ description: string; quantity: number; unitPrice: number; total: number }>;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
} {
  const normalizedItems = (params.items || []).map(item => {
    const quantity = Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0
      ? Number(item.quantity)
      : 1;
    const unitPrice = Number.isFinite(Number(item.unitPrice)) && Number(item.unitPrice) >= 0
      ? roundMoney(Number(item.unitPrice))
      : 0;
    const total = roundMoney(quantity * unitPrice);
    return {
      description: String(item.description || '').trim(),
      quantity,
      unitPrice,
      total,
    };
  });

  const subtotal = roundMoney(normalizedItems.reduce((sum, item) => sum + item.total, 0));
  const rawTaxRate = Number(params.taxRate ?? 0);
  const taxRate = Number.isFinite(rawTaxRate) && rawTaxRate >= 0 ? Math.min(100, rawTaxRate) : 0;
  const rawDiscount = Number(params.discountAmount ?? 0);
  const discountAmount = Number.isFinite(rawDiscount) && rawDiscount >= 0
    ? Math.min(subtotal, roundMoney(rawDiscount))
    : 0;
  const taxableBase = Math.max(0, roundMoney(subtotal - discountAmount));
  const taxAmount = roundMoney((taxableBase * taxRate) / 100);
  const totalAmount = Math.max(0, roundMoney(taxableBase + taxAmount));

  return {
    items: normalizedItems,
    subtotal,
    taxRate,
    taxAmount,
    discountAmount,
    totalAmount,
  };
}

export function deriveClientInvoiceStatus(
  invoice: Pick<InvoiceRecord, 'status' | 'totalAmount' | 'totalPaid' | 'dueDate'>,
  todayIso: string = new Date().toISOString().slice(0, 10),
): InvoiceStatus {
  if (invoice.status === 'Void') return 'Void';
  if (invoice.status === 'Draft') return 'Draft';
  const totalAmount = roundMoney(invoice.totalAmount || 0);
  const totalPaid = roundMoney(invoice.totalPaid || 0);
  const balance = roundMoney(totalAmount - totalPaid);
  if (balance <= 0.005 && totalAmount > 0) return 'Paid';
  if (totalPaid > 0 && balance > 0.005) {
    if (invoice.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(invoice.dueDate) && invoice.dueDate < todayIso) {
      return 'Overdue';
    }
    return 'Partially Paid';
  }
  if (invoice.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(invoice.dueDate) && invoice.dueDate < todayIso) {
    return 'Overdue';
  }
  return invoice.status || 'Issued';
}

export function isLegacyCommercialWorkspaceDoc(doc: Pick<CorporateDocument, 'type' | 'issuedByAdmin'>): boolean {
  return doc.issuedByAdmin === true || isCommercialDocumentType(doc.type);
}

export function validateSplitContributorsTotal(contributors: Array<{ percent: number }>): {
  total: number;
  isValid: boolean;
} {
  const total = roundMoney(
    contributors.reduce((sum, entry) => sum + (Number.isFinite(entry.percent) ? entry.percent : 0), 0),
  );
  return {
    total,
    isValid: Math.abs(total - 100) < 0.01,
  };
}
