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
  const { CREATIVE_CATALOG_SEEDS, STARTER_CREATIVE_DROPS } = await import('../src/data/creativeCatalogSeeds');
  const { TEMPLATE_FAMILIES } = await import('../src/data/templateFamiliesData');
  const { MASTER_CREATIVE_TEMPLATES } = await import('../src/data/creativeTemplatesData');
  const {
    getProductAudienceAuditBadge,
    isAmbiguousProductClassification,
    matchesProductAudience,
  } = await import('../src/lib/creativeProductAccess');
  const { filterAndPaginateProducts } = await import('../src/lib/clientOS');
  const { scoreProductForWorkspaceProfile } = await import('../src/lib/industryTaxonomy');
  const {
    isTemplateFamilyRelevantToDepartment,
    isTemplateRelevantToDepartment,
  } = await import('../src/lib/adminHQNavigation');
  const {
    renderCanvasDesignToPreviewDataUrl,
    resolvePackDesignsForProduct,
  } = await import('../src/lib/creativeResourcePreviews');

  // 1. Strict audience boundary enforcement (fail-closed)
  assert.equal(matchesProductAudience(undefined, 'Artist'), false);
  assert.equal(matchesProductAudience('', 'Brand'), false);
  assert.equal(matchesProductAudience('Artist', 'Brand'), false);
  assert.equal(matchesProductAudience('Brand', 'Artist'), false);
  assert.equal(matchesProductAudience('Business', 'Artist'), false);
  assert.equal(matchesProductAudience('Brand & Business', 'Artist'), false);
  assert.equal(matchesProductAudience('Brand & Business', 'Brand'), true);
  assert.equal(matchesProductAudience('Shared', 'Artist'), false);
  assert.equal(matchesProductAudience('Shared', 'Brand'), false);

  // 2. filterAndPaginateProducts must never leak opposite-department or ambiguous/unlabelled products
  const leakedCandidate = {
    ...CREATIVE_CATALOG_SEEDS[0],
    id: 'ambiguous-null-audience',
    audience: '' as unknown as 'Artist',
  };
  const artistFiltered = filterAndPaginateProducts({
    products: [...CREATIVE_CATALOG_SEEDS, leakedCandidate],
    isArtist: true,
    page: 1,
    pageSize: 100,
  });
  assert.ok(artistFiltered.items.length > 0);
  assert.ok(
    artistFiltered.items.every(p => p.audience === 'Artist'),
    'Artist Creative Department must only see Artist products',
  );
  assert.ok(
    !artistFiltered.items.some(p => p.id === 'ambiguous-null-audience'),
    'Products with empty audience must be rejected (fail-closed)',
  );

  const brandFiltered = filterAndPaginateProducts({
    products: [...CREATIVE_CATALOG_SEEDS, leakedCandidate],
    isArtist: false,
    page: 1,
    pageSize: 100,
  });
  assert.ok(brandFiltered.items.length > 0);
  assert.ok(
    brandFiltered.items.every(
      p => p.audience === 'Brand' || p.audience === 'Business' || p.audience === 'Brand & Business',
    ),
    'Brand Creative Department must only see Brand/Business products',
  );
  assert.ok(
    !brandFiltered.items.some(p => p.id === 'ambiguous-null-audience'),
    'Brand Creative Department must reject unlabelled products',
  );

  // 3. scoreProductForWorkspaceProfile must score mismatched audiences as 0
  const sampleArtistSeed = CREATIVE_CATALOG_SEEDS.find(s => s.audience === 'Artist');
  const sampleBrandSeed = CREATIVE_CATALOG_SEEDS.find(s => s.audience === 'Brand & Business');
  assert.ok(sampleArtistSeed && sampleBrandSeed);
  assert.equal(
    scoreProductForWorkspaceProfile({
      product: sampleArtistSeed,
      isArtist: false,
      primarySpecialization: 'Corporate & Professional Services',
    }),
    0,
  );
  assert.equal(
    scoreProductForWorkspaceProfile({
      product: sampleBrandSeed,
      isArtist: true,
      primarySpecialization: 'Afrobeats',
    }),
    0,
  );

  // 4. Monthly Drops audience purity (zero Shared drops; strict Artist or Brand matching)
  const seedById = new Map(CREATIVE_CATALOG_SEEDS.map(s => [s.id, s]));
  for (const drop of STARTER_CREATIVE_DROPS) {
    assert.notEqual(drop.audience, 'Shared', `Starter drop ${drop.id} must not target Shared audience`);
    for (const pid of drop.productIds) {
      const prod = seedById.get(pid);
      assert.ok(prod, `Drop ${drop.id} references unknown product ${pid}`);
      if (drop.audience === 'Artist') {
        assert.equal(prod.audience, 'Artist', `Artist drop ${drop.id} leaked non-Artist product ${pid}`);
      } else {
        assert.ok(
          prod.audience === 'Brand' || prod.audience === 'Business' || prod.audience === 'Brand & Business',
          `Brand drop ${drop.id} leaked non-Brand product ${pid}`,
        );
      }
    }
  }

  // 5. Brand seeds & Brand Clean Commercial templates must NOT reference Artist/Sariyah/vinyl/recording studio templates or copy
  const bannedArtistTemplateIdsForBrand = new Set([
    'tpl-ld-03',
    'tpl-ep-02',
    'tpl-ep-03',
    'tpl-bl-04',
    'tpl-sm-04',
    'tpl-sm-01',
    'tpl-hc-01',
    'tpl-bp-04',
    'tpl-bp-03',
    'tpl-bp-01',
    'tpl-bp-02',
    'tpl-bl-03',
    'tpl-ca-03',
    'fam-pe-04',
    'fam-pe-05',
    'tpl-cd-01',
    'tpl-cd-02',
    'tpl-cd-03',
    'tpl-cd-04',
  ]);
  for (const seed of CREATIVE_CATALOG_SEEDS.filter(s => s.audience !== 'Artist' && s.audience !== 'Shared')) {
    if (seed.linkedTemplateId) {
      assert.ok(
        !bannedArtistTemplateIdsForBrand.has(seed.linkedTemplateId),
        `Brand seed ${seed.id} still linked to Artist template ${seed.linkedTemplateId}`,
      );
    }
    for (const item of seed.packItems || []) {
      if (item.templateId) {
        assert.ok(
          !bannedArtistTemplateIdsForBrand.has(item.templateId),
          `Brand seed ${seed.id} pack item ${item.id} still linked to Artist template ${item.templateId}`,
        );
      }
    }
  }

  const cleanCommercial = TEMPLATE_FAMILIES.filter(f => f.familyName === 'Clean Commercial');
  assert.ok(cleanCommercial.length >= 6);
  for (const item of cleanCommercial) {
    const serialized = JSON.stringify(item).toLowerCase();
    assert.ok(!serialized.includes('180g heavyweight vinyl'), `${item.id} contains vinyl studio copy`);
    assert.ok(!serialized.includes('for artists.'), `${item.id} contains for-artists slogan`);
    assert.ok(!serialized.includes('recording studio a & b'), `${item.id} contains audio studio copy`);
  }

  const corporateTpls = MASTER_CREATIVE_TEMPLATES.filter(t => t.id === 'tpl-ca-01' || t.id === 'tpl-ca-02' || t.id === 'tpl-ca-04');
  for (const tpl of corporateTpls) {
    const serialized = JSON.stringify(tpl).toLowerCase();
    assert.ok(!serialized.includes('recording ateliers'), `${tpl.id} contains recording ateliers copy`);
    assert.ok(!serialized.includes('a&r leadership'), `${tpl.id} contains A&R music copy`);
  }

  // 6. Department filtering for templates & blueprints separates Artist-only music/recording studio from Brand
  assert.equal(isTemplateRelevantToDepartment('Company Announcements', 'Brand', 'Global Recording Studio Expansion'), false);
  assert.equal(isTemplateRelevantToDepartment('Custom Design Packs', 'Brand', 'Sync Licensing Showcase'), false);
  assert.equal(isTemplateRelevantToDepartment('Corporate Profile', 'Brand', 'Executive Brand Dossier'), true);
  assert.equal(isTemplateFamilyRelevantToDepartment('Clean Commercial', 'commercial', 'Brand'), true);
  assert.equal(isTemplateFamilyRelevantToDepartment('Artist Branding', 'artist', 'Brand'), false);

  // 7. Visual previews resolve live artboard/canvas slides without red-wireframe fallback boxes
  assert.equal(CREATIVE_CATALOG_SEEDS.length, 68, 'Catalog must contain exactly 68 seeds');
  const seenPrimaryArtworks = new Set<string>();
  for (const seed of CREATIVE_CATALOG_SEEDS) {
    const slides = resolvePackDesignsForProduct(seed);
    assert.ok(slides.length >= 3, `Expected at least 3 resolved pack slides for ${seed.id}`);
    const primarySlide = slides[0];
    assert.ok(primarySlide.artworkId, `Primary slide of ${seed.id} must have a flagship artworkId`);
    assert.ok(!seenPrimaryArtworks.has(primarySlide.artworkId), `Duplicate lead artwork ${primarySlide.artworkId} for ${seed.id}`);
    seenPrimaryArtworks.add(primarySlide.artworkId);

    for (const slide of slides) {
      assert.ok(slide.previewUrl.length > 0, `Slide ${slide.id} missing previewUrl`);
      assert.notEqual(slide.sourceKind, 'spec-preview', `Slide ${slide.id} in ${seed.id} degraded to generic spec-preview`);
      assert.equal(slide.sourceKind, 'flagship-artboard', `Slide ${slide.id} in ${seed.id} must resolve as flagship-artboard`);
      assert.ok(slide.previewUrl.startsWith('data:image/svg+xml'), `Slide ${slide.id} previewUrl should be valid SVG data URL`);
    }
  }

  // 8. Admin audit helpers accurately flag unlabelled / missing-deliverable products
  assert.equal(isAmbiguousProductClassification({ audience: '' as unknown as 'Artist', category: 'Brand Identity', productFamily: 'Brand Identity' }), true);
  assert.equal(getProductAudienceAuditBadge({ audience: '' as unknown as 'Artist', files: [], packItems: [] }).status, 'ambiguous-audience');
  assert.equal(getProductAudienceAuditBadge({ audience: 'Brand', files: [], packItems: [] }).status, 'missing-deliverables');
  assert.equal(getProductAudienceAuditBadge(sampleBrandSeed).status, 'valid');

  // 9. Source integration & internal-only Canvas boundary checks
  const rootDir = path.resolve(import.meta.dirname || process.cwd(), '..');
  const clientHubSrc = fs.readFileSync(path.join(rootDir, 'src/components/client/ClientCreativeHub.tsx'), 'utf8');
  const workspaceHomeSrc = fs.readFileSync(path.join(rootDir, 'src/components/client/WorkspaceHome.tsx'), 'utf8');
  const clientWorkspaceSrc = fs.readFileSync(path.join(rootDir, 'src/components/client/ClientWorkspace.tsx'), 'utf8');
  const adminLibrarySrc = fs.readFileSync(path.join(rootDir, 'src/components/admin/AdminDesignLibrary.tsx'), 'utf8');
  const adminProductsSrc = fs.readFileSync(path.join(rootDir, 'src/components/admin/AdminCreativeProducts.tsx'), 'utf8');

  assert.ok(!clientHubSrc.includes('DesignCanvasEditor'), 'Canvas editor must remain internal admin-only');
  assert.ok(clientHubSrc.includes('CanvasDesignPreview'), 'ClientCreativeHub must render live CanvasDesignPreview');
  assert.ok(workspaceHomeSrc.includes('onOpenProductInHub'), 'WorkspaceHome spotlight cards must support Hub navigation');
  assert.ok(clientWorkspaceSrc.includes('onOpenProductInHub'), 'ClientWorkspace must wire onOpenProductInHub');
  assert.ok(adminLibrarySrc.includes('CanvasDesignPreview'), 'AdminDesignLibrary must visually render templates/blueprints');
  assert.ok(adminLibrarySrc.includes('inspectedTemplatePreview'), 'AdminDesignLibrary must include visual inspection modal');
  assert.ok(adminProductsSrc.includes('getProductAudienceAuditBadge'), 'AdminCreativeProducts must surface audience/deliverable audit helper');

  console.log(
    `Creative Ecosystem Restoration checks passed (${CREATIVE_CATALOG_SEEDS.length} seeds, ${STARTER_CREATIVE_DROPS.length} drops verified).`,
  );
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
