import assert from 'node:assert/strict';
import * as clientOS from '../src/lib/clientOS';
import {
  buildBrandProductionPrefill,
  buildProductRequestPrefill,
  buildReleaseProductionPrefill,
  CLIENT_PRIMARY_NAV_IDS,
  formatDynamicRequestBrief,
  getRequestCategoriesForExperience,
  resolveClientExperience,
  resolveClientRoute,
  validatePersonalAccountUpdate,
} from '../src/lib/clientOS';
import type { Workspace } from '../src/types';

function makeWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'ws-artist-1',
    name: 'Kaelen Ross',
    type: 'Artist',
    clientCategory: 'artist',
    ownerId: 'user-1',
    status: 'Active',
    description: 'Music workspace',
    contactEmail: 'kaelen@example.com',
    brand: {
      name: 'Kaelen Ross',
      tagline: 'Sound & Vision',
      primaryColor: '#FF1E1E',
      secondaryColor: '#0A0A0A',
      accentColor: '#F59E0B',
      typography: {
        displayFont: 'Syne',
        bodyFont: 'Plus Jakarta Sans',
      },
      logoUrl: '',
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function run() {
  // 1. Artist experience resolution & consolidated 5-item primary navigation
  const artistExp = resolveClientExperience('Artist', 'Artist');
  assert.equal(artistExp.osMode, 'artist');
  assert.equal(artistExp.osTitle, 'Artist Creative Department');
  assert.equal(artistExp.isArtist, true);
  assert.equal(artistExp.isBrandOrCompany, false);

  const artistIds = artistExp.navGroups.flatMap(g => g.items.map(i => i.id));
  assert.equal(new Set(artistIds).size, artistIds.length, 'Artist nav tab IDs must be strictly unique');
  assert.deepEqual(artistIds, [...CLIENT_PRIMARY_NAV_IDS]);
  assert.equal(artistExp.accountNavItem.id, 'account');
  assert.equal(resolveClientRoute('releases', true).primaryTab, 'creative-department');
  assert.equal(resolveClientRoute('releases', true).creativePlanningView, 'releases');
  assert.equal(resolveClientRoute('artist-profile', true).primaryTab, 'account');
  assert.equal(resolveClientRoute('artist-profile', true).accountTab, 'identity');

  // 2. Brand experience resolution & isolation from Artist-only features
  const brandExp = resolveClientExperience('Brand', 'Brand');
  assert.equal(brandExp.osMode, 'brand');
  assert.equal(brandExp.osTitle, 'Brand Creative Department');
  assert.equal(brandExp.isArtist, false);
  assert.equal(brandExp.isBrandOrCompany, true);

  const brandIds = brandExp.navGroups.flatMap(g => g.items.map(i => i.id));
  assert.equal(new Set(brandIds).size, brandIds.length, 'Brand nav tab IDs must be strictly unique');
  assert.deepEqual(brandIds, [...CLIENT_PRIMARY_NAV_IDS]);
  assert.equal(resolveClientRoute('brand', false).primaryTab, 'account');
  assert.equal(resolveClientRoute('brand', false).accountTab, 'identity');
  assert.notEqual(
    resolveClientRoute('releases', false).creativePlanningView,
    'releases',
    'Brand mode must block Artist-only Music & Releases view',
  );

  // 3. Historical Company/Business experience normalizes to Brand Creative Department
  const companyExp = resolveClientExperience('Company', 'Business');
  assert.equal(companyExp.osMode, 'brand');
  assert.equal(companyExp.osTitle, 'Brand Creative Department');
  assert.equal(companyExp.isArtist, false);
  assert.equal(companyExp.isBrandOrCompany, true);
  const companyIds = companyExp.navGroups.flatMap(g => g.items.map(i => i.id));
  assert.deepEqual(companyIds, [...CLIENT_PRIMARY_NAV_IDS]);
  assert.equal(resolveClientRoute('creative-hub', false).creativeDeptTab, 'catalog');
  assert.equal(resolveClientRoute('documents', false).primaryTab, 'documents');
  assert.equal(resolveClientRoute('invoices', false).documentsTab, 'financial');
  assert.equal(resolveClientRoute('proposals', false).documentsTab, 'proposals');
  assert.equal(resolveClientRoute('billing', false).primaryTab, 'membership');

  // 4. Audience-scoped Creative Request categories isolate Artist vs Brand-only services
  const artistCategories = getRequestCategoriesForExperience(true);
  assert.equal(artistCategories[0], 'Music Cover Artwork');
  assert.ok(!artistCategories.includes('Brand Identity'), 'Artist OS request list must hide Brand Identity');
  assert.ok(!artistCategories.includes('Business Cards'), 'Artist OS request list must hide Business Cards');

  const brandCategories = getRequestCategoriesForExperience(false);
  assert.equal(brandCategories[0], 'Brand Identity');
  assert.ok(!brandCategories.includes('Music Cover Artwork'), 'Brand OS request list must hide Music Cover Artwork');
  assert.ok(!brandCategories.includes('Artist Promotional Graphics'), 'Brand OS request list must hide Artist Promotional Graphics');

  // 5. Release and Brand Production Request prefill builders
  const artistWorkspace = makeWorkspace();
  const releasePrefill = buildReleaseProductionPrefill(
    {
      title: 'Midnight Echoes',
      type: 'EP',
      releaseDate: '2026-08-15',
      trackList: '1. Intro\n2. Midnight Echoes',
      featuredArtists: 'Nia Sol',
      producer: 'Devon Cole',
      songwriters: 'Kaelen Ross, Nia Sol',
      rightsInfo: '℗ 2026 Independent',
      streamingUrl: 'https://open.spotify.com/artist/test',
      isrc: 'USRC12600001',
    },
    artistWorkspace,
  );
  assert.equal(releasePrefill.category, 'Music Cover Artwork');
  assert.equal(releasePrefill.dueDate, '2026-08-15');
  assert.ok(releasePrefill.title.includes('Midnight Echoes'));
  assert.ok(releasePrefill.description.includes('Nia Sol'));
  assert.ok(releasePrefill.requirements?.includes('Devon Cole'));
  assert.ok(releasePrefill.requirements?.includes('USRC12600001'));
  assert.ok(releasePrefill.requirements?.includes('℗ 2026 Independent'));

  const brandWorkspace = makeWorkspace({
    id: 'ws-brand-1',
    name: 'Northbound Co.',
    type: 'Brand',
    clientCategory: 'brand',
    brand: {
      name: 'Northbound Co.',
      primaryColor: 'invalid-hex',
      secondaryColor: '#111827',
    },
  });
  const brandPrefill = buildBrandProductionPrefill(brandWorkspace, {
    description: 'Sustainable outdoor goods label.',
    brandVoice: 'Crisp, grounded, direct.',
    website: 'https://northbound.example.com',
  });
  assert.equal(brandPrefill.category, 'Brand Identity');
  assert.ok(brandPrefill.description.includes('Sustainable outdoor goods label.'));
  assert.ok(brandPrefill.references?.includes('https://northbound.example.com'));

  const collateralPrefill = buildBrandProductionPrefill(
    brandWorkspace,
    { brandVoice: 'Crisp, grounded, direct.' },
    { category: 'Business Cards', titleSuffix: 'Business Cards & Corporate Collateral' },
  );
  assert.equal(collateralPrefill.category, 'Business Cards');
  assert.ok(collateralPrefill.title.includes('Business Cards & Corporate Collateral'));

  // 6. Client Canvas design builders are permanently removed from clientOS (Admin HQ exclusive)
  assert.equal('buildClientCanvasDesign' in clientOS, false, 'Client Canvas generator must not exist in clientOS');
  assert.equal('buildClientWorkspaceCanvasAssetMetadata' in clientOS, false, 'Client Canvas asset helper must not exist in clientOS');

  // 7. Creative Product custom request prefill and dynamic brief formatter
  const productPrefill = buildProductRequestPrefill({
    product: {
      id: 'prod-spotify-kit',
      title: 'Spotify Canvas & Streaming Visual Pack',
      category: 'Streaming Platform Packs',
      subcategory: 'Spotify & Apple Music',
      linkedServiceCategory: 'Streaming Pack',
      supportedFormats: ['PNG', 'JPG', 'MP4', 'PSD'],
      deliverablesSummary: ['1080x1920 Spotify Canvas', '3000x3000 Release Artwork'],
    },
    workspaceName: 'Kaelen Ross',
  });
  assert.equal(productPrefill.category, 'Streaming Pack');
  assert.equal(productPrefill.linkedProductId, 'prod-spotify-kit');
  assert.ok(productPrefill.title.includes('Kaelen Ross'));
  assert.deepEqual(productPrefill.requiredDeliverables, ['1080x1920 Spotify Canvas', '3000x3000 Release Artwork']);

  const dynamicBrief = formatDynamicRequestBrief({
    workspaceName: 'Northbound Co.',
    workspaceType: 'Brand',
    category: 'Brand Identity',
    description: 'Complete identity overhaul for Q3 launch.',
    intendedUse: 'Corporate rebrand & investor collateral',
    targetPlatforms: ['A4 Print PDF', 'Instagram & LinkedIn'],
    requiredDeliverables: ['Vector Logo Lockups', 'Company Profile Deck'],
    packagingSpec: 'PDF, SVG, PSD',
    linkedProductTitle: 'Executive Brand Kit',
  });
  assert.ok(dynamicBrief.includes('Northbound Co.'));
  assert.ok(dynamicBrief.includes('Referenced Creative Department product: Executive Brand Kit'));
  assert.ok(dynamicBrief.includes('A4 Print PDF, Instagram & LinkedIn'));
  assert.ok(dynamicBrief.includes('Vector Logo Lockups'));
  assert.ok(dynamicBrief.includes('Packaging / file formats: PDF, SVG, PSD'));

  // 8. Separated Personal Account validation enforces firestore.rules bounds
  const validAccount = validatePersonalAccountUpdate('  Jane Doe  ', 'https://example.com/avatar.png');
  assert.deepEqual(validAccount, { displayName: 'Jane Doe', photoURL: 'https://example.com/avatar.png' });

  assert.throws(() => validatePersonalAccountUpdate('   '), /1 and 100 characters/);
  assert.throws(() => validatePersonalAccountUpdate('x'.repeat(101)), /1 and 100 characters/);
  assert.throws(() => validatePersonalAccountUpdate('Jane', `https://example.com/${'a'.repeat(2040)}`), /2048/);

  console.log('ALL CLIENT OS PHASE 3 UNIT TESTS PASSED');
}

run();
