/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Centralized Industry & Specialization Taxonomy
 * Preserves canonical 2-type architecture ('Artist' | 'Brand').
 */

import type {
  ArtistWorkspaceProfile,
  BrandWorkspaceProfile,
  IndustryTaxonomyConfig,
  Workspace,
} from '../types';
import type { CreativeProduct } from '../types/creativeProduct';

// ============================================================================
// Artist Specialization Taxonomy (Gospel/Worship lives cleanly inside Artist)
// ============================================================================

export const ARTIST_GENRES = [
  'Afrobeats',
  'Gospel / Worship',
  'Hip-Hop / Rap',
  'R&B / Soul',
  'Pop',
  'Amapiano',
  'Electronic / Dance',
  'Rock / Alternative',
  'Jazz / Instrumental',
  'Classical / Choral',
  'Podcast / Spoken Word',
  'Other',
] as const;

export type ArtistGenre = (typeof ARTIST_GENRES)[number];

export const ARTIST_CREATIVE_ROLES = [
  'Recording Artist',
  'Singer-Songwriter',
  'Gospel Minister / Worship Leader',
  'Choir / Ensemble',
  'Music Producer / Beatmaker',
  'DJ',
  'Live Band / Group',
  'Performing / Touring Artist',
] as const;

export type ArtistCreativeRole = (typeof ARTIST_CREATIVE_ROLES)[number];

export const ARTIST_CAREER_STAGES = [
  'Emerging / Debut Artist',
  'Independent Releasing Artist',
  'Active Touring / Ministry Schedule',
  'Catalog / Established Artist',
  'Producer / Collective / Imprint',
] as const;

export const ARTIST_RELEASE_FORMATS = [
  'Single',
  'EP',
  'Album',
  'Live Recording / Worship Session',
  'Acoustic / Remix',
  'Music Video / Visualizer',
] as const;

export const ARTIST_PLATFORMS = [
  'Spotify',
  'Apple Music',
  'YouTube & YouTube Music',
  'Audiomack',
  'Boomplay',
  'Instagram Reels',
  'TikTok',
  'Church & Ministry Broadcast',
] as const;

export const ARTIST_CREATIVE_GOALS = [
  'Upcoming Single / EP Release',
  'Visual Rebrand & EPK Refresh',
  'Consistent Weekly Content & Reels',
  'Worship Night / Concert / Tour Promotion',
  'Streaming Editorial Pitching',
  'Merchandise & Physical Releases',
] as const;

// ============================================================================
// Brand Specialization Taxonomy (14 Verticals including Churches & Ministries)
// ============================================================================

export const BRAND_INDUSTRY_VERTICALS = [
  'Churches & Ministries',
  'Fashion',
  'Food & Restaurants',
  'Beauty',
  'Real Estate',
  'Retail & E-commerce',
  'Entertainment',
  'Events & Hospitality',
  'Corporate & Professional Services',
  'Technology & Startups',
  'Education',
  'Wellness & Lifestyle',
  'NGOs & Community',
  'Other',
] as const;

export type BrandIndustryVertical = (typeof BRAND_INDUSTRY_VERTICALS)[number];

export const BRAND_BUSINESS_TYPES = [
  'Studio / Boutique Brand',
  'Church / Faith Organization',
  'Restaurant / Hospitality Venue',
  'Retail / E-Commerce Storefront',
  'Real Estate Brokerage / Developer',
  'Corporate / Consulting Firm',
  'Technology / SaaS Company',
  'School / Academy / Training Institute',
  'Events / Entertainment Promoter',
  'Nonprofit / Foundation / Community',
  'Creative Agency / Collective',
] as const;

export const BRAND_STAGES = [
  'New Launch / Pre-Launch',
  'Growing Local / Regional Brand',
  'Scaling Multi-Channel Brand',
  'Established Organization / Rebrand',
] as const;

export const BRAND_PLATFORMS = [
  'Instagram',
  'LinkedIn',
  'TikTok / Reels',
  'Web & E-Commerce',
  'Print & Physical Collateral',
  'Email & Newsletter',
  'Church Screens / Projection (16:9)',
  'YouTube / Livestream',
] as const;

export const BRAND_CREATIVE_GOALS = [
  'Full Visual Identity & Logo System',
  'Weekly Social & Campaign Creative',
  'Service / Event / Launch Promotions',
  'Menus, Catalogues & Lookbooks',
  'Investor Decks & Corporate Collateral',
  'Seasonal Drops & Product Packaging',
] as const;

export const DEFAULT_INDUSTRY_TAXONOMY_CONFIG: IndustryTaxonomyConfig = {
  customArtistGenres: [],
  customArtistRoles: [],
  customBrandVerticals: [],
  verticalOverrides: {},
};

export function mergeIndustryTaxonomyConfig(raw?: Partial<IndustryTaxonomyConfig> | null): IndustryTaxonomyConfig {
  return {
    customArtistGenres: Array.isArray(raw?.customArtistGenres)
      ? raw.customArtistGenres.map(s => String(s).trim()).filter(Boolean)
      : [],
    customArtistRoles: Array.isArray(raw?.customArtistRoles)
      ? raw.customArtistRoles.map(s => String(s).trim()).filter(Boolean)
      : [],
    customBrandVerticals: Array.isArray(raw?.customBrandVerticals)
      ? raw.customBrandVerticals.map(s => String(s).trim()).filter(Boolean)
      : [],
    verticalOverrides:
      raw?.verticalOverrides && typeof raw.verticalOverrides === 'object'
        ? raw.verticalOverrides
        : {},
    updatedAt: raw?.updatedAt,
    updatedByUid: raw?.updatedByUid,
  };
}

// ============================================================================
// Vertical Metadata & Guidance
// ============================================================================

export interface VerticalMetadata {
  label: string;
  department: 'Artist' | 'Brand';
  tagline: string;
  recommendedCategories: string[];
  conciergeCoachingHint: string;
  keywords: string[];
}

export const BRAND_VERTICAL_METADATA: Record<BrandIndustryVertical, VerticalMetadata> = {
  'Churches & Ministries': {
    label: 'Churches & Ministries',
    department: 'Brand',
    tagline: 'Sunday service series, revival flyers, sermon projection slides, youth/women/men ministry & livestream graphics.',
    recommendedCategories: ['Flyers & Posters', 'Social Media Designs', 'Brand Identity', 'Motion Graphics'],
    conciergeCoachingHint:
      'Focus on Sunday service visuals, sermon series identity, 16:9 stage projection slides, revival/crusade flyers, guest minister cards, fellowship announcements, giving/tithe graphics, and weekly ministry recaps.',
    keywords: ['church', 'ministry', 'gospel', 'sermon', 'sunday', 'service', 'revival', 'pastor', 'conference', 'fellowship', 'worship', 'prayer', 'crusade', 'choir', 'parish', 'chapel'],
  },
  Fashion: {
    label: 'Fashion',
    department: 'Brand',
    tagline: 'Lookbooks, seasonal drop campaigns, atelier typography, swing tags & e-commerce editorial grids.',
    recommendedCategories: ['Brand Identity', 'Social Media Designs', 'Flyers & Posters'],
    conciergeCoachingHint:
      'Prioritize seasonal lookbooks, collection drop countdowns, garment hangtags/packaging, editorial 4:5 Instagram grids, and wholesale line sheets.',
    keywords: ['fashion', 'apparel', 'clothing', 'atelier', 'lookbook', 'streetwear', 'couture', 'drop', 'tailor', 'garment', 'boutique'],
  },
  'Food & Restaurants': {
    label: 'Food & Restaurants',
    department: 'Brand',
    tagline: 'Tactile print & QR menus, chef specials, table tents, delivery packaging & dining promos.',
    recommendedCategories: ['Flyers & Posters', 'Social Media Designs', 'Packaging Design'],
    conciergeCoachingHint:
      'Emphasize dine-in & QR menu systems, chef specials posters, table tents, takeaway packaging/stickers, and weekend brunch/event promos.',
    keywords: ['restaurant', 'food', 'dining', 'cafe', 'coffee', 'bakery', 'bistro', 'bar', 'kitchen', 'menu', 'catering', 'grill', 'chef'],
  },
  Beauty: {
    label: 'Beauty',
    department: 'Brand',
    tagline: 'Skincare packaging, treatment menus, booking rate cards, before/after reels & salon promos.',
    recommendedCategories: ['Brand Identity', 'Social Media Designs', 'Packaging Design'],
    conciergeCoachingHint:
      'Focus on clean treatment price lists, booking/appointment reminders, product launch packaging, skincare regimen carousels, and glowing testimonial frames.',
    keywords: ['beauty', 'skincare', 'salon', 'spa', 'cosmetic', 'makeup', 'hair', 'lashes', 'aesthetic', 'grooming', 'fragrance'],
  },
  'Real Estate': {
    label: 'Real Estate',
    department: 'Brand',
    tagline: 'Luxury property brochures, open house flyers, developer investor decks & architectural listing templates.',
    recommendedCategories: ['Other Creative Work', 'Flyers & Posters', 'Social Media Designs'],
    conciergeCoachingHint:
      'Prioritize luxury property dossiers, open house signage, Just Listed / Sold social templates, architectural development pitch decks, and neighborhood guides.',
    keywords: ['real estate', 'property', 'architecture', 'estate', 'homes', 'realtor', 'brokerage', 'development', 'apartment', 'villa', 'interior', 'housing'],
  },
  'Retail & E-commerce': {
    label: 'Retail & E-commerce',
    department: 'Brand',
    tagline: 'Product catalogues, flash sale creative, paid social ad kits, unboxing cards & marketplace banners.',
    recommendedCategories: ['Social Media Designs', 'Other Creative Work', 'Packaging Design'],
    conciergeCoachingHint:
      'Highlight high-converting product carousels, seasonal flash-sale kits, hero storefront banners, thank-you unboxing inserts, and digital catalogue PDFs.',
    keywords: ['retail', 'e-commerce', 'ecommerce', 'shop', 'store', 'merch', 'unboxing', 'catalogue', 'product', 'marketplace', 'sale'],
  },
  Entertainment: {
    label: 'Entertainment',
    department: 'Brand',
    tagline: 'Festival lineups, media networks, podcast show kits, premiere posters & ticketed showcase branding.',
    recommendedCategories: ['Flyers & Posters', 'Social Media Designs', 'Motion Graphics'],
    conciergeCoachingHint:
      'Emphasize key art posters, lineup reveal graphics, ticket tier stories, stage LED backdrops, and show recaps.',
    keywords: ['entertainment', 'media', 'festival', 'concert', 'cinema', 'podcast', 'tv', 'comedy', 'club', 'promoter', 'nightlife', 'label'],
  },
  'Events & Hospitality': {
    label: 'Events & Hospitality',
    department: 'Brand',
    tagline: 'Conference branding, hotel welcome dossiers, VIP passes, stage signage & gala invitations.',
    recommendedCategories: ['Flyers & Posters', 'Brand Identity', 'Other Creative Work'],
    conciergeCoachingHint:
      'Focus on event identity lockups, VIP/speaker announcement cards, digital invitations, wayfinding banners, stage screens, and hospitality guest directories.',
    keywords: ['event', 'hospitality', 'hotel', 'resort', 'conference', 'summit', 'gala', 'wedding', 'lounge', 'venue', 'retreat'],
  },
  'Corporate & Professional Services': {
    label: 'Corporate & Professional Services',
    department: 'Brand',
    tagline: 'Company profiles, commercial proposals, executive pitch decks, stationery & annual reports.',
    recommendedCategories: ['Other Creative Work', 'Brand Identity', 'Business Cards'],
    conciergeCoachingHint:
      'Prioritize authoritative company profiles, commercial proposal/quotation systems, executive keynote decks, business cards/letterheads, and capability statements.',
    keywords: ['corporate', 'professional', 'consulting', 'legal', 'finance', 'accounting', 'agency', 'b2b', 'advisory', 'enterprise', 'firm'],
  },
  'Technology & Startups': {
    label: 'Technology & Startups',
    department: 'Brand',
    tagline: 'Seed/Series pitch decks, SaaS launch graphics, UI announcement cards, product hunt & dev visuals.',
    recommendedCategories: ['Brand Identity', 'Other Creative Work', 'Social Media Designs'],
    conciergeCoachingHint:
      'Focus on crisp investor pitch decks, product/feature release visuals, SaaS LinkedIn carousels, dark-mode UI showcase frames, and founder brand identity.',
    keywords: ['tech', 'technology', 'startup', 'saas', 'software', 'ai', 'app', 'fintech', 'cloud', 'platform', 'digital', 'product'],
  },
  Education: {
    label: 'Education',
    department: 'Brand',
    tagline: 'Admissions campaigns, academy prospectuses, course launch kits, certificates & alumni event flyers.',
    recommendedCategories: ['Other Creative Work', 'Flyers & Posters', 'Social Media Designs'],
    conciergeCoachingHint:
      'Prioritize enrollment/admissions posters, academic prospectuses, course curriculum guides, student orientation packs, and graduation/workshop certificates.',
    keywords: ['education', 'school', 'academy', 'university', 'college', 'course', 'cohort', 'training', 'workshop', 'coaching', 'edtech', 'tuition'],
  },
  'Wellness & Lifestyle': {
    label: 'Wellness & Lifestyle',
    department: 'Brand',
    tagline: 'Studio schedules, holistic brand kits, retreat flyers, class passes & calm editorial social systems.',
    recommendedCategories: ['Brand Identity', 'Social Media Designs', 'Flyers & Posters'],
    conciergeCoachingHint:
      'Focus on weekly class schedules, studio membership visuals, wellness retreat invitations, calm editorial carousels, and clean packaging.',
    keywords: ['wellness', 'lifestyle', 'fitness', 'pilates', 'yoga', 'gym', 'health', 'clinic', 'mindfulness', 'nutrition', 'holistic'],
  },
  'NGOs & Community': {
    label: 'NGOs & Community',
    department: 'Brand',
    tagline: 'Impact reports, donor pitch decks, community outreach flyers, volunteer drives & awareness campaigns.',
    recommendedCategories: ['Other Creative Work', 'Flyers & Posters', 'Social Media Designs'],
    conciergeCoachingHint:
      'Emphasize annual impact reports, donor/grant proposal decks, outreach & fundraising campaign flyers, volunteer onboarding guides, and storytelling carousels.',
    keywords: ['ngo', 'nonprofit', 'charity', 'community', 'foundation', 'outreach', 'impact', 'volunteer', 'donation', 'civic', 'advocacy'],
  },
  Other: {
    label: 'Other',
    department: 'Brand',
    tagline: 'Versatile multi-sector brand identity, social campaigns, and bespoke business collateral.',
    recommendedCategories: ['Brand Identity', 'Social Media Designs', 'Other Creative Work'],
    conciergeCoachingHint:
      'Assess brand clarity, core visual identity tokens, customer-facing flyers/decks, and high-trust business documentation.',
    keywords: ['brand', 'business', 'studio', 'custom', 'service'],
  },
};

export const ARTIST_GENRE_KEYWORDS: Record<ArtistGenre, string[]> = {
  Afrobeats: ['afrobeats', 'afropop', 'afro-fusion', 'afroswing', 'lagos', 'alté'],
  'Gospel / Worship': ['gospel', 'worship', 'christian', 'ministry', 'praise', 'choir', 'hymn', 'devotional', 'church', 'sacred', 'ministration', 'live recording'],
  'Hip-Hop / Rap': ['hip-hop', 'hip hop', 'rap', 'trap', 'drill', 'boom bap', 'mc', 'cypher', 'mixtape'],
  'R&B / Soul': ['r&b', 'rnb', 'soul', 'neo-soul', 'ballad', 'vocals', 'slow jam'],
  Pop: ['pop', 'synthpop', 'mainstream', 'chart', 'radio', 'hook'],
  Amapiano: ['amapiano', 'log drum', 'south african', 'groove', 'club', 'dj set'],
  'Electronic / Dance': ['electronic', 'house', 'techno', 'edm', 'dance', 'club', 'dj', 'mix'],
  'Rock / Alternative': ['rock', 'alt', 'indie', 'band', 'guitar', 'punk', 'grunge'],
  'Jazz / Instrumental': ['jazz', 'instrumental', 'acoustic', 'sax', 'fusion', 'quartet'],
  'Classical / Choral': ['classical', 'choral', 'orchestral', 'symphony', 'choir', 'chamber'],
  'Podcast / Spoken Word': ['podcast', 'spoken word', 'poetry', 'audio show', 'talk', 'interview'],
  Other: ['music', 'artist', 'release', 'single', 'ep', 'album'],
};

// ============================================================================
// Backward-Compatible Normalization Helpers
// ============================================================================

const LEGACY_BRAND_INDUSTRY_MAP: Array<[RegExp, BrandIndustryVertical]> = [
  [/church|ministr|parish|chapel|faith|christian center/i, 'Churches & Ministries'],
  [/fashion|apparel|clothing|couture|streetwear|wear/i, 'Fashion'],
  [/restaurant|food|dining|cafe|bakery|catering|kitchen|bar\b/i, 'Food & Restaurants'],
  [/beauty|skincare|salon|spa|cosmetic|hair|makeup/i, 'Beauty'],
  [/real estate|property|architecture|estate|realtor|housing/i, 'Real Estate'],
  [/retail|e-?commerce|shop|store|merch/i, 'Retail & E-commerce'],
  [/entertainment|media|cinema|film|label|comedy/i, 'Entertainment'],
  [/event|hospitality|hotel|conference|venue|wedding|gala/i, 'Events & Hospitality'],
  [/corporate|professional|consult|legal|finance|accounting|b2b|agency/i, 'Corporate & Professional Services'],
  [/tech|saas|software|startup|fintech|ai\b|digital platform/i, 'Technology & Startups'],
  [/education|school|academy|university|edtech|course|training/i, 'Education'],
  [/wellness|lifestyle|health|fitness|pilates|yoga|clinic/i, 'Wellness & Lifestyle'],
  [/ngo|non-?profit|charity|community|foundation|outreach/i, 'NGOs & Community'],
];

export function normalizeBrandIndustryVertical(raw?: string | null): BrandIndustryVertical {
  const val = (raw || '').trim();
  if (!val) return 'Other';
  const exact = BRAND_INDUSTRY_VERTICALS.find(v => v.toLowerCase() === val.toLowerCase());
  if (exact) return exact;
  for (const [pattern, vertical] of LEGACY_BRAND_INDUSTRY_MAP) {
    if (pattern.test(val)) return vertical;
  }
  return 'Other';
}

const LEGACY_ARTIST_GENRE_MAP: Array<[RegExp, ArtistGenre]> = [
  [/gospel|worship|christian|praise|hymn|sacred/i, 'Gospel / Worship'],
  [/afrobeat|afropop|afro\b/i, 'Afrobeats'],
  [/hip[- ]?hop|rap|trap|drill/i, 'Hip-Hop / Rap'],
  [/r&b|rnb|soul/i, 'R&B / Soul'],
  [/amapiano/i, 'Amapiano'],
  [/electronic|edm|house|techno|dance|trance/i, 'Electronic / Dance'],
  [/rock|alt|indie|metal|punk/i, 'Rock / Alternative'],
  [/jazz|instrumental|blues|lofi/i, 'Jazz / Instrumental'],
  [/classical|choral|choir|orchestra/i, 'Classical / Choral'],
  [/podcast|spoken/i, 'Podcast / Spoken Word'],
  [/pop/i, 'Pop'],
];

export function normalizeArtistGenre(raw?: string | null): ArtistGenre {
  const val = (raw || '').trim();
  if (!val) return 'Other';
  const exact = ARTIST_GENRES.find(g => g.toLowerCase() === val.toLowerCase());
  if (exact) return exact;
  for (const [pattern, genre] of LEGACY_ARTIST_GENRE_MAP) {
    if (pattern.test(val)) return genre;
  }
  return 'Other';
}

export function isGospelOrWorshipArtist(profile?: Partial<ArtistWorkspaceProfile> | null): boolean {
  if (!profile) return false;
  const hay = [
    profile.genre,
    ...(profile.secondaryGenres || []),
    profile.primaryRole,
    ...(profile.creativeRoles || []),
    profile.ministryAffiliation,
    profile.worshipStyle,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return /gospel|worship|ministry|choir|praise|christian|church/.test(hay);
}

export function getWorkspaceSpecializationSummary(params: {
  isArtist: boolean;
  workspace?: Pick<Workspace, 'artistProfile' | 'brandProfile' | 'type' | 'name'> | null;
}): {
  primaryLabel: string;
  secondaryLabels: string[];
  roleOrTypeLabel: string;
  stageLabel: string;
  platforms: string[];
  goals: string[];
  isGospelArtist: boolean;
  isChurchBrand: boolean;
  allTagsLower: string[];
} {
  const { isArtist, workspace } = params;
  if (isArtist) {
    const ap = workspace?.artistProfile;
    const rawPrimary = (ap?.genre || '').trim();
    const primaryLabel = rawPrimary ? normalizeArtistGenre(rawPrimary) : '';
    const displayPrimary =
      rawPrimary && primaryLabel === 'Other' && rawPrimary.toLowerCase() !== 'other'
        ? rawPrimary
        : primaryLabel || 'Recording Artist';
    const secondaryLabels = Array.from(new Set((ap?.secondaryGenres || []).map(s => s.trim()).filter(Boolean)));
    const roles = Array.from(new Set([ap?.primaryRole, ...(ap?.creativeRoles || [])].map(s => (s || '').trim()).filter(Boolean)));
    const isGospelArtist = isGospelOrWorshipArtist(ap);
    const platforms = (ap?.targetPlatforms || []).filter(Boolean);
    const goals = (ap?.creativeGoals || []).filter(Boolean);
    return {
      primaryLabel: displayPrimary,
      secondaryLabels,
      roleOrTypeLabel: roles[0] || '',
      stageLabel: (ap?.careerStage || '').trim(),
      platforms,
      goals,
      isGospelArtist,
      isChurchBrand: false,
      allTagsLower: Array.from(
        new Set([rawPrimary, displayPrimary, ...secondaryLabels, ...roles, ap?.worshipStyle || '', ap?.ministryAffiliation || '']
          .map(v => v.trim().toLowerCase())
          .filter(Boolean)),
      ),
    };
  }

  const bp = workspace?.brandProfile;
  const rawPrimary = (bp?.businessCategory || bp?.industry || '').trim();
  const normalizedVertical = rawPrimary ? normalizeBrandIndustryVertical(rawPrimary) : 'Other';
  const displayPrimary =
    rawPrimary && normalizedVertical !== 'Other'
      ? normalizedVertical
      : rawPrimary || 'Commercial Brand';
  const secondaryLabels = Array.from(
    new Set(
      [
        ...(bp?.secondaryIndustries || []),
        bp?.industry && bp.industry !== bp.businessCategory ? bp.industry : '',
      ]
        .map(s => (s || '').trim())
        .filter(Boolean),
    ),
  );
  const isChurchBrand = normalizedVertical === 'Churches & Ministries';
  const platforms = (bp?.primaryPlatforms || []).filter(Boolean);
  const goals = (bp?.creativeGoals || []).filter(Boolean);

  return {
    primaryLabel: displayPrimary,
    secondaryLabels,
    roleOrTypeLabel: (bp?.businessType || '').trim(),
    stageLabel: (bp?.businessStage || '').trim(),
    platforms,
    goals,
    isGospelArtist: false,
    isChurchBrand,
    allTagsLower: Array.from(
      new Set([rawPrimary, normalizedVertical, displayPrimary, ...secondaryLabels, bp?.businessType || '']
        .map(v => v.trim().toLowerCase())
        .filter(Boolean)),
    ),
  };
}

// ============================================================================
// Multi-Factor Specialization Scoring for Creative Hub & Concierge
// ============================================================================

export function scoreProductForWorkspaceProfile(params: {
  product: Pick<
    CreativeProduct,
    | 'title'
    | 'summary'
    | 'description'
    | 'category'
    | 'subcategory'
    | 'industryTag'
    | 'industryTags'
    | 'artistGenres'
    | 'artistRoles'
    | 'specializations'
    | 'platforms'
    | 'collectionTags'
    | 'audience'
    | 'featured'
  >;
  isArtist: boolean;
  primarySpecialization?: string;
  secondarySpecializations?: string[];
  roles?: string[];
  platforms?: string[];
}): number {
  const {
    product,
    isArtist,
    primarySpecialization = '',
    secondarySpecializations = [],
    roles = [],
    platforms = [],
  } = params;

  const aud = typeof product.audience === 'string' ? product.audience.trim() : '';
  if (!aud) return 0;
  if (aud !== 'Shared') {
    if (isArtist && aud !== 'Artist') return 0;
    if (!isArtist && aud === 'Artist') return 0;
    if (!isArtist && aud !== 'Brand' && aud !== 'Business' && aud !== 'Brand & Business') return 0;
  }

  const primary = primarySpecialization.trim().toLowerCase();
  const secondarySet = secondarySpecializations.map(s => s.trim().toLowerCase()).filter(Boolean);
  const roleSet = roles.map(r => r.trim().toLowerCase()).filter(Boolean);
  const platformSet = platforms.map(p => p.trim().toLowerCase()).filter(Boolean);

  if (!primary && secondarySet.length === 0 && roleSet.length === 0) return 0;

  let score = 0;

  const productIndustries = [
    product.industryTag || '',
    ...(product.industryTags || []),
    ...(product.specializations || []),
  ]
    .map(v => v.trim().toLowerCase())
    .filter(Boolean);

  const productGenres = (product.artistGenres || []).map(v => v.trim().toLowerCase()).filter(Boolean);
  const productRoles = (product.artistRoles || []).map(v => v.trim().toLowerCase()).filter(Boolean);
  const productPlatforms = (product.platforms || []).map(v => v.trim().toLowerCase()).filter(Boolean);
  const hay = `${product.title} ${product.summary} ${product.description || ''} ${product.subcategory || ''} ${product.category} ${productIndustries.join(' ')} ${productGenres.join(' ')} ${productRoles.join(' ')}`.toLowerCase();

  if (isArtist) {
    const normalizedPrimary = primary ? normalizeArtistGenre(primary).toLowerCase() : '';
    if (
      (primary && productGenres.some(g => g === primary || g.includes(primary) || primary.includes(g))) ||
      (normalizedPrimary && normalizedPrimary !== 'other' && productGenres.some(g => g === normalizedPrimary))
    ) {
      score += 14;
    }
    for (const sec of secondarySet) {
      if (productGenres.some(g => g === sec || g.includes(sec))) score += 6;
    }
    for (const role of roleSet) {
      if (productRoles.some(r => r === role || r.includes(role) || role.includes(r))) score += 8;
    }
    if (normalizedPrimary && normalizedPrimary !== 'other') {
      const kws = ARTIST_GENRE_KEYWORDS[normalizeArtistGenre(primary)] || [];
      if (kws.some(k => hay.includes(k))) score += 7;
    }
    if (primary && hay.includes(primary)) score += 5;
  } else {
    const normalizedPrimary = primary ? normalizeBrandIndustryVertical(primary).toLowerCase() : '';
    if (
      (primary && productIndustries.some(t => t === primary || t.includes(primary) || primary.includes(t))) ||
      (normalizedPrimary &&
        normalizedPrimary !== 'other' &&
        productIndustries.some(t => t === normalizedPrimary || t.includes(normalizedPrimary)))
    ) {
      score += 14;
    }
    for (const sec of secondarySet) {
      if (productIndustries.some(t => t === sec || t.includes(sec))) score += 6;
    }
    if (normalizedPrimary && normalizedPrimary !== 'other') {
      const meta = BRAND_VERTICAL_METADATA[normalizeBrandIndustryVertical(primary)];
      if (meta && meta.keywords.some(k => hay.includes(k))) {
        score += 7;
      }
    }
    if (primary && hay.includes(primary)) score += 5;
  }

  for (const plat of platformSet) {
    if (productPlatforms.some(pp => pp.includes(plat) || plat.includes(pp))) {
      score += 2;
    }
  }

  if (product.audience === 'Shared' && score === 0) {
    score += 1;
  }

  return score;
}

// ============================================================================
// Dynamic Industry-Aware Creative Brief Schemas
// ============================================================================

export interface DynamicBriefFieldSpec {
  id: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  requiredHint?: string;
}

export interface DynamicBriefSchema {
  schemaId: string;
  title: string;
  subtitle: string;
  suggestedPlatforms: string[];
  suggestedDeliverables: string[];
  fields: DynamicBriefFieldSpec[];
}

export function getDynamicBriefSchema(params: {
  isArtist: boolean;
  category: string;
  primarySpecialization?: string;
  secondarySpecializations?: string[];
  roles?: string[];
}): DynamicBriefSchema {
  const { isArtist, category, primarySpecialization = '', secondarySpecializations = [], roles = [] } = params;
  const specHay = [primarySpecialization, ...secondarySpecializations, ...roles].join(' ').toLowerCase();
  const catLower = category.toLowerCase();

  if (isArtist) {
    const isGospel = /gospel|worship|choir|ministry|church|praise/.test(specHay);
    if (isGospel) {
      return {
        schemaId: 'artist-gospel-worship',
        title: 'Gospel & Worship Release / Ministration Details',
        subtitle: 'Tailored fields for Gospel artists, worship leaders, choirs, and live worship recordings.',
        suggestedPlatforms: [
          'Spotify Cover & Header (3000×3000 / 2660×1140)',
          'YouTube Music & Live Worship Video (1280×720)',
          'Church Stage / Projection (16:9)',
          'Instagram / TikTok Reels (9:16)',
        ],
        suggestedDeliverables: [
          '3000×3000 Worship Single / Album Cover',
          'YouTube Live Session Thumbnail & Lower-Thirds',
          'Scripture / Lyric Quote Cards (4:5 & 9:16)',
          'Ministration / Worship Night Flyer',
          'Choir / Ministry EPK Bio Sheet',
        ],
        fields: [
          {
            id: 'scriptureTheme',
            label: 'Scripture Reference or Song Theme',
            placeholder: 'e.g. Psalm 23 · Reverence, Breakthrough, Sunday Anthem',
            type: 'text',
          },
          {
            id: 'ministrationContext',
            label: 'Release / Ministration Context',
            placeholder: 'Live sanctuary recording, studio single, choir anniversary, tour night',
            type: 'text',
          },
          {
            id: 'featuredMinisters',
            label: 'Featured Worship Leaders / Choir / Church',
            placeholder: 'e.g. Grace Chapel Mass Choir, Minister Tolu',
            type: 'text',
          },
          {
            id: 'eventVenueDate',
            label: 'Live Recording / Ministration Date & Venue (if applicable)',
            placeholder: 'Date, city, sanctuary name, and service time',
            type: 'text',
          },
        ],
      };
    }

    if (catLower.includes('cover') || catLower.includes('streaming')) {
      return {
        schemaId: 'artist-release-artwork',
        title: 'Release Visual Direction & DSP Specs',
        subtitle: 'Precision music release brief aligned with Spotify, Apple Music, Audiomack & YouTube specs.',
        suggestedPlatforms: [
          'Spotify Canvas (1080×1920)',
          'Spotify Cover & Header (3000×3000 / 2660×1140)',
          'Apple Music Cover & Motion',
          'YouTube Music (1280×720 / 2560×1440)',
          'Audiomack & Boomplay',
        ],
        suggestedDeliverables: [
          '3000×3000 Master Cover Artwork',
          'Explicit & Clean Artwork Variants',
          'Spotify Canvas / 9:16 Loop',
          'Out-Now & Countdown Promo Pack',
        ],
        fields: [
          {
            id: 'sonicMood',
            label: 'Sonic Mood & Visual Aesthetic',
            placeholder: 'e.g. Late-night analog cinema, Afro-futuristic crimson studio, raw 35mm film',
            type: 'text',
          },
          {
            id: 'parentalAdvisory',
            label: 'Advisory / Edition Tag',
            type: 'select',
            options: ['Clean / Standard', 'Parental Advisory Required', 'Both Explicit & Clean'],
            placeholder: 'Select advisory version',
          },
          {
            id: 'creditsBilling',
            label: 'Cover Typography / Credits Billing',
            placeholder: 'Exact artist title, feature credit text, or tracklist lines on back cover',
            type: 'text',
          },
        ],
      };
    }

    return {
      schemaId: 'artist-promo-general',
      title: 'Artist Campaign & Rollout Context',
      subtitle: 'Capture sound identity, live dates, and promo priorities for our creative department.',
      suggestedPlatforms: [
        'Instagram / TikTok Reels (9:16)',
        'Spotify Cover & Header (3000×3000 / 2660×1140)',
        'YouTube Music (1280×720 / 2560×1440)',
      ],
      suggestedDeliverables: [
        'Artist EPK / Press Kit PDF',
        'Tour / Show Poster & Flyer',
        '9:16 Release Teaser Video / Motion',
        'Social Rollout Carousel Kit',
      ],
      fields: [
        {
          id: 'rolloutPhase',
          label: 'Rollout Phase',
          type: 'select',
          options: ['Pre-Release Tease', 'Release Week', 'Post-Release / Tour', 'Always-On Artist Brand'],
          placeholder: 'Select phase',
        },
        {
          id: 'keyHookLine',
          label: 'Key Headline, Lyric Hook, or Tour City Dates',
          placeholder: 'Highlight chorus lyrics, show cities, or press angle',
          type: 'textarea',
        },
      ],
    };
  }

  // Brand Industry Schemas
  const vertical = normalizeBrandIndustryVertical(primarySpecialization);

  if (vertical === 'Churches & Ministries') {
    return {
      schemaId: 'brand-church-ministry',
      title: 'Church & Ministry Production Brief',
      subtitle: 'Structured intake for Sunday services, revivals, conferences, youth/ministry announcements, and stage screens.',
      suggestedPlatforms: [
        'Sanctuary LED / Projection (16:9 1920×1080)',
        'Instagram & WhatsApp Vertical Flyer (9:16 / 4:5)',
        'A4 / A3 Print Bulletin & Banners',
        'YouTube Livestream Thumbnail (1280×720)',
      ],
      suggestedDeliverables: [
        'Main Event / Revival Flyer (Square + 9:16)',
        '16:9 Sanctuary Screen & Sermon Series Slide',
        'Pastor / Guest Minister Feature Cards',
        'Service Program Bulletin PDF',
        'Weekly Announcement Carousel',
      ],
      fields: [
        {
          id: 'serviceOrProgramName',
          label: 'Service, Conference, or Ministry Theme Name',
          placeholder: 'e.g. Dominion Revival Night 2026 / Youth Fire Conference',
          type: 'text',
        },
        {
          id: 'scriptureAnchor',
          label: 'Theme Scripture / Motto',
          placeholder: 'e.g. Isaiah 60:1 — Arise and Shine',
          type: 'text',
        },
        {
          id: 'ministersList',
          label: 'Host Pastor, Guest Speakers & Worship Ministers',
          placeholder: 'Names & titles as they must appear on artwork',
          type: 'text',
        },
        {
          id: 'serviceScheduleVenue',
          label: 'Service Dates, Times, Venue & Livestream Details',
          placeholder: 'Days, service hours, physical address, YouTube/Zoom stream details',
          type: 'textarea',
        },
      ],
    };
  }

  if (vertical === 'Food & Restaurants') {
    return {
      schemaId: 'brand-food-restaurant',
      title: 'Restaurant & Hospitality Specifications',
      subtitle: 'Menu sizing, dining formats, dish photography, and promotional offer details.',
      suggestedPlatforms: [
        'A4 / A3 Dine-In Print Menu (CMYK 300 DPI)',
        'QR Mobile Digital Menu PDF',
        'Instagram Feed & Story Promos',
        'Table Tent / Window Poster',
      ],
      suggestedDeliverables: [
        'Main Dine-In & QR Menu Layout',
        'Chef Specials / Weekend Promo Poster',
        'Packaging Stickers & Takeaway Sleeve',
        'Social Food Campaign Pack',
      ],
      fields: [
        {
          id: 'menuTypeFormat',
          label: 'Menu / Promo Type',
          type: 'select',
          options: ['Full Dine-In + QR Menu', 'Drinks / Cocktail Menu', 'Brunch / Weekend Special Flyer', 'Packaging & Takeaway Collateral'],
          placeholder: 'Select format',
        },
        {
          id: 'currencyAndPricing',
          label: 'Currency & Key Menu Items / Price List Copy',
          placeholder: 'Currency symbol, key dishes/prices, or dietary icons needed (Vegan, Halal, GF)',
          type: 'textarea',
        },
        {
          id: 'reservationQrDetails',
          label: 'Reservation / Delivery Links & Address',
          placeholder: 'QR destination URL, phone, dining hours',
          type: 'text',
        },
      ],
    };
  }

  if (vertical === 'Fashion') {
    return {
      schemaId: 'brand-fashion',
      title: 'Fashion Campaign & Lookbook Details',
      subtitle: 'Seasonality, SKU counts, editorial typography, and garment collateral specs.',
      suggestedPlatforms: [
        'Instagram 4:5 Editorial & 9:16 Stories',
        'A4 Digital / Print Lookbook PDF',
        'E-Commerce Hero & Collection Banners',
        'Print Hangtags & Garment Packaging',
      ],
      suggestedDeliverables: [
        'Collection Lookbook PDF & Line Sheet',
        'Drop Countdown & Launch Social Pack',
        'Garment Swing Tag / Tissue / Box Packaging',
      ],
      fields: [
        {
          id: 'collectionSeason',
          label: 'Collection Name & Season',
          placeholder: 'e.g. AW26 Obsidian Tailoring Capsule',
          type: 'text',
        },
        {
          id: 'skuCountSizing',
          label: 'Number of Looks / SKUs & Price Tier',
          placeholder: 'e.g. 14 looks, wholesale line sheet with sizing chart',
          type: 'text',
        },
        {
          id: 'dropDateAndChannel',
          label: 'Launch Date & Retail Channel',
          placeholder: 'Online store URL, pop-up venue, or VIP pre-order window',
          type: 'text',
        },
      ],
    };
  }

  if (vertical === 'Real Estate') {
    return {
      schemaId: 'brand-real-estate',
      title: 'Real Estate Property & Listing Specs',
      subtitle: 'Property location, unit metrics, architectural positioning, and investor deliverables.',
      suggestedPlatforms: [
        'A4 Property Brochure & Floorplan PDF',
        '16:9 Investor Pitch Deck',
        'Instagram & LinkedIn Property Carousels',
        'Site Board / Open House Print Signage',
      ],
      suggestedDeliverables: [
        'Luxury Property Brochure PDF',
        'Just Listed / Open House Social Suite',
        'Developer Investor Deck',
      ],
      fields: [
        {
          id: 'propertyTitleLocation',
          label: 'Property / Development Name & Neighborhood',
          placeholder: 'e.g. The Meridian Residences · Victoria Island / Mayfair',
          type: 'text',
        },
        {
          id: 'propertyMetrics',
          label: 'Unit Specs & Guide Price',
          placeholder: 'Bedrooms, sq ft / sqm, key amenities, starting price',
          type: 'text',
        },
        {
          id: 'agentContactDetails',
          label: 'Brokerage / Agent Viewing Contact',
          placeholder: 'Listing agent name, direct phone, viewing schedule',
          type: 'text',
        },
      ],
    };
  }

  if (vertical === 'Technology & Startups' || vertical === 'Corporate & Professional Services') {
    return {
      schemaId: 'brand-corporate-tech',
      title: `${vertical} Brief Details`,
      subtitle: 'Executive clarity, slide count, commercial audience, and conversion objective.',
      suggestedPlatforms: [
        '16:9 Investor / Executive Pitch Deck',
        'A4 Company Profile & Proposal PDF',
        'LinkedIn & X Executive Carousel',
        'Web & Product Hunt Launch Graphics',
      ],
      suggestedDeliverables: [
        'Master Presentation / Pitch Deck',
        'Company Profile / Capability PDF',
        'Commercial Proposal & Invoice Suite',
        'Product Launch Social Visuals',
      ],
      fields: [
        {
          id: 'targetAudienceIcp',
          label: 'Target Audience / ICP / Recipients',
          placeholder: 'e.g. Series A institutional investors, Enterprise procurement teams',
          type: 'text',
        },
        {
          id: 'slideOrPageCount',
          label: 'Estimated Page / Slide Count & Core Sections',
          placeholder: 'e.g. 14-slide pitch deck (Problem, Traction, Market, Pricing, Team)',
          type: 'text',
        },
        {
          id: 'keyMetricsAndCta',
          label: 'Key Metrics or Call-To-Action to Highlight',
          placeholder: 'ARR growth, client logos, demo booking URL',
          type: 'textarea',
        },
      ],
    };
  }

  if (vertical === 'Education' || vertical === 'NGOs & Community' || vertical === 'Wellness & Lifestyle' || vertical === 'Events & Hospitality') {
    return {
      schemaId: 'brand-programs-events',
      title: `${vertical} Program & Campaign Details`,
      subtitle: 'Capture program schedule, dates, registration path, and audience tone.',
      suggestedPlatforms: [
        'Instagram / LinkedIn / WhatsApp Flyers',
        'A4 Brochure / Impact Report PDF',
        '16:9 Stage / Presentation Slides',
        'Print Posters & Event Passes',
      ],
      suggestedDeliverables: [
        'Campaign / Program Hero Poster Pack',
        'Multi-Page Guide / Report PDF',
        'Speaker / Schedule / Testimonial Cards',
      ],
      fields: [
        {
          id: 'programTitle',
          label: 'Program, Cohort, Campaign, or Event Title',
          placeholder: 'Official campaign or intake name',
          type: 'text',
        },
        {
          id: 'datesAndVenue',
          label: 'Dates, Registration Deadline & Location / URL',
          placeholder: 'Cohort start date, ticket/enrollment link, or city venue',
          type: 'text',
        },
        {
          id: 'keyTakeaways',
          label: 'Core Highlights, Speakers, or Impact Numbers',
          placeholder: 'Key bullet points or statistics to feature in the design',
          type: 'textarea',
        },
      ],
    };
  }

  return {
    schemaId: 'brand-commercial-general',
    title: 'Brand & Campaign Brief Context',
    subtitle: 'Align typography, palette, target customer, and deliverable formats.',
    suggestedPlatforms: [
      'A4 / US Letter Print & Digital PDF',
      'Instagram & LinkedIn Feed / Carousel',
      'Corporate Web & Landing Banners',
      '16:9 Presentation / Pitch Deck',
    ],
    suggestedDeliverables: [
      'Primary & Secondary Logo Lockups (SVG/PDF)',
      'Social Campaign & Offer Visuals',
      'Company Profile / Brochure PDF',
      'Product Launch & Ad Banners',
    ],
    fields: [
      {
        id: 'campaignOfferCta',
        label: 'Primary Offer / Headline & Call-To-Action',
        placeholder: 'e.g. Spring Collection 20% Off — Shop Now / Book Consultation',
        type: 'text',
      },
      {
        id: 'brandDosAndDonts',
        label: 'Brand Guidelines, Mandatory Copy or Constraints',
        placeholder: 'Specific colors, fonts, legal text, or visual elements to preserve',
        type: 'textarea',
      },
    ],
  };
}
