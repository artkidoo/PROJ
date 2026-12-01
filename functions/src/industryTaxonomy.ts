/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Backend Industry & Specialization Taxonomy Mirror for Cloud Functions
 */

export const BRAND_INDUSTRY_VERTICALS_BACKEND = [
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
  'Automotive',
  'Agriculture',
  'Finance',
  'Construction',
  'Other',
] as const;

export const ARTIST_GENRES_BACKEND = [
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

const BRAND_VERTICAL_KEYWORDS: Record<string, string[]> = {
  'Churches & Ministries': ['church', 'ministry', 'sermon', 'sunday', 'revival', 'pastor', 'conference', 'fellowship', 'worship', 'prayer', 'choir', 'gospel'],
  Fashion: ['fashion', 'apparel', 'clothing', 'lookbook', 'atelier', 'wear', 'streetwear'],
  'Food & Restaurants': ['restaurant', 'food', 'hospitality', 'dining', 'cafe', 'menu', 'bakery', 'catering'],
  Beauty: ['beauty', 'skincare', 'salon', 'spa', 'cosmetic', 'makeup', 'hair'],
  'Real Estate': ['real estate', 'architecture', 'property', 'estate', 'interior', 'realtor'],
  'Retail & E-commerce': ['retail', 'e-commerce', 'ecommerce', 'shop', 'store', 'unboxing', 'catalogue'],
  Entertainment: ['entertainment', 'media', 'festival', 'concert', 'podcast', 'event'],
  'Events & Hospitality': ['event', 'hospitality', 'hotel', 'summit', 'gala', 'conference'],
  'Corporate & Professional Services': ['corporate', 'professional', 'agency', 'consulting', 'finance', 'b2b'],
  'Technology & Startups': ['tech', 'saas', 'software', 'startup', 'ai', 'fintech', 'app'],
  Education: ['education', 'school', 'academy', 'university', 'course', 'workshop'],
  'Wellness & Lifestyle': ['wellness', 'lifestyle', 'fitness', 'health', 'pilates', 'yoga', 'clinic'],
  'NGOs & Community': ['ngo', 'nonprofit', 'charity', 'community', 'foundation', 'outreach', 'impact'],
  Automotive: ['automotive', 'car', 'dealership', 'motors', 'vehicle', 'fleet', 'garage', 'detailing'],
  Agriculture: ['agriculture', 'agribusiness', 'farm', 'harvest', 'produce', 'agro', 'livestock', 'export'],
  Finance: ['finance', 'fintech', 'bank', 'investment', 'wealth', 'insurance', 'capital', 'advisory'],
  Construction: ['construction', 'engineering', 'contractor', 'civil', 'infrastructure', 'site', 'tender'],
};

const ARTIST_GENRE_KEYWORDS_BACKEND: Record<string, string[]> = {
  'Gospel / Worship': ['gospel', 'worship', 'christian', 'ministry', 'choir', 'praise', 'hymn', 'live session'],
  Afrobeats: ['afrobeats', 'afropop', 'afro-fusion'],
  'Hip-Hop / Rap': ['hip-hop', 'rap', 'trap', 'drill', 'mixtape'],
  'R&B / Soul': ['r&b', 'rnb', 'soul', 'neo-soul'],
  Pop: ['pop', 'chart', 'single'],
  Amapiano: ['amapiano', 'groove', 'club'],
  'Electronic / Dance': ['electronic', 'house', 'techno', 'dj', 'edm'],
  'Rock / Alternative': ['rock', 'alt', 'indie', 'band'],
  'Jazz / Instrumental': ['jazz', 'instrumental', 'acoustic'],
  'Classical / Choral': ['classical', 'choral', 'orchestral', 'choir'],
  'Podcast / Spoken Word': ['podcast', 'spoken word', 'poetry'],
};

export function normalizeBrandVerticalBackend(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return 'Other';
  const exact = BRAND_INDUSTRY_VERTICALS_BACKEND.find(v => v.toLowerCase() === val.toLowerCase());
  if (exact) return exact;
  if (/church|ministr|parish|chapel|faith/i.test(val)) return 'Churches & Ministries';
  if (/fashion|apparel|clothing|couture|streetwear/i.test(val)) return 'Fashion';
  if (/restaurant|food|dining|cafe|bakery|catering/i.test(val)) return 'Food & Restaurants';
  if (/beauty|skincare|salon|spa|cosmetic/i.test(val)) return 'Beauty';
  if (/real estate|property|architecture|estate/i.test(val)) return 'Real Estate';
  if (/retail|e-?commerce|shop|store/i.test(val)) return 'Retail & E-commerce';
  if (/entertainment|media|cinema|podcast/i.test(val)) return 'Entertainment';
  if (/event|hospitality|hotel|summit|conference/i.test(val)) return 'Events & Hospitality';
  if (/corporate|professional|consult|finance|agency|legal/i.test(val)) return 'Corporate & Professional Services';
  if (/tech|saas|software|startup|fintech/i.test(val)) return 'Technology & Startups';
  if (/education|school|academy|course|edtech/i.test(val)) return 'Education';
  if (/wellness|lifestyle|health|fitness|clinic/i.test(val)) return 'Wellness & Lifestyle';
  if (/ngo|non-?profit|charity|community|foundation/i.test(val)) return 'NGOs & Community';
  if (/finance|wealth|investment|banking|insurance|capital/i.test(val)) return 'Finance';
  if (/automotive|auto|dealership|motors|vehicle|garage/i.test(val)) return 'Automotive';
  if (/agricultur|agribusiness|agro|farm|harvest|livestock/i.test(val)) return 'Agriculture';
  if (/construction|contractor|civil engineering|infrastructure|builder/i.test(val)) return 'Construction';
  return val;
}

export function isGospelArtistBackend(params: {
  genre?: string;
  secondaryGenres?: string[];
  roles?: string[];
  ministryAffiliation?: string;
}): boolean {
  const hay = [params.genre || '', ...(params.secondaryGenres || []), ...(params.roles || []), params.ministryAffiliation || '']
    .join(' ')
    .toLowerCase();
  return /gospel|worship|ministry|choir|praise|christian|church/.test(hay);
}

export function getVerticalCoachingHintBackend(params: {
  department: 'Artist' | 'Brand';
  primarySpecialization: string;
  isGospelArtist?: boolean;
}): string {
  if (params.department === 'Artist') {
    if (params.isGospelArtist) {
      return 'Gospel / Worship Artist Coaching: Prioritize 3000x3000 worship cover art, live worship YouTube thumbnails, lyric & scripture quote cards (4:5 & 9:16), church stage projection visuals (16:9), worship night / crusade flyers, and choir/ministry EPK sheets.';
    }
    return `Artist Coaching (${params.primarySpecialization || 'Music Release'}): Prioritize release-phase assets across Pre-release, Release Day, and Post-release — 3000x3000 cover art, Spotify Canvas (9:16), DSP headers, lyric cards, countdown teasers, and press kits/EPKs.`;
  }

  const normalized = normalizeBrandVerticalBackend(params.primarySpecialization);
  const hints: Record<string, string> = {
    'Churches & Ministries':
      'Church & Ministry Coaching: Focus on Sunday sermon series visuals, 16:9 sanctuary screen graphics, revival/crusade flyers, guest minister cards, fellowship promos, livestream thumbnails, and annual/conference brochures.',
    Fashion:
      'Fashion Brand Coaching: Focus on seasonal capsule lookbooks, garment hangtag/packaging specs, 4:5 editorial carousels, and drop countdowns.',
    'Food & Restaurants':
      'Food & Restaurant Coaching: Focus on dine-in & QR menu systems, chef specials posters, table tents, takeaway packaging, and weekend promos.',
    Beauty:
      'Beauty Brand Coaching: Focus on skincare packaging, treatment price lists, booking cards, testimonial frames, and glow reel teasers.',
    'Real Estate':
      'Real Estate Coaching: Focus on architectural property brochures, Just Listed / Open House kits, floorplan sheets, and developer investor decks.',
    'Retail & E-commerce':
      'Retail & E-Commerce Coaching: Focus on product catalogues, flash sale kits, unboxing inserts, and conversion ad banners.',
    Entertainment:
      'Entertainment Coaching: Focus on key art posters, lineup announcements, ticket tiers, and venue stage screens.',
    'Events & Hospitality':
      'Events & Hospitality Coaching: Focus on event branding, speaker/VIP announcements, stage backdrops, and welcome dossiers.',
    'Corporate & Professional Services':
      'Corporate Coaching: Focus on company profiles, proposal/quotation templates, executive pitch decks, and stationery systems.',
    'Technology & Startups':
      'Tech & Startup Coaching: Focus on investor pitch decks, SaaS launch carousels, feature UI frames, and founder/brand identity.',
    Education:
      'Education Coaching: Focus on admissions flyers, academic prospectuses, course curriculum PDFs, and workshop certificates.',
    'Wellness & Lifestyle':
      'Wellness & Lifestyle Coaching: Focus on studio timetables, retreat flyers, holistic packaging, and calm editorial templates.',
    'NGOs & Community':
      'NGO & Community Coaching: Focus on annual impact reports, donor pitch decks, outreach flyers, and campaign storytelling kits.',
    Automotive:
      'Automotive Coaching: Focus on showroom banners, vehicle spec & price sheets, dealership social promos, and service/detailing signage.',
    Agriculture:
      'Agriculture Coaching: Focus on harvest packaging labels, agribusiness product catalogues, export capability sheets, and farm branding.',
    Finance:
      'Finance Coaching: Focus on investor & advisory pitch decks, quarterly report layouts, client onboarding dossiers, and trust-first stationery.',
    Construction:
      'Construction Coaching: Focus on engineering tender capability decks, site hoarding signage, fleet graphics, and project milestone updates.',
  };
  return hints[normalized] || 'Brand Coaching: Focus on cohesive brand identity tokens, customer-facing flyers, sales/presentation collateral, and campaign templates.';
}

export function scoreCatalogProductForConcierge(params: {
  product: {
    title: string;
    category: string;
    subcategory: string;
    industryTag: string;
    industryTags?: string[];
    artistGenres?: string[];
    artistRoles?: string[];
    specializations?: string[];
    summary: string;
  };
  department: 'Artist' | 'Brand';
  primarySpecialization: string;
  secondarySpecializations?: string[];
  roles?: string[];
}): number {
  const { product, department, primarySpecialization, secondarySpecializations = [], roles = [] } = params;
  const primary = primarySpecialization.trim().toLowerCase();
  const normalizedVertical = department === 'Brand' ? normalizeBrandVerticalBackend(primarySpecialization).toLowerCase() : primary;
  const hay = [
    product.title,
    product.category,
    product.subcategory,
    product.industryTag,
    ...(product.industryTags || []),
    ...(product.artistGenres || []),
    ...(product.artistRoles || []),
    ...(product.specializations || []),
    product.summary,
  ]
    .join(' ')
    .toLowerCase();

  let score = 0;
  if (department === 'Artist') {
    for (const g of product.artistGenres || []) {
      if (g.toLowerCase() === primary || (primary && g.toLowerCase().includes(primary))) score += 14;
    }
    for (const sec of secondarySpecializations) {
      if ((product.artistGenres || []).some(g => g.toLowerCase().includes(sec.toLowerCase()))) score += 6;
    }
    for (const role of roles) {
      if ((product.artistRoles || []).some(r => r.toLowerCase().includes(role.toLowerCase()))) score += 8;
    }
    for (const [genreLabel, kws] of Object.entries(ARTIST_GENRE_KEYWORDS_BACKEND)) {
      if (primary.includes(genreLabel.toLowerCase()) || kws.some(k => primary.includes(k))) {
        if (kws.some(k => hay.includes(k))) score += 8;
      }
    }
  } else {
    const tags = [product.industryTag, ...(product.industryTags || []), ...(product.specializations || [])].map(s => s.toLowerCase());
    if (tags.some(t => t && (t === normalizedVertical || t === primary || t.includes(normalizedVertical)))) {
      score += 14;
    }
    for (const sec of secondarySpecializations) {
      if (tags.some(t => t && t.includes(sec.toLowerCase()))) score += 6;
    }
    const kws = BRAND_VERTICAL_KEYWORDS[normalizeBrandVerticalBackend(primarySpecialization)] || [];
    if (kws.some(k => hay.includes(k))) score += 8;
  }

  return score;
}
