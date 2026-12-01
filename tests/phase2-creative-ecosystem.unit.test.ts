/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KEEDOHUB — Phase 2 Creative Department & Resource Ecosystem Unit Tests
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
import type { CreativeCatalogSeed } from '../src/data/creativeCatalogSeeds';
import type { CreativeProduct } from '../src/types/creativeProduct';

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

function readWorkspaceFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function hydrateSeed(seed: CreativeCatalogSeed): CreativeProduct {
  return {
    ...seed,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    createdBy: 'admin-1',
    updatedBy: 'admin-1',
  };
}

async function run() {
  const { CREATIVE_CATALOG_SEEDS, STARTER_CREATIVE_DROPS } = await import(
    '../src/data/creativeCatalogSeeds'
  );
  const {
    ARTIST_PLATFORMS,
    BRAND_CREATIVE_GOALS,
    BRAND_INDUSTRY_VERTICALS,
    getDynamicBriefSchema,
    scoreProductForWorkspaceProfile,
  } = await import('../src/lib/industryTaxonomy');
  const {
    STREAMING_PLATFORM_DIMENSIONS,
    getProductAudienceAuditBadge,
    getProductDownloadStatusSummary,
    isAmbiguousProductClassification,
    isClientEligibleForProductDownload,
    isClientEligibleForProductView,
    matchesProductAudience,
  } = await import('../src/lib/creativeProductAccess');
  const {
    normalizeLegacyProductForDepartment,
    validateCuratedPackIntegrity,
    validateProductForPublish,
  } = await import('../src/lib/creativeProducts');
  const { resolvePackDesignsForProduct, resolveProductPreviewGallery } = await import(
    '../src/lib/creativeResourcePreviews'
  );
  const { ADMIN_HQ_SECTIONS, classifyCreativeProductSegment } = await import(
    '../src/lib/adminHQNavigation'
  );
  const {
    generateEditableProductSvgBlob,
    generateStructuredDocumentPdfBlob,
    packageMultipleProductsZip,
    packageProductDeliverablesZip,
    renderSvgStringToRasterBlob,
  } = await import('../src/lib/productPackager');
  const { buildFlagshipArtworkSvgString, FLAGSHIP_ARTWORKS_BY_ID } = await import(
    '../src/data/flagshipPackArtworks'
  );
  const { default: JSZip } = await import('jszip');
  const { isServerProductEligibleForWorkspace } = await import('../functions/src/conciergeEngine');
  const { DEFAULT_PAYMENT_SETTINGS } = await import('../functions/src/subscriptionEngine');

  const allProducts = CREATIVE_CATALOG_SEEDS.map(hydrateSeed);
  assert.ok(allProducts.length >= 60, `Expected full Creative Department catalog, got ${allProducts.length}`);

  // 1. Zero client-facing 'Shared' or 'Miscellaneous' resources; strict Artist vs Brand isolation
  const sharedOrMiscSeeds = CREATIVE_CATALOG_SEEDS.filter(
    seed =>
      (seed.audience as string) === 'Shared' ||
      (seed.audience as string) === 'Miscellaneous' ||
      seed.category === 'Shared Utilities' ||
      seed.category === 'Miscellaneous',
  );
  assert.equal(sharedOrMiscSeeds.length, 0, 'Catalog seeds must contain zero Shared or Miscellaneous items');

  const sharedDrops = STARTER_CREATIVE_DROPS.filter(
    drop => (drop.audience as string) === 'Shared' || (drop.audience as string) === 'Miscellaneous',
  );
  assert.equal(sharedDrops.length, 0, 'Starter drops must target only Artist or Brand & Business');

  // Verify fail-closed audience matching
  assert.equal(matchesProductAudience('Shared', 'Artist'), false);
  assert.equal(matchesProductAudience('Shared', 'Brand'), false);
  assert.equal(matchesProductAudience('Miscellaneous', 'Artist'), false);
  assert.equal(matchesProductAudience('', 'Brand'), false);
  assert.equal(matchesProductAudience(undefined, 'Artist'), false);
  assert.equal(matchesProductAudience('Artist', 'Brand'), false);
  assert.equal(matchesProductAudience('Brand & Business', 'Artist'), false);
  assert.equal(matchesProductAudience('Artist', 'Artist'), true);
  assert.equal(matchesProductAudience('Brand', 'Brand'), true);
  assert.equal(matchesProductAudience('Business', 'Brand'), true);
  assert.equal(matchesProductAudience('Brand & Business', 'Brand'), true);

  // Verify fail-closed scoring & client eligibility for Shared / invalid audience
  const hypotheticalShared = hydrateSeed({
    ...CREATIVE_CATALOG_SEEDS[0],
    id: 'prod-legacy-shared-test',
    audience: 'Shared',
    category: 'Shared Utilities',
  });
  assert.equal(
    isClientEligibleForProductView({
      product: hypotheticalShared,
      clientBucket: 'Artist',
      workspaceId: 'ws-artist-1',
    }),
    false,
  );
  assert.equal(
    isClientEligibleForProductView({
      product: hypotheticalShared,
      clientBucket: 'Brand',
      workspaceId: 'ws-brand-1',
    }),
    false,
  );
  assert.equal(
    scoreProductForWorkspaceProfile({
      product: hypotheticalShared,
      isArtist: true,
      primarySpecialization: 'Afrobeats',
      platforms: ['Spotify'],
    }),
    0,
  );
  assert.equal(
    scoreProductForWorkspaceProfile({
      product: hypotheticalShared,
      isArtist: false,
      primarySpecialization: 'Technology & SaaS',
    }),
    0,
  );

  // Server-side concierge eligibility also fails closed on Shared
  const serverSharedCheck = isServerProductEligibleForWorkspace({
    product: hypotheticalShared as unknown as Record<string, unknown>,
    workspace: { id: 'ws-1', activePackageIds: [], purchasedProductIds: [] },
    department: 'Artist',
    paymentSettings: DEFAULT_PAYMENT_SETTINGS,
  });
  assert.equal(serverSharedCheck.visible, false);
  assert.equal(serverSharedCheck.isUnlocked, false);

  // 2. Complete Artist Ecosystem coverage (including SoundCloud + Merchandise/Apparel + DSPs + Gospel)
  for (const platform of [
    'Spotify',
    'Apple Music',
    'SoundCloud',
    'Audiomack',
    'Boomplay',
    'YouTube & YouTube Music',
    'TikTok',
  ] as const) {
    assert.ok(ARTIST_PLATFORMS.includes(platform), `ARTIST_PLATFORMS missing ${platform}`);
  }
  assert.ok(
    STREAMING_PLATFORM_DIMENSIONS.some(d => d.platform.toLowerCase().includes('soundcloud')),
    'STREAMING_PLATFORM_DIMENSIONS must include SoundCloud specs',
  );

  const artistIds = new Set(allProducts.filter(p => p.audience === 'Artist').map(p => p.id));
  for (const requiredArtistId of [
    'prod-spotify-release-visual-pack',
    'prod-apple-music-promo-pack',
    'prod-soundcloud-promo-pack',
    'prod-audiomack-promo-pack',
    'prod-boomplay-promo-pack',
    'prod-youtube-music-promo-pack',
    'prod-single-release-pack',
    'prod-album-release-pack',
    'prod-artist-epk-press-kit',
    'prod-artist-posters-tour-graphics',
    'prod-artist-merch-apparel-pack',
    'prod-artist-tiktok-promo-pack',
    'prod-gospel-worship-release-pack',
    'prod-artist-dsp-safezone-grids',
    'prod-artist-vinyl-print-bleed-guide',
    'prod-artist-release-checklist-credits',
  ]) {
    assert.ok(artistIds.has(requiredArtistId), `Missing Artist ecosystem pack: ${requiredArtistId}`);
  }

  // 3. Complete Brand Ecosystem coverage (all 18 Brand verticals + 4 new packs + packaging/signage + churches)
  assert.equal(BRAND_INDUSTRY_VERTICALS.length, 18, 'Expected all 18 Brand industry verticals');
  for (const vertical of ['Automotive', 'Agriculture', 'Finance', 'Construction'] as const) {
    assert.ok(BRAND_INDUSTRY_VERTICALS.includes(vertical), `Missing Brand vertical: ${vertical}`);
    const schema = getDynamicBriefSchema({
      isArtist: false,
      category: 'Brand Identity',
      primarySpecialization: vertical,
    });
    assert.ok(schema.fields.length >= 2, `Expected dynamic brief schema fields for ${vertical}`);
    assert.ok(schema.suggestedDeliverables.length >= 3, `Expected suggested deliverables for ${vertical}`);
  }
  assert.ok(BRAND_CREATIVE_GOALS.includes('Seasonal Drops & Product Packaging'));

  const brandIds = new Set(
    allProducts.filter(p => matchesProductAudience(p.audience, 'Brand')).map(p => p.id),
  );
  for (const requiredBrandId of [
    'prod-brand-logo-systems-pack',
    'prod-brand-packaging-signage-pack',
    'prod-industry-automotive-pack',
    'prod-industry-agriculture-pack',
    'prod-industry-finance-fintech-pack',
    'prod-industry-construction-pack',
    'prod-industry-church-ministry-pack',
    'prod-industry-restaurant-hospitality-pack',
    'prod-product-catalogues-pack',
    'prod-company-profile-booklet',
    'prod-invoices-receipts-suite',
    'prod-brand-social-safezone-grids',
    'prod-brand-print-bleed-cmyk-guide',
    'prod-brand-typography-pairing-specimens',
    'prod-brand-campaign-launch-checklist',
  ]) {
    assert.ok(brandIds.has(requiredBrandId), `Missing Brand ecosystem pack: ${requiredBrandId}`);
  }

  // 4. Genuine visual previews & zero broken fallback boxes across 100% of catalog products
  for (const product of allProducts) {
    assert.ok(
      product.previewImageUrl && product.previewImageUrl.trim().length > 0,
      `${product.id} missing previewImageUrl`,
    );
    const slides = resolvePackDesignsForProduct(product);
    assert.ok(slides.length >= 1, `${product.id} must resolve at least 1 visual artboard slide`);
    for (const slide of slides) {
      assert.ok(slide.previewUrl && slide.previewUrl.length > 0, `${product.id} slide ${slide.id} missing previewUrl`);
      assert.ok(
        !slide.previewUrl.includes('CREATIVE ASSET PREVIEW'),
        `${product.id} slide ${slide.id} should not render placeholder banner text`,
      );
    }
    const gallery = resolveProductPreviewGallery(product);
    assert.ok(gallery.length >= 2, `${product.id} gallery must contain primary + layout/spec slides`);
  }

  // 5. Honest access distinction: Free vs IncludedInPackage vs RequestRequired vs Purchased
  const freeArtistProd = allProducts.find(p => p.accessType === 'Free' && p.audience === 'Artist')!;
  const requestOnlyBrandProd = allProducts.find(p => p.id === 'prod-brand-logo-systems-pack')!;
  const includedPkgProd = allProducts.find(p => p.id === 'prod-soundcloud-promo-pack')!;
  const merchPurchaseProd = allProducts.find(p => p.id === 'prod-artist-merch-apparel-pack')!;

  assert.equal(requestOnlyBrandProd.accessType, 'RequestRequired');
  const reqSummary = getProductDownloadStatusSummary({
    product: requestOnlyBrandProd,
    clientBucket: 'Brand',
    workspaceId: 'ws-brand-1',
  });
  assert.equal(reqSummary.canDownload, false);
  assert.equal(reqSummary.state, 'request-required');

  const freeSummary = getProductDownloadStatusSummary({
    product: freeArtistProd,
    clientBucket: 'Artist',
    workspaceId: 'ws-artist-1',
  });
  assert.equal(freeSummary.canDownload, true);
  assert.equal(freeSummary.state, 'free-catalog');
  assert.ok(freeSummary.explanation.includes('Creative Department'));

  // IncludedInPackage is locked when workspace has no matching package/subscription
  assert.equal(
    isClientEligibleForProductDownload({
      product: includedPkgProd,
      clientBucket: 'Artist',
      workspaceId: 'ws-artist-1',
      activePackageIds: [],
    }),
    false,
  );
  // Unlocked when matching package is active
  assert.equal(
    isClientEligibleForProductDownload({
      product: includedPkgProd,
      clientBucket: 'Artist',
      workspaceId: 'ws-artist-1',
      activePackageIds: ['pkg-music-promo-deluxe'],
    }),
    true,
  );
  // Unlocked when workspace purchased the product individually
  assert.equal(
    isClientEligibleForProductDownload({
      product: merchPurchaseProd,
      clientBucket: 'Artist',
      workspaceId: 'ws-artist-1',
      purchasedProductIds: ['prod-artist-merch-apparel-pack'],
    }),
    true,
  );

  // 6. Publish gate & Admin Audit helpers
  assert.equal(validateProductForPublish(hypotheticalShared).valid, false);
  const badMisc = hydrateSeed({
    ...CREATIVE_CATALOG_SEEDS[0],
    id: 'prod-bad-misc',
    audience: 'Brand',
    category: 'Miscellaneous',
  });
  assert.equal(validateProductForPublish(badMisc).valid, false);

  const missingIndustry = {
    ...requestOnlyBrandProd,
    id: 'prod-industry-test-pack',
    industryTag: '',
  };
  assert.equal(validateProductForPublish(missingIndustry).valid, false);

  const missingFormats = {
    ...requestOnlyBrandProd,
    supportedFormats: [],
  };
  assert.equal(validateProductForPublish(missingFormats).valid, false);

  assert.equal(isAmbiguousProductClassification(hypotheticalShared), true);
  assert.equal(getProductAudienceAuditBadge(hypotheticalShared).status, 'ambiguous-audience');
  assert.equal(isAmbiguousProductClassification(requestOnlyBrandProd), false);
  assert.equal(validateCuratedPackIntegrity(includedPkgProd).valid, true);

  // Cross-department mismatch detection & legacy migration normalization
  const crossDeptMismatch = hydrateSeed({
    ...CREATIVE_CATALOG_SEEDS[0],
    id: 'prod-cross-dept-mismatch',
    audience: 'Artist',
    productFamily: 'Brand Identity',
    category: 'Brand Identity',
  });
  assert.equal(isAmbiguousProductClassification(crossDeptMismatch), true);
  assert.equal(getProductAudienceAuditBadge(crossDeptMismatch).status, 'ambiguous-audience');

  const migratedArtist = normalizeLegacyProductForDepartment(
    {
      ...hypotheticalShared,
      status: 'Published',
      productFamily: 'Shared Utilities & Studio Guides',
      category: 'Shared Utilities',
      files: [],
      instantStudioPackEligible: true,
    },
    'Artist',
  );
  assert.equal(migratedArtist.normalized.audience, 'Artist');
  assert.equal(migratedArtist.normalized.category, 'Artist Branding & Press');
  assert.equal(migratedArtist.normalized.productFamily, 'Artist Branding & Press');
  assert.equal(isAmbiguousProductClassification(migratedArtist.normalized), false);
  assert.equal(migratedArtist.demotedToDraft, false);

  const migratedIncompleteBrand = normalizeLegacyProductForDepartment(
    {
      ...hypotheticalShared,
      status: 'Published',
      previewImageUrl: '',
      deliverablesSummary: [],
      dimensionSpecs: [],
      files: [],
      instantStudioPackEligible: false,
    },
    'Brand & Business',
  );
  assert.equal(migratedIncompleteBrand.normalized.audience, 'Brand & Business');
  assert.equal(migratedIncompleteBrand.normalized.category, 'Brand Identity');
  assert.equal(migratedIncompleteBrand.demotedToDraft, true);
  assert.equal(migratedIncompleteBrand.normalized.status, 'Draft');

  // Every Free and IncludedInPackage catalog seed must have downloadable deliverables or instantStudioPackEligible
  const nonDownloadableActiveSeeds = allProducts.filter(
    p =>
      (p.accessType === 'Free' || p.accessType === 'IncludedInPackage') &&
      (p.files || []).length === 0 &&
      p.instantStudioPackEligible !== true,
  );
  assert.equal(
    nonDownloadableActiveSeeds.length,
    0,
    `Every Free/IncludedInPackage seed must be export-ready: ${nonDownloadableActiveSeeds.map(p => p.id).join(', ')}`,
  );

  // Admin HQ preserves all 8 sections + uses Audit & Legacy migration framing
  assert.equal(ADMIN_HQ_SECTIONS.length, 8);
  const productsSection = ADMIN_HQ_SECTIONS.find(s => s.id === 'creative-products');
  assert.ok(productsSection?.subtitle.includes('Audit & Legacy migration'));
  assert.equal(classifyCreativeProductSegment('Shared'), 'shared');
  assert.equal(classifyCreativeProductSegment('Artist'), 'artist');
  assert.equal(classifyCreativeProductSegment('Brand & Business'), 'brand');

  // 7. Brand Industry Coverage & Dynamic Schemas (All 18 verticals including 'Other')
  assert.equal(BRAND_INDUSTRY_VERTICALS.length, 18, 'Must maintain exactly 18 Brand industry verticals');
  for (const vertical of BRAND_INDUSTRY_VERTICALS) {
    const matchingProducts = allProducts.filter(
      p =>
        (p.audience === 'Brand' || p.audience === 'Business' || p.audience === 'Brand & Business') &&
        (p.industryTag === vertical || (p.industryTags || []).includes(vertical)),
    );
    assert.ok(
      matchingProducts.length > 0,
      `Vertical "${vertical}" must have at least one categorized Brand Creative Product (found 0)`,
    );

    const schema = getDynamicBriefSchema({
      isArtist: false,
      category: 'Brand Identity',
      primarySpecialization: vertical,
    });
    assert.ok(schema.schemaId, `Vertical "${vertical}" must produce valid schemaId`);
    assert.ok(schema.fields.length >= 3, `Vertical "${vertical}" must have structured intake fields`);
    assert.ok(schema.suggestedPlatforms.length > 0, `Vertical "${vertical}" must have suggested platforms`);
    assert.ok(schema.suggestedDeliverables.length > 0, `Vertical "${vertical}" must have suggested deliverables`);

    const score = scoreProductForWorkspaceProfile({
      product: matchingProducts[0],
      isArtist: false,
      primarySpecialization: vertical,
    });
    assert.ok(
      score > 0,
      `Workspace specializing in "${vertical}" must score positively for its matching products (got ${score})`,
    );
  }

  // 8. Real Product Deliverable & Export Execution Verification (PDF, SVG, ZIP)
  // A. PDF Generation
  const pdfBlob = generateStructuredDocumentPdfBlob(requestOnlyBrandProd, 'Brand Studio', {
    id: 'var-1',
    label: 'Dark Studio Edition',
    paletteMode: 'Dark Studio',
    format: 'PDF',
  });
  assert.ok(pdfBlob.size > 5000, `PDF size should be substantial (got ${pdfBlob.size} bytes)`);
  const pdfArrayBuffer = await pdfBlob.arrayBuffer();
  const pdfHeader = Buffer.from(pdfArrayBuffer.slice(0, 8)).toString('utf8');
  assert.ok(pdfHeader.startsWith('%PDF-'), `PDF header must start with %PDF- (got ${pdfHeader})`);

  // B. Editable Product Master SVG Generation
  const editableSvgBlob = generateEditableProductSvgBlob(requestOnlyBrandProd);
  const editableSvgText = await editableSvgBlob.text();
  assert.ok(editableSvgText.includes('KEEDOHUB CREATIVE DEPARTMENT'), 'Editable SVG must brand KeedoHub Creative Dept');
  assert.ok(editableSvgText.includes('<svg xmlns="http://www.w3.org/2000/svg"'), 'Valid SVG root tag');
  assert.ok(editableSvgText.includes(requestOnlyBrandProd.title.slice(0, 30)), 'Editable SVG must include product title');

  // C. Flagship Vector Artboard SVG Generation (Zero NaN / Zero Syntax Errors across all 68 packs)
  for (const prod of allProducts) {
    const slides = resolvePackDesignsForProduct(prod);
    assert.ok(slides.length >= 3, `Every pack must have at least 3 slides (pack ${prod.id})`);
    for (const slide of slides) {
      if (slide.artworkId && FLAGSHIP_ARTWORKS_BY_ID[slide.artworkId]) {
        const spec = FLAGSHIP_ARTWORKS_BY_ID[slide.artworkId];
        const svgStr = buildFlagshipArtworkSvgString(spec);
        assert.ok(!svgStr.includes('NaN'), `Flagship artwork ${spec.artworkId} SVG has NaN`);
        assert.ok(svgStr.startsWith('<svg') && svgStr.endsWith('</svg>'), `Flagship artwork ${spec.artworkId} must be complete XML`);
      }
    }
  }

  // D. Single Pack Deliverables ZIP Archive Generation
  const singleZipBlob = await packageProductDeliverablesZip({
    product: freeArtistProd,
    includeDocumentPdf: true,
    workspaceLabel: 'Artist Studio',
    svgArtboards: [
      {
        id: 'art-01',
        title: 'Single Cover Master',
        svgString: '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="1000" height="1000" fill="#000"/></svg>',
        width: 1000,
        height: 1000,
      },
    ],
  });
  assert.ok(singleZipBlob.size > 2000, `Single ZIP blob should be > 2000 bytes (got ${singleZipBlob.size})`);
  const parsedSingleZip = await JSZip.loadAsync(await singleZipBlob.arrayBuffer());
  const singleZipFiles = Object.keys(parsedSingleZip.files);
  assert.ok(singleZipFiles.includes('00_PACK_SPECIFICATIONS.txt'), 'ZIP must include 00_PACK_SPECIFICATIONS.txt');
  assert.ok(singleZipFiles.some(f => f.startsWith('01_') && f.endsWith('.pdf')), 'ZIP must include studio PDF');
  assert.ok(singleZipFiles.some(f => f.startsWith('02_') && f.endsWith('.svg')), 'ZIP must include editable master SVG');
  assert.ok(singleZipFiles.some(f => f.startsWith('03_templates/') && f.endsWith('.svg')), 'ZIP must include 03_templates/ vector SVG');

  // E. Batch Collection ZIP Archive Generation (Entitlement-Aware)
  const batchZipResult = await packageMultipleProductsZip({
    products: [freeArtistProd, requestOnlyBrandProd],
    eligibilityContext: {
      clientBucket: 'Artist',
      workspaceId: 'ws-artist-1',
      activePackageIds: [],
      purchasedProductIds: [],
    },
    workspaceLabel: 'Artist Collection',
  });
  assert.equal(batchZipResult.includedProductIds.length, 1, 'Only freeArtistProd should be included for Artist client');
  assert.equal(batchZipResult.includedProductIds[0], freeArtistProd.id);
  assert.equal(batchZipResult.skippedProductIds.length, 1, 'requestOnlyBrandProd should be skipped due to entitlement');
  assert.equal(batchZipResult.skippedProductIds[0], requestOnlyBrandProd.id);

  const parsedBatchZip = await JSZip.loadAsync(await batchZipResult.blob.arrayBuffer());
  const manifestFile = parsedBatchZip.file('00_COLLECTION_MANIFEST.txt');
  assert.ok(manifestFile, 'Batch ZIP must contain 00_COLLECTION_MANIFEST.txt');
  const manifestContent = await manifestFile.async('text');
  assert.ok(manifestContent.includes('[INCLUDED]'), 'Manifest must list [INCLUDED]');
  assert.ok(manifestContent.includes('[SKIPPED - ENTITLEMENT REQUIRED]'), 'Manifest must list [SKIPPED - ENTITLEMENT REQUIRED]');

  // F. Non-DOM Node Raster Blob Rejection Verification
  await assert.rejects(
    async () => {
      await renderSvgStringToRasterBlob('<svg width="100" height="100"></svg>');
    },
    /browser Canvas environment/,
    'renderSvgStringToRasterBlob must throw informative error outside browser DOM',
  );

  // 8. Static architecture checks across client UI, rules, and backend
  const clientFiles = [
    'src/components/client/ClientCreativeHub.tsx',
    'src/components/client/ClientWorkspace.tsx',
    'src/components/client/WorkspaceStudioHub.tsx',
    'src/components/client/ClientStudio.tsx',
    'src/components/client/ClientBillingCenter.tsx',
    'src/components/client/CreativeConcierge.tsx',
    'src/components/studio/CreativeProjectStarterModal.tsx',
    'src/components/billing/CheckoutModal.tsx',
  ];
  for (const rel of clientFiles) {
    const src = readWorkspaceFile(rel);
    assert.ok(!src.includes('Shared Utilities'), `${rel} must not contain 'Shared Utilities' UI copy`);
    assert.ok(!src.includes('Creative Hub'), `${rel} must use 'Creative Department' instead of 'Creative Hub'`);
    assert.ok(!src.includes('DesignCanvasEditor'), `${rel} must never mount DesignCanvasEditor for clients`);
    assert.ok(!src.includes('snap-x'), `${rel} must not use horizontal snap-x carousels`);
  }

  const clientHubSrc = readWorkspaceFile('src/components/client/ClientCreativeHub.tsx');
  assert.ok(!clientHubSrc.includes("'Shared'"), 'ClientCreativeHub must never query or filter by Shared audience');
  assert.ok(!clientHubSrc.includes('SHARED_PRODUCT_FAMILIES'), 'ClientCreativeHub must not use SHARED_PRODUCT_FAMILIES');

  const clientWsSrc = readWorkspaceFile('src/components/client/ClientWorkspace.tsx');
  assert.ok(!clientWsSrc.includes("'Shared'"), 'ClientWorkspace must never include Shared in creativeProducts queries');

  const firestoreRules = readWorkspaceFile('firestore.rules');
  assert.ok(!firestoreRules.includes("audience == 'Shared'"), 'firestore.rules must block client reads of Shared creativeProducts');
  assert.ok(
    firestoreRules.includes('validCreativeProduct(') && firestoreRules.includes("'Miscellaneous'"),
    'firestore.rules must prevent publishing Shared or Miscellaneous creativeProducts',
  );

  const storageRules = readWorkspaceFile('storage.rules');
  assert.ok(!storageRules.includes("audience == 'Shared'"), 'storage.rules must block client reads of Shared creativeProducts deliverables');

  const functionsIndex = readWorkspaceFile('functions/src/index.ts');
  assert.ok(
    functionsIndex.includes('matchesClientAudienceServer') && !functionsIndex.includes("if (audience === 'Shared') return true;"),
    'Backend callable must fail closed on Shared products',
  );

  console.log('✓ Phase 2 Creative Department & Resource Ecosystem tests passed.');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
