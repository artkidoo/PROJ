import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';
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

async function run() {
  const { CREATIVE_CATALOG_SEEDS } = await import('../src/data/creativeCatalogSeeds');
  const {
    CURATED_ARTIST_DOCUMENTS,
    CURATED_BRAND_DOCUMENTS,
    buildDocumentSpreadSvgDataUrl,
  } = await import('../src/data/curatedDocumentCatalog');
  const {
    validateCuratedPackIntegrity,
    validateProductForPublish,
  } = await import('../src/lib/creativeProducts');
  const { resolvePackDesignsForProduct, resolveProductPreviewGallery } = await import(
    '../src/lib/creativeResourcePreviews'
  );
  const {
    buildDocumentRequestPrefill,
    buildPackCustomizationPrefill,
    filterAndPaginateProducts,
    scoreProductForIndustry,
  } = await import('../src/lib/clientOS');

  // 1. All Creative Catalog Seeds (>= 53) pass publish & curated pack integrity gates
  assert.ok(CREATIVE_CATALOG_SEEDS.length >= 53, `Expected at least 53 curated catalog seeds, got ${CREATIVE_CATALOG_SEEDS.length}`);

  for (const seed of CREATIVE_CATALOG_SEEDS) {
    const product: CreativeProduct = {
      ...seed,
      id: seed.id,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      createdBy: 'admin-test',
      updatedBy: 'admin-test',
    };

    const publishCheck = validateProductForPublish(product);
    assert.ok(
      publishCheck.valid,
      `Seed ${seed.id} failed validateProductForPublish: ${publishCheck.missingRequirements.join(', ')}`,
    );

    const packCheck = validateCuratedPackIntegrity(product);
    assert.ok(
      packCheck.valid,
      `Seed ${seed.id} failed validateCuratedPackIntegrity: ${packCheck.missingRequirements.join(', ')}`,
    );
    assert.ok(
      (product.packItems || []).length >= 3,
      `Seed ${seed.id} should include at least 3 curated pack designs`,
    );

    const slides = resolvePackDesignsForProduct(product);
    assert.ok(slides.length >= 3, `Seed ${seed.id} resolved fewer than 3 pack design slides`);
    for (const slide of slides) {
      assert.ok(
        slide.previewUrl.startsWith('data:image/svg+xml') || slide.previewUrl.length > 10,
        `Seed ${seed.id} slide ${slide.id} missing valid previewUrl`,
      );
    }

    const gallery = resolveProductPreviewGallery(product);
    assert.ok(gallery.length >= 4, `Seed ${seed.id} gallery should include showcase + pack slides + spec sheet`);
  }

  // 2. Flagship Packs — 7 Curated Packs containing 56 Art-Directed Visual Designs
  const { FLAGSHIP_ARTWORK_SPECS, FLAGSHIP_ARTWORKS_BY_ID } = await import(
    '../src/data/flagshipPackArtworks'
  );
  assert.ok(
    FLAGSHIP_ARTWORK_SPECS.length >= 56,
    `Expected at least 56 flagship pack artwork specs, got ${FLAGSHIP_ARTWORK_SPECS.length}`,
  );

  const expectedFlagshipCounts: Record<string, number> = {
    'prod-single-release-pack': 10,
    'prod-ep-release-pack': 9,
    'prod-artist-identity-pack': 7,
    'prod-industry-restaurant-hospitality-pack': 8,
    'prod-industry-fashion-apparel-pack': 8,
    'prod-industry-beauty-salon-kit': 7,
    'prod-brand-logo-systems-pack': 7,
  };

  let flagshipTotalCount = 0;
  const seenArtworkIds = new Set<string>();
  for (const [packId, expectedCount] of Object.entries(expectedFlagshipCounts)) {
    const seed = CREATIVE_CATALOG_SEEDS.find(s => s.id === packId);
    assert.ok(seed, `Missing flagship pack seed ${packId}`);
    const product: CreativeProduct = {
      ...seed,
      id: seed.id,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      createdBy: 'admin-test',
      updatedBy: 'admin-test',
    };
    assert.equal(
      product.packItems?.length,
      expectedCount,
      `Flagship pack ${packId} expected ${expectedCount} packItems`,
    );

    const slides = resolvePackDesignsForProduct(product);
    assert.equal(
      slides.length,
      expectedCount,
      `Flagship pack ${packId} resolved ${slides.length} slides instead of ${expectedCount}`,
    );

    const seenTitles = new Set<string>();
    for (const slide of slides) {
      assert.equal(slide.sourceKind, 'flagship-artboard', `Slide ${slide.id} must resolve as flagship-artboard`);
      assert.ok(slide.artworkId && FLAGSHIP_ARTWORKS_BY_ID[slide.artworkId], `Missing artwork spec ${slide.artworkId}`);
      assert.ok(!seenArtworkIds.has(slide.artworkId), `Duplicate artworkId ${slide.artworkId}`);
      seenArtworkIds.add(slide.artworkId);
      assert.ok(!seenTitles.has(slide.title), `Duplicate design title ${slide.title} in pack ${packId}`);
      seenTitles.add(slide.title);
      assert.ok(slide.previewUrl.startsWith('data:image/svg+xml'), `Slide ${slide.artworkId} must yield valid SVG URI`);
      assert.ok(slide.artDirectionNote && slide.artDirectionNote.length > 10, `Missing artDirectionNote on ${slide.artworkId}`);
      flagshipTotalCount += 1;
    }
  }
  assert.equal(flagshipTotalCount, 56, 'Expected 56 total designs across the 7 flagship packs');

  // 3. Curated Artist (16) & Brand (16) Document Suites generate visual spreads & request prefills
  assert.equal(CURATED_ARTIST_DOCUMENTS.length, 16, 'Expected 16 curated artist document suites');
  assert.equal(CURATED_BRAND_DOCUMENTS.length, 16, 'Expected 16 curated brand document suites');

  for (const suite of [...CURATED_ARTIST_DOCUMENTS, ...CURATED_BRAND_DOCUMENTS]) {
    const spreadUrl = buildDocumentSpreadSvgDataUrl(suite, 'Keedo Artist Studio', {
      primary: '#111116',
      accent: '#FF1E1E',
    });
    assert.ok(
      spreadUrl.startsWith('data:image/svg+xml'),
      `Document suite ${suite.id} must produce SVG spread data URI`,
    );

    const prefill = buildDocumentRequestPrefill({
      suite,
      workspaceName: 'Test Workspace',
      answers: { note: 'Sample brief intake' },
      linkedRelease: suite.audience === 'Artist' ? { id: 'rel-1', title: 'Midnight Echoes' } : null,
      brandTokensSummary: suite.audience === 'Brand' ? 'Primary #FF1E1E' : undefined,
    });
    assert.ok(prefill.title.includes(suite.title), `Prefill title missing suite title for ${suite.id}`);
    assert.ok(prefill.description.includes('Submitted Brief Details'), `Prefill description missing answers for ${suite.id}`);
  }

  // 4. Brand Industry Prioritization & Pagination
  const allProducts: CreativeProduct[] = CREATIVE_CATALOG_SEEDS.map(s => ({
    ...s,
    id: s.id,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdBy: 'admin',
    updatedBy: 'admin',
  }));

  const hospitalityProducts = allProducts.filter(p => scoreProductForIndustry(p, 'Restaurant / Food & Hospitality') >= 6);
  assert.ok(hospitalityProducts.length >= 1, 'Expected at least 1 hospitality-scored product');

  const paged = filterAndPaginateProducts({
    products: allProducts,
    isArtist: false,
    brandIndustryHint: 'Restaurant / Food & Hospitality',
    page: 1,
    pageSize: 12,
  });
  const expectedBrandCount = allProducts.filter(
    p => p.audience === 'Brand' || p.audience === 'Business' || p.audience === 'Brand & Business',
  ).length;
  assert.equal(paged.items.length, 12, 'Page 1 with pageSize 12 should return 12 products');
  assert.equal(paged.totalItems, expectedBrandCount);
  assert.ok(paged.hasMore, `${expectedBrandCount} Brand products paginated at 12 should have hasMore = true`);
  assert.ok(paged.recommendedForIndustry.length >= 1, 'Should surface industry-recommended products for brand hint');

  // 5. Pack Customization Prefill Builder
  const sampleSeed = allProducts[0];
  const packPrefill = buildPackCustomizationPrefill({
    product: sampleSeed,
    workspaceName: 'Nova Records',
    selectedItemTitles: (sampleSeed.packItems || []).slice(0, 2).map(i => i.title),
    preferredPalette: 'Editorial Monochrome Light',
  });
  assert.ok(packPrefill.title.includes('Nova Records'));
  assert.equal(packPrefill.linkedProductId, sampleSeed.id);
  assert.ok(packPrefill.description.includes('Editorial Monochrome Light'));

  // 6. Static Security & Governance Boundaries across Client & Artboard Components
  const root = process.cwd();
  const clientFiles = [
    'src/components/client/ClientCreativeHub.tsx',
    'src/components/client/WorkspaceStudioHub.tsx',
    'src/components/client/ArtistDocumentLibrary.tsx',
    'src/components/client/BrandDocumentLibrary.tsx',
    'src/components/client/ClientWorkspace.tsx',
    'src/components/client/ClientStudio.tsx',
    'src/components/client/WorkspaceHome.tsx',
    'src/components/creative/CreativeArtboardPreview.tsx',
  ];

  for (const relPath of clientFiles) {
    const src = fs.readFileSync(path.join(root, relPath), 'utf8');
    assert.ok(!src.includes('DesignCanvasEditor'), `${relPath} must not import or render DesignCanvasEditor`);
    assert.ok(!src.includes('CreativeProductionStudio'), `${relPath} must not expose CreativeProductionStudio`);
    if (relPath !== 'src/components/client/ClientCreativeHub.tsx') {
      assert.ok(!src.includes('generateEditableProductSvgBlob'), `${relPath} must not allow editable SVG export`);
    }
  }

  const clientHubSrc = fs.readFileSync(path.join(root, 'src/components/client/ClientCreativeHub.tsx'), 'utf8');
  const adminProductsSrc = fs.readFileSync(path.join(root, 'src/components/admin/AdminCreativeProducts.tsx'), 'utf8');
  assert.ok(clientHubSrc.includes('CreativeArtboardPreview'), 'ClientCreativeHub must render CreativeArtboardPreview');
  assert.ok(!clientHubSrc.includes('snap-x'), 'ClientCreativeHub must use gallery grid instead of snap-x carousel');
  assert.ok(adminProductsSrc.includes('CreativeArtboardPreview'), 'AdminCreativeProducts must render CreativeArtboardPreview');

  const artistDocSrc = fs.readFileSync(path.join(root, 'src/components/client/ArtistDocumentLibrary.tsx'), 'utf8');
  const brandDocSrc = fs.readFileSync(path.join(root, 'src/components/client/BrandDocumentLibrary.tsx'), 'utf8');
  assert.ok(
    !artistDocSrc.includes("status: 'Approved'") && !artistDocSrc.includes('generateArtistEpkPdf'),
    'ArtistDocumentLibrary must not self-approve docs or generate DIY client EPK PDFs',
  );
  assert.ok(
    !brandDocSrc.includes("status: 'Approved'") &&
      !brandDocSrc.includes('BusinessCardDesigner') &&
      !brandDocSrc.includes('generateBrandGuidelinesPdf'),
    'BrandDocumentLibrary must not self-approve docs or embed DIY BusinessCardDesigner / BrandGuidelinesPdf',
  );

  const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  assert.ok(
    rulesSrc.includes("data.status in ['Draft', 'Under Review', 'Archived', 'Cancelled']"),
    'firestore.rules must block clients from creating Approved or Issued documents',
  );
  assert.ok(
    rulesSrc.includes('allow create, update, delete: if isPlatformAdmin()'),
    'firestore.rules must restrict studioProductions writes to Admin',
  );

  console.log('ALL CURATED CREATIVE OS UNIT & GOVERNANCE TESTS PASSED');
  process.exit(0);
}

void run().catch(err => {
  console.error(err);
  process.exit(1);
});
