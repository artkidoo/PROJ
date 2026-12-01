import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';

const assetLoaderSource = `
export async function load(url, context, nextLoad) {
  if (/\\.(jpg|jpeg|png|webp|svg)(\\?.*)?$/i.test(url)) {
    return {
      format: 'module',
      shortCircuit: true,
      source: 'export default ' + JSON.stringify('/assets/' + url.split('/').pop()) + ';',
    };
  }
  return nextLoad(url, context);
}
`;
register(`data:text/javascript,${encodeURIComponent(assetLoaderSource)}`);

async function run() {
  const { normalizeAccountType, normalizeWorkspaceType, inspectAccountType } = await import(
    '../src/lib/accountNormalization'
  );
  const { ADMIN_HQ_SECTIONS } = await import('../src/lib/adminHQNavigation');
  const {
    ARTIST_CREATIVE_ROLES,
    ARTIST_GENRES,
    BRAND_INDUSTRY_VERTICALS,
    BRAND_VERTICAL_METADATA,
    getWorkspaceSpecializationSummary,
    isGospelOrWorshipArtist,
    normalizeArtistGenre,
    normalizeBrandIndustryVertical,
    scoreProductForWorkspaceProfile,
    getDynamicBriefSchema,
    mergeIndustryTaxonomyConfig,
  } = await import('../src/lib/industryTaxonomy');
  const {
    BRAND_BUSINESS_CATEGORIES,
    filterAndPaginateProducts,
    formatDynamicRequestBrief,
    resolveClientExperience,
  } = await import('../src/lib/clientOS');
  const { getConciergeStarterPrompts, createBriefDraftFromPlanItem } = await import('../src/lib/concierge');
  const { CREATIVE_CATALOG_SEEDS } = await import('../src/data/creativeCatalogSeeds');
  const { MASTER_CREATIVE_TEMPLATES } = await import('../src/data/creativeTemplatesData');
  const { TEMPLATE_FAMILIES } = await import('../src/data/templateFamiliesData');
  const {
    getVerticalCoachingHintBackend,
    isGospelArtistBackend,
    normalizeBrandVerticalBackend,
    scoreCatalogProductForConcierge,
  } = await import('../functions/src/industryTaxonomy');
  const { buildConciergeContextSnapshot } = await import('../functions/src/conciergeEngine');
  const { DEFAULT_PAYMENT_SETTINGS } = await import('../functions/src/subscriptionEngine');

  // 1. Canonical 2-Account-Type & 8-Pillar Admin HQ Invariants
  assert.equal(normalizeAccountType('Artist'), 'Artist');
  assert.equal(normalizeAccountType('Brand'), 'Brand');
  assert.equal(normalizeAccountType('Company'), 'Brand');
  assert.equal(normalizeAccountType('Church'), 'Brand');
  assert.equal(normalizeAccountType('Ministry'), 'Brand');
  assert.equal(normalizeWorkspaceType('artist'), 'Artist');
  assert.equal(normalizeWorkspaceType('Church'), 'Brand');
  const brandInspection = inspectAccountType('Brand', 'Brand');
  assert.equal(brandInspection.canonicalType, 'Brand');
  assert.equal(resolveClientExperience('Brand', 'Brand').isBrandOrCompany, true);
  assert.equal(resolveClientExperience('Artist', 'Artist').isArtist, true);

  assert.equal(ADMIN_HQ_SECTIONS.length, 8, 'Admin HQ must strictly preserve 8 canonical pillars');
  assert.deepEqual(
    ADMIN_HQ_SECTIONS.map(s => s.id),
    [
      'hq-overview',
      'artist-department',
      'brand-department',
      'shared-operations',
      'creative-products',
      'finance',
      'brand-room',
      'platform-settings',
    ],
  );

  // 2. Industry Taxonomy Normalization (Artist Gospel/Worship + 18 Brand Verticals)
  assert.ok(ARTIST_GENRES.includes('Gospel / Worship'));
  assert.ok(ARTIST_CREATIVE_ROLES.includes('Gospel Minister / Worship Leader'));
  assert.ok(ARTIST_CREATIVE_ROLES.includes('Choir / Ensemble'));
  assert.equal(BRAND_INDUSTRY_VERTICALS.length, 18, 'Brand OS must include all 18 canonical industry verticals');
  assert.equal(BRAND_BUSINESS_CATEGORIES.length, 18);
  assert.ok(BRAND_INDUSTRY_VERTICALS.includes('Churches & Ministries'));
  for (const vertical of BRAND_INDUSTRY_VERTICALS) {
    assert.ok(BRAND_VERTICAL_METADATA[vertical], `Missing metadata for vertical "${vertical}"`);
  }

  assert.equal(normalizeArtistGenre('Praise & Worship'), 'Gospel / Worship');
  assert.equal(normalizeArtistGenre('afropop'), 'Afrobeats');
  assert.equal(normalizeArtistGenre('Boom Bap Trap'), 'Hip-Hop / Rap');
  assert.equal(normalizeBrandIndustryVertical('Grace Christian Center'), 'Churches & Ministries');
  assert.equal(normalizeBrandIndustryVertical('Bistro & Coffee Bar'), 'Food & Restaurants');
  assert.equal(normalizeBrandIndustryVertical('SaaS Cloud Platform'), 'Technology & Startups');
  assert.equal(normalizeBrandVerticalBackend('Parish Ministry'), 'Churches & Ministries');
  assert.equal(normalizeBrandVerticalBackend('Luxury Property Realtor'), 'Real Estate');

  assert.equal(
    isGospelOrWorshipArtist({
      genre: 'Gospel / Worship',
      primaryRole: 'Gospel Minister / Worship Leader',
    }),
    true,
  );
  assert.equal(
    isGospelOrWorshipArtist({
      genre: 'Afrobeats',
      secondaryGenres: ['Praise Choir'],
    }),
    true,
  );
  assert.equal(
    isGospelOrWorshipArtist({
      genre: 'Afrobeats',
      primaryRole: 'Recording Artist',
    }),
    false,
  );
  assert.equal(
    isGospelArtistBackend({ genre: 'Afrobeats', ministryAffiliation: 'City Chapel Choir' }),
    true,
  );

  // 3. Workspace Specialization Summary
  const gospelSummary = getWorkspaceSpecializationSummary({
    isArtist: true,
    workspace: {
      name: 'Minister Ada',
      type: 'Artist',
      artistProfile: {
        genre: 'Gospel / Worship',
        secondaryGenres: ['R&B / Soul'],
        primaryRole: 'Gospel Minister / Worship Leader',
        creativeRoles: ['Gospel Minister / Worship Leader', 'Choir / Ensemble'],
        careerStage: 'Active Touring / Ministry Schedule',
        targetPlatforms: ['Spotify', 'YouTube & YouTube Music'],
        creativeGoals: ['Worship Night / Concert / Tour Promotion'],
        ministryAffiliation: 'Grace Tabernacle',
      },
    },
  });
  assert.equal(gospelSummary.isGospelArtist, true);
  assert.equal(gospelSummary.isChurchBrand, false);
  assert.equal(gospelSummary.primaryLabel, 'Gospel / Worship');
  assert.equal(gospelSummary.roleOrTypeLabel, 'Gospel Minister / Worship Leader');

  const churchSummary = getWorkspaceSpecializationSummary({
    isArtist: false,
    workspace: {
      name: 'Grace Tabernacle Church',
      type: 'Brand',
      brandProfile: {
        businessCategory: 'Grace Chapel Ministry',
        secondaryIndustries: ['NGOs & Community'],
        businessType: 'Church / Faith Organization',
        businessStage: 'Established Organization / Rebrand',
        primaryPlatforms: ['Church Screens / Projection (16:9)', 'Instagram'],
      },
    },
  });
  assert.equal(churchSummary.isChurchBrand, true);
  assert.equal(churchSummary.isGospelArtist, false);
  assert.equal(churchSummary.primaryLabel, 'Churches & Ministries');

  // 4. Creative Catalog Seeds Integrity & Specialization Coverage
  const brandSeeds = CREATIVE_CATALOG_SEEDS.filter(s => s.audience === 'Brand & Business');
  const artistSeeds = CREATIVE_CATALOG_SEEDS.filter(s => s.audience === 'Artist');
  assert.ok(CREATIVE_CATALOG_SEEDS.length >= 44, `Expected enriched catalog >= 44 seeds, found ${CREATIVE_CATALOG_SEEDS.length}`);
  assert.equal(brandSeeds[0].id, 'prod-brand-logo-systems-pack', 'Default Brand identity pack must remain index 0');
  assert.equal(brandSeeds[0].accessType, 'RequestRequired', 'Brand logo systems pack must preserve RequestRequired gating');

  const masterIds = new Set(MASTER_CREATIVE_TEMPLATES.map(t => t.id));
  const familyIds = new Set(TEMPLATE_FAMILIES.map(f => f.id));
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  for (const seed of CREATIVE_CATALOG_SEEDS) {
    assert.ok(!seenIds.has(seed.id), `Duplicate seed id: ${seed.id}`);
    assert.ok(!seenSlugs.has(seed.slug), `Duplicate seed slug: ${seed.slug}`);
    seenIds.add(seed.id);
    seenSlugs.add(seed.slug);
    assert.equal(seed.files.length, 0, `Seed ${seed.id} must have zero mock file records`);
    assert.ok(seed.linkedTemplateId && (masterIds.has(seed.linkedTemplateId) || familyIds.has(seed.linkedTemplateId)));
  }

  // Verify industry-specific packs exist in catalog seeds
  assert.ok(artistSeeds.some(s => (s.artistGenres || []).includes('Gospel / Worship')));
  assert.ok(brandSeeds.some(s => s.industryTag === 'Churches & Ministries' || (s.industryTags || []).includes('Churches & Ministries')));
  assert.ok(brandSeeds.some(s => s.industryTag === 'Food & Restaurants' || (s.industryTags || []).includes('Food & Restaurants')));
  assert.ok(brandSeeds.some(s => s.industryTag === 'Real Estate' || (s.industryTags || []).includes('Real Estate')));
  assert.ok(brandSeeds.some(s => s.industryTag === 'Fashion' || (s.industryTags || []).includes('Fashion')));

  // 5. Multi-Factor Scoring & Catalog Filtering
  const fullProducts = CREATIVE_CATALOG_SEEDS.map(s => ({
    ...s,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdBy: 'admin-1',
    updatedBy: 'admin-1',
  }));

  const gospelFiltered = filterAndPaginateProducts({
    products: fullProducts.filter(p => p.audience === 'Artist'),
    isArtist: true,
    artistGenreFilter: 'Gospel / Worship',
    artistGenreHint: 'Gospel / Worship',
    artistRoleHint: 'Gospel Minister / Worship Leader',
  });
  assert.ok(gospelFiltered.totalItems >= 1, 'Gospel / Worship artist filter must surface dedicated packs');
  assert.ok(gospelFiltered.recommendedForSpecialization.length >= 1, 'Recommended packs should populate for Gospel artist');

  const churchFiltered = filterAndPaginateProducts({
    products: fullProducts.filter(p => p.audience === 'Brand & Business'),
    isArtist: false,
    industryFilter: 'Churches & Ministries',
    brandIndustryHint: 'Churches & Ministries',
  });
  assert.ok(churchFiltered.totalItems >= 1, 'Churches & Ministries filter must surface church packs');

  const restaurantFiltered = filterAndPaginateProducts({
    products: fullProducts.filter(p => p.audience === 'Brand & Business'),
    isArtist: false,
    industryFilter: 'Food & Restaurants',
    brandIndustryHint: 'Food & Restaurants',
  });
  assert.ok(restaurantFiltered.totalItems >= 1, 'Food & Restaurants filter must surface dining/menu packs');

  const churchTopProduct = churchFiltered.items[0];
  const churchScore = scoreProductForWorkspaceProfile({
    product: churchTopProduct,
    isArtist: false,
    primarySpecialization: 'Churches & Ministries',
  });
  const restaurantScoreOnChurchProduct = scoreProductForWorkspaceProfile({
    product: churchTopProduct,
    isArtist: false,
    primarySpecialization: 'Food & Restaurants',
  });
  assert.ok(
    churchScore > restaurantScoreOnChurchProduct,
    'Church product must score higher for Churches & Ministries than Food & Restaurants',
  );

  // 6. Dynamic Brief Schemas & Formatter
  const gospelSchema = getDynamicBriefSchema({
    isArtist: true,
    category: 'Music Cover Artwork',
    primarySpecialization: 'Gospel / Worship',
    roles: ['Worship Leader'],
  });
  assert.equal(gospelSchema.schemaId, 'artist-gospel-worship');
  assert.ok(gospelSchema.fields.some(f => f.id === 'scriptureTheme'));

  const releaseSchema = getDynamicBriefSchema({
    isArtist: true,
    category: 'Music Cover Artwork',
    primarySpecialization: 'Afrobeats',
  });
  assert.equal(releaseSchema.schemaId, 'artist-release-artwork');

  const churchSchema = getDynamicBriefSchema({
    isArtist: false,
    category: 'Flyers & Posters',
    primarySpecialization: 'Churches & Ministries',
  });
  assert.equal(churchSchema.schemaId, 'brand-church-ministry');
  assert.ok(churchSchema.fields.some(f => f.id === 'scriptureAnchor'));

  const foodSchema = getDynamicBriefSchema({
    isArtist: false,
    category: 'Flyers & Posters',
    primarySpecialization: 'Food & Restaurants',
  });
  assert.equal(foodSchema.schemaId, 'brand-food-restaurant');

  const formattedBrief = formatDynamicRequestBrief({
    workspaceName: 'Grace Tabernacle',
    workspaceType: 'Brand',
    category: 'Flyers & Posters',
    description: 'Sunday Revival flyer & LED screen kit',
    specializationContext: 'Churches & Ministries · Church / Faith Organization',
    industryBriefAnswers: [
      { label: 'Theme Scripture / Motto', value: 'Isaiah 60:1' },
      { label: 'Host Pastor', value: 'Pastor Samuel' },
    ],
  });
  assert.ok(formattedBrief.includes('Specialization context: Churches & Ministries'));
  assert.ok(formattedBrief.includes('- Theme Scripture / Motto: Isaiah 60:1'));

  // 7. AI Creative Concierge Helpers & Backend Context Snapshot Prioritization
  const gospelPrompts = getConciergeStarterPrompts({
    isArtist: true,
    industryOrGenre: 'Gospel / Worship',
    role: 'Gospel Minister / Worship Leader',
  });
  assert.equal(gospelPrompts[0].id, 'artist-gospel-single');

  const churchPrompts = getConciergeStarterPrompts({
    isArtist: false,
    industryOrGenre: 'Churches & Ministries',
  });
  assert.ok(churchPrompts[0].label.toLowerCase().includes('sunday'));

  const techPrompts = getConciergeStarterPrompts({
    isArtist: false,
    industryOrGenre: 'Technology & Startups',
  });
  assert.ok(techPrompts[0].label.toLowerCase().includes('pitch deck'));

  const sampleChurchWorkspace = {
    id: 'ws-church-1',
    name: 'Grace Tabernacle',
    type: 'Brand' as const,
    ownerUid: 'u1',
    createdAt: '2026-01-01T00:00:00.000Z',
    brand: {
      primaryColor: '#FF1E1E',
      secondaryColor: '#0A0A0A',
      accentColor: '#FF1E1E',
      typography: { displayFont: 'Plus Jakarta Sans', bodyFont: 'Inter' },
    },
    brandProfile: {
      businessCategory: 'Churches & Ministries',
      businessType: 'Church / Faith Organization',
      primaryPlatforms: ['Church Screens / Projection (16:9)', 'Instagram'],
    },
  };

  const draft = createBriefDraftFromPlanItem({
    item: {
      id: 'item-1',
      phase: 'Launch Week',
      title: 'Sunday Series Keynote & Flyer Kit',
      category: 'Flyers & Posters',
      timelineWindow: 'Week 1',
      deliverableSummary: 'Main flyer and 16:9 screen header',
    },
    workspace: sampleChurchWorkspace,
    isArtist: false,
  });
  assert.ok(draft.brandIdentityNotes.includes('Industry: Churches & Ministries'));
  assert.ok(draft.targetAudience.toLowerCase().includes('congregation'));

  // Test backend Concierge scoring & snapshot sorting before slice(0, 36)
  const manyBrandProducts = Array.from({ length: 40 }, (_, i) => ({
    id: `generic-${i}`,
    title: `Generic Commercial Asset ${i}`,
    audience: 'Brand & Business',
    category: 'Social Media Designs',
    subcategory: 'Corporate',
    resourceType: 'Template Pack',
    industryTag: 'Corporate & Professional Services',
    summary: 'General corporate social layout',
    accessType: 'Free',
    status: 'Published',
    previewImageUrl: '/assets/mock.jpg',
    linkedServiceCategory: 'Social Media Designs',
    supportedFormats: ['PNG'],
    deliverablesSummary: ['Post Pack'],
  }));
  // Put church-specific item at the very end (#41) to verify scoring promotes it inside top 36
  manyBrandProducts.push({
    id: 'church-special-pack',
    title: 'Sunday Revival & Sermon Series Visual Pack',
    audience: 'Brand & Business',
    category: 'Flyers & Posters',
    subcategory: 'Ministry Graphics',
    resourceType: 'Template Pack',
    industryTag: 'Churches & Ministries',
    summary: 'Sanctuary 16:9 slides, Sunday service flyers, and livestream thumbnails',
    accessType: 'Free',
    status: 'Published',
    previewImageUrl: '/assets/mock.jpg',
    linkedServiceCategory: 'Flyers & Posters',
    supportedFormats: ['PSD', 'PNG'],
    deliverablesSummary: ['16:9 Screen', 'Flyer'],
  });

  const snapshot = buildConciergeContextSnapshot({
    workspace: {
      id: 'ws-church-1',
      name: 'Grace Tabernacle',
      type: 'Brand',
      brandProfile: {
        businessCategory: 'Grace Parish Ministry',
        businessType: 'Church / Faith Organization',
        primaryPlatforms: ['Church Screens / Projection (16:9)'],
      },
    },
    department: 'Brand',
    releases: [],
    campaigns: [],
    contentItems: [],
    brandAssets: [],
    projects: [],
    products: manyBrandProducts,
    paymentSettings: DEFAULT_PAYMENT_SETTINGS,
  });
  assert.equal(snapshot.industryOrGenre, 'Churches & Ministries');
  assert.equal(snapshot.eligibleProducts.length, 36);
  assert.equal(
    snapshot.eligibleProducts[0].id,
    'church-special-pack',
    'Concierge context snapshot must prioritize industry-matched products before slicing top 36',
  );
  assert.ok(
    scoreCatalogProductForConcierge({
      product: manyBrandProducts[manyBrandProducts.length - 1],
      department: 'Brand',
      primarySpecialization: 'Churches & Ministries',
    }) >= 14,
  );
  assert.ok(
    getVerticalCoachingHintBackend({
      department: 'Artist',
      primarySpecialization: 'Gospel / Worship',
      isGospelArtist: true,
    }).includes('Worship'),
  );

  // 8. Taxonomy Store Config Sanitization & Firestore Rules Check
  const merged = mergeIndustryTaxonomyConfig({
    customArtistGenres: ['  Afro-Gospel ', ''],
    customArtistRoles: [' Choir Director '],
    customBrandVerticals: [' AgriTech  '],
  });
  assert.deepEqual(merged.customArtistGenres, ['Afro-Gospel']);
  assert.deepEqual(merged.customArtistRoles, ['Choir Director']);
  assert.deepEqual(merged.customBrandVerticals, ['AgriTech']);

  const rulesSrc = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
  assert.ok(rulesSrc.includes('industryTaxonomy'), 'firestore.rules must explicitly handle settings/industryTaxonomy');

  console.log('ALL INDUSTRY EXPANSION UNIT TESTS PASSED');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
