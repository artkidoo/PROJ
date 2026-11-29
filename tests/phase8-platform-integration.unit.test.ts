/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — PHASE 8: FINAL PLATFORM INTEGRATION & QUALITY ASSURANCE UNIT TESTS
 */

import assert from 'node:assert/strict';
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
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
  const {
    isClientEligibleForProductDownload,
    getProductDownloadStatusSummary,
  } = await import('../src/lib/creativeProductAccess');
  const { sanitizeCmsUrl, safeExternalUrl } = await import('../src/lib/websiteCms');
  const { validateClientProposalResponse } = await import('../functions/src/financeValidation');

  console.log('------------------------------------------------------------');
  console.log('KEEDOHUB PHASE 8: PLATFORM INTEGRATION & LAUNCH ASSURANCE');
  console.log('------------------------------------------------------------');

  // ============================================================================
  // [TEST 1] Proposal Client Response Payload Contract & State Transitions
  // ============================================================================
  console.log('[TEST 1] Verifying proposal client response contract and transitions...');

  const dummyProposal = {
    id: 'prop-phase8-01',
    referenceNo: 'PROP-2026-08',
    workspaceId: 'ws-artist-alpha',
    clientUid: 'user-artist-alpha',
    status: 'Sent' as const,
    title: 'Visual World Strategy',
    currency: 'NGN' as const,
    total: 500000,
  };

  // 1.1 Valid Approval
  const approved = validateClientProposalResponse({
    proposal: dummyProposal,
    response: 'Approved',
    comment: 'Looks excellent, ready to proceed.',
    uid: 'user-artist-alpha',
    actorName: 'Alpha Artist',
    nowIso: '2026-11-27T10:00:00.000Z',
  });
  assert.strictEqual(approved.nextStatus, 'Approved', 'Approval must transition status to Approved');
  assert.strictEqual(approved.clientResponse.action, 'Approved');

  // 1.2 Valid Revision Request with details
  const revised = validateClientProposalResponse({
    proposal: dummyProposal,
    response: 'Revision Requested',
    comment: 'Please update deliverable timeline to 14 days.',
    uid: 'user-artist-alpha',
    actorName: 'Alpha Artist',
    nowIso: '2026-11-27T10:00:00.000Z',
  });
  assert.strictEqual(revised.nextStatus, 'Revision Requested');
  assert.strictEqual(revised.revisionHistory.length, 1);

  // 1.3 Revision Request without details must throw
  assert.throws(() => {
    validateClientProposalResponse({
      proposal: dummyProposal,
      response: 'Revision Requested',
      comment: '   ',
      uid: 'user-artist-alpha',
      actorName: 'Alpha Artist',
      nowIso: '2026-11-27T10:00:00.000Z',
    });
  }, /Comment is required/);

  // 1.4 Valid Decline
  const declined = validateClientProposalResponse({
    proposal: dummyProposal,
    response: 'Declined',
    comment: 'Scope deferred to Q3.',
    uid: 'user-artist-alpha',
    actorName: 'Alpha Artist',
    nowIso: '2026-11-27T10:00:00.000Z',
  });
  assert.strictEqual(declined.nextStatus, 'Declined');
  console.log('  [PASS] Proposal response validation passed.');

  // ============================================================================
  // [TEST 2] Subscription Entitlement Propagation in Workspace Studio Hub
  // ============================================================================
  console.log('[TEST 2] Verifying subscription entitlement propagation...');

  const subscriptionOnlyProduct: CreativeProduct = {
    id: 'prod-sub-exclusive-01',
    title: 'Executive Release Deck Suite',
    slug: 'executive-release-deck-suite',
    summary: 'Exclusive membership template',
    description: 'Complete multi-format release suite',
    audience: 'Artist',
    category: 'Press & EPK',
    accessType: 'IncludedInPackage',
    isPurchasable: false,
    status: 'Published',
    unlockedByDefault: false,
    files: [
      {
        id: 'file-01',
        label: 'Deck Master',
        fileName: 'deck.pdf',
        fileFormat: 'PDF',
        fileSize: '5 MB',
        fileSizeBytes: 5242880,
        storagePath: 'products/prod-sub-exclusive-01/deck.pdf',
        isApprovedForClient: true,
        requiresWatermark: false,
      },
    ],
    deliverablesSummary: ['Master PDF'],
    downloadCount: 0,
    likeCount: 0,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };

  // 2.1 Without activeSubscription, member cannot download
  const deniedWithoutSub = isClientEligibleForProductDownload({
    product: subscriptionOnlyProduct,
    clientBucket: 'Artist',
    workspaceId: 'ws-artist-alpha',
    workspaceStatus: 'Active',
    contractedPackageIds: [],
    activePackageIds: [],
    packageEntitlements: {},
    purchasedProductIds: [],
    activeSubscription: null,
  });
  assert.strictEqual(deniedWithoutSub, false, 'Unsubscribed user must not have access to subscription pack');

  // 2.2 With activeSubscription covering the category, member CAN download
  const allowedWithSub = isClientEligibleForProductDownload({
    product: subscriptionOnlyProduct,
    clientBucket: 'Artist',
    workspaceId: 'ws-artist-alpha',
    workspaceStatus: 'Active',
    contractedPackageIds: [],
    activePackageIds: [],
    packageEntitlements: {},
    purchasedProductIds: [],
    activeSubscription: {
      status: 'Active',
      expiresAt: '2027-11-01T00:00:00.000Z',
      planId: 'plan-artist-pro',
      entitledProductIds: [],
      entitledCategories: ['Press & EPK'],
    },
  });
  assert.strictEqual(allowedWithSub, true, 'Subscribed user must have access to entitled category products');

  // 2.3 Status summary verification
  const summary = getProductDownloadStatusSummary({
    product: subscriptionOnlyProduct,
    clientBucket: 'Artist',
    workspaceId: 'ws-artist-alpha',
    workspaceStatus: 'Active',
    contractedPackageIds: [],
    activePackageIds: [],
    packageEntitlements: {},
    purchasedProductIds: [],
    activeSubscription: {
      status: 'Active',
      expiresAt: '2027-11-01T00:00:00.000Z',
      planId: 'plan-artist-pro',
      entitledProductIds: [],
      entitledCategories: ['Press & EPK'],
    },
  });
  assert.strictEqual(summary.badgeLabel, 'Included in Membership');
  assert.strictEqual(summary.canDownload, true);
  console.log('  [PASS] Subscription entitlement propagation verified.');

  // ============================================================================
  // [TEST 3] URL Sanitization & Protocol Injection Defense
  // ============================================================================
  console.log('[TEST 3] Testing URL sanitizers against XSS & dangerous protocols...');

  assert.strictEqual(sanitizeCmsUrl('javascript:alert(1)'), '#');
  assert.strictEqual(sanitizeCmsUrl('  JAVASCRIPT:alert(document.cookie)'), '#');
  assert.strictEqual(sanitizeCmsUrl('vbscript:msgbox(1)'), '#');
  assert.strictEqual(sanitizeCmsUrl('data:text/html;base64,PHNjcmlwdD4='), '#');
  assert.strictEqual(sanitizeCmsUrl('data:image/svg+xml;utf8,<svg onload=alert(1)>'), '#');
  assert.strictEqual(sanitizeCmsUrl('https://keedohub.com/assets/logo.png'), 'https://keedohub.com/assets/logo.png');

  assert.strictEqual(safeExternalUrl('javascript:alert(1)'), '#');
  assert.strictEqual(safeExternalUrl('ftp://malicious.host/file'), '#');
  assert.strictEqual(safeExternalUrl('https://open.spotify.com/artist/123'), 'https://open.spotify.com/artist/123');
  assert.strictEqual(safeExternalUrl('http://keedohub.com'), 'http://keedohub.com');
  assert.strictEqual(safeExternalUrl('mailto:studio@keedohub.com'), 'mailto:studio@keedohub.com');
  assert.strictEqual(safeExternalUrl('/journal/release-strategy'), '/journal/release-strategy');
  console.log('  [PASS] All URL sanitization and protocol defenses passed.');

  // ============================================================================
  // [TEST 4] Firestore Composite Indexes Coverage
  // ============================================================================
  console.log('[TEST 4] Verifying compound query indexes in firestore.indexes.json...');

  const indexesRaw = fs.readFileSync(path.resolve('./firestore.indexes.json'), 'utf8');
  const indexesJson = JSON.parse(indexesRaw);
  const productIndexes = indexesJson.indexes.filter((idx: any) => idx.collectionGroup === 'creativeProducts');

  const hasUnlockedByDefault = productIndexes.some((idx: any) =>
    idx.fields.some((f: any) => f.fieldPath === 'unlockedByDefault'),
  );
  const hasIsPurchasable = productIndexes.some((idx: any) =>
    idx.fields.some((f: any) => f.fieldPath === 'isPurchasable'),
  );
  const hasCategory = productIndexes.some((idx: any) =>
    idx.fields.some((f: any) => f.fieldPath === 'category'),
  );
  const hasPackageIds = productIndexes.some((idx: any) =>
    idx.fields.some((f: any) => f.fieldPath === 'includedPackageIds'),
  );

  assert.strictEqual(hasUnlockedByDefault, true, 'creativeProducts index for unlockedByDefault must exist');
  assert.strictEqual(hasIsPurchasable, true, 'creativeProducts index for isPurchasable must exist');
  assert.strictEqual(hasCategory, true, 'creativeProducts index for category must exist');
  assert.strictEqual(hasPackageIds, true, 'creativeProducts index for includedPackageIds must exist');
  console.log('  [PASS] All required composite indexes confirmed.');

  // ============================================================================
  // [TEST 5] Window Dialog & Navigation Safety Verification
  // ============================================================================
  console.log('[TEST 5] Scanning codebase for prohibited window dialogs...');

  const filesToCheck = [
    'src/components/public/ArticlePage.tsx',
    'src/components/modules/MusicPromotionStudio.tsx',
    'src/components/admin/AdminManagement.tsx',
  ];

  for (const relPath of filesToCheck) {
    const content = fs.readFileSync(path.resolve(relPath), 'utf8');
    assert.strictEqual(content.includes('window.open('), false, `${relPath} must not contain window.open`);
    assert.strictEqual(content.includes('window.alert('), false, `${relPath} must not contain window.alert`);
    assert.strictEqual(content.includes('window.confirm('), false, `${relPath} must not contain window.confirm`);
  }
  console.log('  [PASS] Zero prohibited window dialogs found in target components.');

  // ============================================================================
  // [TEST 6] Admin HQ 8 Canonical Pillars Verification
  // ============================================================================
  console.log('[TEST 6] Checking canonical Admin HQ 8 pillars...');

  const adminHqContent = fs.readFileSync(path.resolve('src/components/admin/AdminHQ.tsx'), 'utf8');
  const expectedPillars = [
    'hq-overview',
    'artist-department',
    'brand-department',
    'shared-operations',
    'creative-products',
    'finance',
    'brand-room',
    'platform-settings',
  ];

  for (const pillar of expectedPillars) {
    assert.strictEqual(
      adminHqContent.includes(pillar),
      true,
      `AdminHQ.tsx must maintain canonical pillar: ${pillar}`,
    );
  }
  console.log('  [PASS] All 8 canonical Admin HQ pillars intact.');

  console.log('------------------------------------------------------------');
  console.log('ALL PHASE 8 PLATFORM INTEGRATION UNIT TESTS PASSED!');
  console.log('------------------------------------------------------------');
  process.exit(0);
}

run().catch(err => {
  console.error('Phase 8 platform integration test failed:', err);
  process.exit(1);
});
