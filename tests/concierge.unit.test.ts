import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { Workspace } from '../src/types';

function makeArtistWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'ws_artist_nova',
    name: 'Nova K',
    type: 'Artist',
    clientCategory: 'artist',
    ownerId: 'uid_artist_1',
    status: 'Active',
    description: 'Afro-soul & electronic artist workspace',
    contactEmail: 'nova@example.com',
    brand: {
      name: 'Nova K',
      tagline: 'Night Frequency',
      primaryColor: '#FF1E1E',
      secondaryColor: '#0A0A0A',
      accentColor: '#F59E0B',
      typography: { displayFont: 'Syne', bodyFont: 'Plus Jakarta Sans' },
      logoUrl: '',
    },
    artistProfile: {
      stageName: 'Nova K',
      genre: 'Afro-Soul / Electronic',
      biography: 'Independent recording artist preparing a summer EP rollout.',
    },
    activeSubscriptionStatus: 'Active',
    activeSubscriptionPlanName: 'Artist Pro Department',
    subscriptionRequestAllowance: 6,
    subscriptionRequestsUsed: 2,
    subscriptionCreditsTotal: 18,
    subscriptionCreditsUsed: 6,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeBrandWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'ws_brand_saffron',
    name: 'Saffron Table Bistro',
    type: 'Brand',
    clientCategory: 'brand',
    ownerId: 'uid_brand_1',
    status: 'Active',
    description: 'Contemporary dining & hospitality concept',
    contactEmail: 'hello@saffrontable.example',
    brand: {
      name: 'Saffron Table Bistro',
      tagline: 'Wood-Fired Craft',
      primaryColor: '#D97706',
      secondaryColor: '#111111',
      accentColor: '#FF1E1E',
      typography: { displayFont: 'Cormorant Garamond', bodyFont: 'Plus Jakarta Sans' },
      logoUrl: '',
    },
    brandProfile: {
      businessCategory: 'Restaurant / Food & Hospitality',
      industry: 'Restaurant & Hospitality',
      description: 'Fine casual restaurant preparing weekend tasting menus and takeaway packaging.',
    },
    activeSubscriptionStatus: 'Active',
    activeSubscriptionPlanName: 'Brand Growth Department',
    subscriptionRequestAllowance: 8,
    subscriptionRequestsUsed: 8,
    subscriptionCreditsTotal: 24,
    subscriptionCreditsUsed: 24,
    extraProductionRequestsRemaining: 1,
    extraProductionCreditsRemaining: 4,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

async function run() {
  const engine = await import('../functions/src/conciergeEngine');
  const conciergeLib = await import('../src/lib/concierge');
  const clientOS = await import('../src/lib/clientOS');
  const adminNav = await import('../src/lib/adminHQNavigation');

  console.log('[CONCIERGE TEST 1] Artist & Brand workspace context isolation & internal asset stripping');
  const artistWs = makeArtistWorkspace();
  const brandWs = makeBrandWorkspace();

  const sampleProducts = [
    {
      id: 'prod_artist_free_1',
      title: 'Nightshift Single Rollout Pack',
      audience: 'Artist',
      category: 'Music Release Promo Packs',
      accessType: 'Free',
      status: 'Published',
      summary: 'Complete pre-save, countdown, and DSP header pack.',
      previewImageUrl: 'https://cdn.example/artist-pack.png',
    },
    {
      id: 'prod_brand_menu_1',
      title: 'Bistro Menu & Hospitality Suite',
      audience: 'Brand',
      category: 'Hospitality & Menu Packs',
      accessType: 'Free',
      status: 'Published',
      summary: 'Print-ready table menus, tent cards, and food promo posters.',
      previewImageUrl: 'https://cdn.example/brand-menu.png',
    },
    {
      id: 'prod_shared_1',
      title: 'Social Grid & Dimension Reference',
      audience: 'Shared',
      category: 'Social Media Design Packs',
      accessType: 'Free',
      status: 'Published',
      summary: 'Cross-platform aspect ratio safe zones.',
    },
    {
      id: 'prod_draft_hidden',
      title: 'Unpublished Draft Pack',
      audience: 'Artist',
      category: 'Music Release Promo Packs',
      accessType: 'Free',
      status: 'Draft',
      summary: 'Should never surface.',
    },
  ];

  const artistCtx = engine.buildConciergeContextSnapshot({
    workspace: artistWs as unknown as Record<string, unknown>,
    department: 'Artist',
    releases: [
      { id: 'rel_1', title: 'Midnight Echoes', type: 'Single', status: 'In Prep', releaseDate: '2026-12-15' },
    ],
    campaigns: [],
    contentItems: [],
    brandAssets: [
      { id: 'ast_pub', name: 'Cover Press Portrait', category: 'Photography', isInternal: false },
      { id: 'ast_priv', name: 'INTERNAL RAW SOURCE', category: 'Uploaded Files', isInternal: true },
    ],
    projects: [],
    products: sampleProducts,
  });

  assert.equal(artistCtx.department, 'Artist');
  assert.equal(artistCtx.releases.length, 1);
  assert.equal(artistCtx.approvedAssetsSummary.length, 1);
  assert.equal(artistCtx.approvedAssetsSummary[0].name, 'Cover Press Portrait');
  assert.ok(
    artistCtx.eligibleProducts.some(p => p.id === 'prod_artist_free_1'),
    'Artist workspace must see eligible Artist product',
  );
  assert.ok(
    !artistCtx.eligibleProducts.some(p => p.id === 'prod_shared_1'),
    'Artist workspace must fail closed on legacy Shared products',
  );
  assert.ok(
    !artistCtx.eligibleProducts.some(p => p.id === 'prod_brand_menu_1'),
    'Artist workspace must NOT receive Brand-only Creative Department product',
  );
  assert.ok(
    !artistCtx.eligibleProducts.some(p => p.id === 'prod_draft_hidden'),
    'Unpublished Draft product must never surface',
  );

  const brandCtx = engine.buildConciergeContextSnapshot({
    workspace: brandWs as unknown as Record<string, unknown>,
    department: 'Brand',
    releases: [{ id: 'rel_leaked', title: 'Should Be Ignored', type: 'Album', status: 'Live' }],
    campaigns: [],
    contentItems: [],
    brandAssets: [],
    projects: [],
    products: sampleProducts,
  });

  assert.equal(brandCtx.department, 'Brand');
  assert.equal(brandCtx.releases.length, 0, 'Brand context must strip Artist release entities');
  assert.ok(brandCtx.eligibleProducts.some(p => p.id === 'prod_brand_menu_1'));
  assert.ok(!brandCtx.eligibleProducts.some(p => p.id === 'prod_shared_1'), 'Brand workspace must fail closed on legacy Shared products');
  assert.ok(!brandCtx.eligibleProducts.some(p => p.id === 'prod_artist_free_1'));

  console.log('[CONCIERGE TEST 2] Anti-hallucination filter strips fabricated or cross-department product IDs');
  const verifiedArtistOut = engine.normalizeAndVerifyConciergeOutput({
    raw: {
      assistantReply: 'Focus on pre-save assets and DSP headers first.',
      intent: 'planning',
      followUpQuestions: ['Want me to draft the brief now?'],
      recommendedResources: [
        { productId: 'prod_artist_free_1', reason: 'Matches single release promo' },
        { productId: 'prod_brand_menu_1', reason: 'Cross-department leak attempt' },
        { productId: 'hallucinated_product_999', reason: 'Non-existent product ID' },
      ],
      creativePlan: {
        title: 'Midnight Echoes Single Rollout',
        summary: '2-week sprint from teaser to launch.',
        targetDate: '2026-12-15',
        missingGaps: ['3000x3000 Master Cover', 'Spotify Canvas 9:16'],
        nextSteps: ['Approve cover direction'],
        items: [
          {
            title: 'Master Cover Artwork',
            phase: 'Pre-Release',
            category: 'Music Cover Artwork',
            deliverableSummary: '3000x3000 cover + DSP headers.',
            timelineWindow: 'Week 1',
            priority: 'Must-Have',
            recommendedProductId: 'prod_artist_free_1',
          },
          {
            title: 'Hallucinated Link Item',
            phase: 'Release Day',
            category: 'Business Cards', // Invalid for Artist!
            deliverableSummary: 'Should sanitize category & strip bad product link.',
            timelineWindow: 'Launch Day',
            priority: 'Recommended',
            recommendedProductId: 'hallucinated_product_999',
          },
        ],
      },
      draftBrief: {
        title: 'Midnight Echoes Cover Art',
        category: 'Brand Identity', // Forbidden for Artist -> must sanitize!
        objective: 'Create flagship single cover and Spotify Canvas.',
        deliverableType: '3000x3000 Cover + Spotify Canvas',
        creativeDirection: 'Moody high-contrast editorial lighting.',
        dimensionsAndFormat: 'PNG 3000x3000, MP4 9:16',
        deliverableCount: 2,
      },
    },
    context: artistCtx,
    capabilities: engine.DEFAULT_CONCIERGE_SETTINGS_SERVER.capabilities,
    workspace: artistWs as unknown as Record<string, unknown>,
    subscription: {
      id: 'sub_artist_1',
      status: 'Active',
      currentPeriodEnd: '2026-12-31T00:00:00.000Z',
      requestAllowancePerPeriod: 6,
      requestsUsedThisPeriod: 2,
      productionCreditsPerPeriod: 120,
      creditsUsedThisPeriod: 6,
    },
  });

  assert.equal(verifiedArtistOut.recommendedResources.length, 1);
  assert.equal(verifiedArtistOut.recommendedResources[0].productId, 'prod_artist_free_1');
  assert.ok(verifiedArtistOut.activePlan);
  assert.equal(verifiedArtistOut.activePlan.items[0].recommendedProductId, 'prod_artist_free_1');
  assert.equal(verifiedArtistOut.activePlan.items[1].recommendedProductId, undefined);
  assert.notEqual(verifiedArtistOut.activePlan.items[1].category, 'Business Cards');
  assert.equal(verifiedArtistOut.activePlan.items[1].category, 'Artist Promotional Graphics');
  assert.ok(verifiedArtistOut.activeBrief);
  assert.notEqual(verifiedArtistOut.activeBrief.category, 'Brand Identity');
  assert.equal(verifiedArtistOut.activeBrief.coverageMode, 'membership');
  assert.equal(verifiedArtistOut.activeBrief.confirmedByUser, false);

  console.log('[CONCIERGE TEST 3] Transactional burst & daily workspace rate-limit enforcement');
  const rateSettings = {
    ...engine.DEFAULT_CONCIERGE_SETTINGS_SERVER,
    rateLimitPerMinute: 2,
    dailyRequestCapPerWorkspace: 3,
  };
  const nowMs = Date.UTC(2026, 10, 28, 12, 0, 0);
  const r1 = engine.evaluateWorkspaceConciergeRateLimit({ existingState: null, settings: rateSettings, nowMs });
  assert.equal(r1.allowed, true);
  assert.equal(r1.nextState.dayCount, 1);
  assert.equal(r1.nextState.minuteCount, 1);

  const r2 = engine.evaluateWorkspaceConciergeRateLimit({
    existingState: r1.nextState,
    settings: rateSettings,
    nowMs: nowMs + 10_000,
  });
  assert.equal(r2.allowed, true);
  assert.equal(r2.nextState.dayCount, 2);

  const r3BurstBlocked = engine.evaluateWorkspaceConciergeRateLimit({
    existingState: r2.nextState,
    settings: rateSettings,
    nowMs: nowMs + 20_000,
  });
  assert.equal(r3BurstBlocked.allowed, false, '3rd request inside 60s window must be blocked');

  const r4AfterMinute = engine.evaluateWorkspaceConciergeRateLimit({
    existingState: r2.nextState,
    settings: rateSettings,
    nowMs: nowMs + 65_000,
  });
  assert.equal(r4AfterMinute.allowed, true);
  assert.equal(r4AfterMinute.nextState.dayCount, 3);

  const r5DailyBlocked = engine.evaluateWorkspaceConciergeRateLimit({
    existingState: r4AfterMinute.nextState,
    settings: rateSettings,
    nowMs: nowMs + 130_000,
  });
  assert.equal(r5DailyBlocked.allowed, false, '4th request on same UTC day must hit daily cap');

  const r6NextDayReset = engine.evaluateWorkspaceConciergeRateLimit({
    existingState: r4AfterMinute.nextState,
    settings: rateSettings,
    nowMs: Date.UTC(2026, 10, 29, 1, 0, 0),
  });
  assert.equal(r6NextDayReset.allowed, true, 'New UTC day resets daily quota');
  assert.equal(r6NextDayReset.nextState.dayCount, 1);

  console.log('[CONCIERGE TEST 4] Missing GEMINI_API_KEY fails honestly without synthetic responses');
  assert.equal(engine.CONCIERGE_GEMINI_MODEL, 'gemini-4-hydrogen');
  await assert.rejects(
    () =>
      engine.generateConciergeGeminiResponse({
        apiKey: '',
        context: artistCtx,
        capabilities: engine.DEFAULT_CONCIERGE_SETTINGS_SERVER.capabilities,
        conversationHistory: [],
        userMessage: 'What cover art do I need?',
      }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.equal((err as { code?: string }).code, 'failed-precondition');
      assert.match(err.message, /GEMINI_API_KEY/);
      return true;
    },
  );

  console.log('[CONCIERGE TEST 5] Capability gating & admin settings sanitization');
  const gatedOutput = engine.normalizeAndVerifyConciergeOutput({
    raw: {
      assistantReply: 'Discovery guidance only.',
      intent: 'general',
      followUpQuestions: ['Tell me your budget?'],
      recommendedResources: [{ productId: 'prod_artist_free_1', reason: 'Test' }],
      creativePlan: {
        title: 'Blocked Plan',
        summary: 'Disabled by admin.',
        missingGaps: [],
        nextSteps: [],
        items: [{ title: 'Item', phase: 'Launch', category: 'Social Media Designs', deliverableSummary: 'x', timelineWindow: 'Now', priority: 'Must-Have' }],
      },
      draftBrief: {
        title: 'Blocked Brief',
        category: 'Social Media Designs',
        objective: 'Should be stripped',
        deliverableType: 'Post',
      },
    },
    context: artistCtx,
    capabilities: {
      creativeDiscovery: true,
      campaignPlanning: false,
      briefGeneration: false,
      resourceRecommendations: false,
      membershipGuidance: false,
    },
    workspace: artistWs as unknown as Record<string, unknown>,
  });
  assert.equal(gatedOutput.activePlan, null);
  assert.equal(gatedOutput.activeBrief, null);
  assert.equal(gatedOutput.recommendedResources.length, 0);

  const sanitizedAdmin = engine.sanitizeConciergeSettingsInput(
    {
      enabled: false,
      rateLimitPerMinute: 12,
      dailyRequestCapPerWorkspace: 80,
      maxMessagesPerThread: 50,
      requireEntitledMembership: true,
      allowedAudiences: { artist: true, brand: false },
    },
    engine.DEFAULT_CONCIERGE_SETTINGS_SERVER,
  );
  assert.equal(sanitizedAdmin.enabled, false);
  assert.equal(sanitizedAdmin.rateLimitPerMinute, 12);
  assert.equal(sanitizedAdmin.dailyRequestCapPerWorkspace, 80);
  assert.equal(sanitizedAdmin.allowedAudiences.brand, false);

  assert.throws(() =>
    engine.sanitizeConciergeSettingsInput(
      { rateLimitPerMinute: 999 },
      engine.DEFAULT_CONCIERGE_SETTINGS_SERVER,
    ),
  );

  console.log('[CONCIERGE TEST 6] Membership guidance (paid add-on vs active allowance vs currency)');
  const brandSnapshot = engine.buildWorkspaceMembershipSnapshot({
    workspace: brandWs as unknown as Record<string, unknown>,
    paymentSettings: {
      defaultCurrency: 'NGN',
      extraRequestPriceNGN: 25000,
      extraRequestPriceUSD: 25,
      extraRequestCredits: 2,
    },
  });
  assert.equal(brandSnapshot.hasEntitledMembership, true);
  assert.equal(brandSnapshot.requestsRemaining, 0);
  assert.equal(brandSnapshot.extraRequestsRemaining, 1);
  assert.equal(brandSnapshot.recommendedAction, 'use_addon');
  assert.match(brandSnapshot.extraRequestPriceFormatted || '', /25,000|NGN|₦/);

  console.log('[CONCIERGE TEST 7] Client brief building, validation, payload formatting & Monthly Plan mapping');
  const briefDraft = conciergeLib.createBriefDraftFromPlanItem({
    item: verifiedArtistOut.activePlan!.items[0],
    workspace: artistWs,
    isArtist: true,
    linkedProductTitle: 'Nightshift Single Rollout Pack',
    targetDate: '2026-12-15',
  });
  const validCheck = conciergeLib.validateConciergeBriefDraft({ brief: briefDraft, isArtist: true });
  assert.equal(validCheck.valid, true);
  const projectPayload = conciergeLib.formatConciergeBriefToProjectPayload({
    brief: briefDraft,
    workspace: artistWs,
    isArtist: true,
  });
  assert.equal(projectPayload.workspaceId, artistWs.id);
  assert.match(projectPayload.description, /Midnight Echoes|Master Cover Artwork/);

  const badBrief = { ...briefDraft, dueDate: '12/15/2026' };
  const invalidCheck = conciergeLib.validateConciergeBriefDraft({ brief: badBrief, isArtist: true });
  assert.equal(invalidCheck.valid, false);

  const mappedContent = conciergeLib.mapPlanItemToStudioContentItem({
    item: verifiedArtistOut.activePlan!.items[0],
    isArtist: true,
    linkedReleaseId: 'rel_1',
  });
  assert.equal(mappedContent.phase, 'Pre-release');
  assert.equal(mappedContent.status, 'Draft');
  assert.equal(mappedContent.releaseId, 'rel_1');

  console.log('[CONCIERGE TEST 8] Industry-aware starters, Client OS tab, and 8-pillar Admin HQ preservation');
  const artistStarters = conciergeLib.getConciergeStarterPrompts({ isArtist: true });
  assert.ok(artistStarters.some(s => /single|EP|release/i.test(s.label)));
  const foodStarters = conciergeLib.getConciergeStarterPrompts({
    isArtist: false,
    industryOrGenre: 'Restaurant / Food & Hospitality',
  });
  assert.ok(foodStarters.some(s => /restaurant|menu|hospitality/i.test(s.label + s.prompt)));

  const clientArtistExp = clientOS.resolveClientExperience('Artist', 'Artist');
  assert.ok(clientArtistExp.navGroups[0].items.some(i => i.id === 'creative-department'));
  assert.equal(clientOS.resolveClientRoute('concierge', true).primaryTab, 'creative-department');
  assert.equal(clientOS.resolveClientRoute('concierge', true).creativeDeptTab, 'concierge');
  assert.equal(adminNav.ADMIN_HQ_SECTIONS.length, 8, 'Admin HQ must preserve exactly 8 canonical pillars');
  const platformCfg = adminNav.getAdminSectionConfig('platform-settings');
  assert.ok(platformCfg.subTabs?.includes('concierge'));

  console.log('[CONCIERGE TEST 9] Security rules, Gemini model/User-Agent, & confirmation gate verification');
  const rulesSrc = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.match(rulesSrc, /match \/conciergeThreads\/\{threadId\}/);
  assert.match(rulesSrc, /!isPlatformAdmin\(\)/, 'conciergeThreads rule must prevent admin browsing of private client threads');
  assert.match(rulesSrc, /match \/conciergeUsageLogs\/\{logId\}[\s\S]*allow write: if false;/);
  assert.match(rulesSrc, /match \/conciergeRateLimits\/\{workspaceId\}[\s\S]*allow read, write: if false;/);
  assert.match(rulesSrc, /documentId == 'concierge'/);

  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'functions/src/conciergeEngine.ts'), 'utf8');
  assert.match(engineSrc, /'gemini-4-hydrogen'/);
  assert.match(engineSrc, /'User-Agent': 'aistudio-build'/);

  const fnSrc = fs.readFileSync(path.resolve(process.cwd(), 'functions/src/conciergeFunctions.ts'), 'utf8');
  assert.match(fnSrc, /data\?\.confirmedByUser !== true/);
  assert.match(fnSrc, /executeProductionRequest\(/);

  console.log('ALL AI CREATIVE CONCIERGE UNIT TESTS PASSED');
  process.exit(0);
}

run().catch(err => {
  console.error('Concierge unit test failed:', err);
  process.exit(1);
});
