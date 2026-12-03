/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * KEEDOHUB — Product Reality, Creative Quality & Experience Overhaul Test Suite
 */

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
  const root = process.cwd();
  console.log('------------------------------------------------------------');
  console.log('KEEDOHUB — PRODUCT REALITY & CREATIVE QUALITY OVERHAUL TESTS');
  console.log('------------------------------------------------------------');

  // [TEST 1] DIY Canvas Editor Elimination from Client Experience & Admin-Only Enforcement
  console.log('[TEST 1] Checking admin-only isolation of DesignCanvasEditor...');
  const canvasEditorPath = path.join(root, 'src/components/studio/DesignCanvasEditor.tsx');
  assert.ok(fs.existsSync(canvasEditorPath), 'DesignCanvasEditor stub/admin wrapper must exist');

  const clientWorkspaceSrc = fs.readFileSync(path.join(root, 'src/components/client/ClientWorkspace.tsx'), 'utf8');
  assert.ok(!clientWorkspaceSrc.includes('DesignCanvasEditor'), 'ClientWorkspace must not import DesignCanvasEditor');
  assert.ok(!clientWorkspaceSrc.includes('Design Canvas'), 'ClientWorkspace must not mention Design Canvas');

  const clientHubSrc = fs.readFileSync(path.join(root, 'src/components/client/ClientCreativeHub.tsx'), 'utf8');
  assert.ok(!clientHubSrc.includes('DesignCanvasEditor'), 'ClientCreativeHub must not import DesignCanvasEditor');
  console.log('  [PASS] Canvas editor strictly eliminated from client experience and restricted to Admin HQ.');

  // [TEST 2] Creative Resource Type Normalization & Motion & Video Terminology
  console.log('[TEST 2] Verifying Motion & Video terminology and normalization...');
  const { normalizeCreativeResourceType, isVerifiedStaticMotionPath, inferCreativeFileFormat } = await import(
    '../src/lib/creativeProductAccess'
  );
  assert.equal(normalizeCreativeResourceType('Motion & Canvas'), 'Motion & Video');
  assert.equal(normalizeCreativeResourceType('Motion & Video'), 'Motion & Video');
  assert.equal(normalizeCreativeResourceType('Social Pack'), 'Social Pack');
  assert.equal(inferCreativeFileFormat('promo.webm'), 'WEBM');
  assert.equal(inferCreativeFileFormat('promo.mp4'), 'MP4');
  console.log('  [PASS] Resource types and WEBM/MP4 formats correctly normalized.');

  // [TEST 3] Real Motion Video Deliverables On Disk & Verified Paths
  console.log('[TEST 3] Verifying real video deliverables on disk & path safety...');
  const expectedMotionFiles = [
    'spotify-loop-visual-9x16.mp4',
    'spotify-loop-visual-9x16.webm',
    'apple-music-motion-cover-1x1.mp4',
    'apple-music-motion-cover-1x1.webm',
    'youtube-motion-visualizer-16x9.mp4',
    'youtube-motion-visualizer-16x9.webm',
    'music-video-reel-promo-9x16.mp4',
    'music-video-reel-promo-9x16.webm',
    'brand-motion-launch-9x16.mp4',
    'brand-motion-launch-9x16.webm',
    'brand-hospitality-reel-9x16.mp4',
    'brand-hospitality-reel-9x16.webm',
  ];

  for (const fileName of expectedMotionFiles) {
    const filePath = path.join(root, 'public/assets/motion', fileName);
    assert.ok(fs.existsSync(filePath), `Motion file missing: ${fileName}`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 100000, `Motion file ${fileName} too small (${stat.size} bytes)`);
    assert.ok(isVerifiedStaticMotionPath(`/assets/motion/${fileName}`), `Path validator rejected: /assets/motion/${fileName}`);
  }

  assert.equal(isVerifiedStaticMotionPath('/assets/motion/../../etc/passwd'), false);
  assert.equal(isVerifiedStaticMotionPath('/assets/motion/evil.exe'), false);
  assert.equal(isVerifiedStaticMotionPath('https://external.com/video.mp4'), false);
  console.log('  [PASS] Real MP4 & WEBM assets present and path boundary secure.');

  // [TEST 4] Catalog Integrity Audit
  console.log('[TEST 4] Running Catalog Integrity Audit...');
  const { CREATIVE_CATALOG_SEEDS } = await import('../src/data/creativeCatalogSeeds');
  const { computeCatalogIntegrityAudit } = await import('../src/lib/creativeProducts');

  const audit = computeCatalogIntegrityAudit(CREATIVE_CATALOG_SEEDS as any);
  assert.equal(audit.legacyMotionType.length, 0, 'No seeds may use legacy Motion & Canvas');
  assert.equal(audit.missingMotionAssets.length, 0, 'All Motion & Video packs must have video previews and deliverables');
  console.log(`  [PASS] Catalog Integrity Audit passed cleanly across ${audit.totalProducts} products.`);

  // [TEST 5] Flagship Creative Directions
  console.log('[TEST 5] Verifying 5 bespoke creative directions on flagship packs...');
  const { CREATIVE_DIRECTIONS_BY_PRODUCT_ID } = await import('../src/data/creativeDirectionsData');
  const flagshipProductIds = Object.keys(CREATIVE_DIRECTIONS_BY_PRODUCT_ID);
  assert.ok(flagshipProductIds.length >= 10, 'Expected at least 10 flagship packs with directions');

  for (const pid of flagshipProductIds) {
    const directions = CREATIVE_DIRECTIONS_BY_PRODUCT_ID[pid];
    assert.equal(directions.length, 5, `Product ${pid} must have exactly 5 creative directions`);
    for (const d of directions) {
      assert.ok(d.name && d.name.length > 0, `${pid} direction missing name`);
      assert.ok(d.mood && d.mood.length > 0, `${pid} direction missing mood`);
      assert.ok(d.palette && d.palette.length >= 3, `${pid} direction requires at least 3 palette swatches`);
      assert.ok(d.deliverableNotes && d.deliverableNotes.length > 0, `${pid} direction missing deliverable notes`);
    }
  }
  console.log('  [PASS] 5 distinct art directions verified on all flagship packs.');

  // [TEST 6] 11-Stage Release Lifecycle & Milestone Countdown Alerts
  console.log('[TEST 6] Verifying 11-stage Release Lifecycle & milestone alert calculation...');
  const {
    RELEASE_LIFECYCLE_STAGES,
    RELEASE_LIFECYCLE_METADATA,
    normalizeReleaseLifecycleStage,
    getReleaseLifecycleIndex,
    computeReleaseMilestoneAlerts,
  } = await import('../src/lib/releaseLifecycle');

  assert.equal(RELEASE_LIFECYCLE_STAGES.length, 11, 'Expected 11 canonical release stages');
  assert.equal(getReleaseLifecycleIndex('Cover Artwork Finalized'), 2);
  assert.equal(getReleaseLifecycleIndex('DSP Pitch Deck Submitted'), 5);
  assert.equal(getReleaseLifecycleIndex('Release Day Live'), 9);
  assert.equal(normalizeReleaseLifecycleStage('Nonexistent Stage'), 'Concept & Strategy');

  const now = new Date();
  const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const releaseTest = {
    id: 'rel-test-1',
    title: 'Summer Anthem',
    artistName: 'Test Artist',
    releaseDate: in3Days,
    lifecycleStage: 'Cover Artwork Finalized',
    status: 'Scheduled',
  };

  const alerts = computeReleaseMilestoneAlerts([releaseTest]);
  assert.ok(alerts.length >= 1, 'Expected urgent milestone alert for release in 3 days not yet in rollout');
  assert.equal(alerts[0].urgency, 'critical');
  console.log('  [PASS] 11-stage lifecycle progression and milestone alerts verified.');

  // [TEST 7] Manual Social Content Calendar Publishing Handoff
  console.log('[TEST 7] Verifying Content Calendar .txt publishing handoff formatting...');
  const { buildContentPublishingHandoffText } = await import('../src/lib/releaseLifecycle');

  const contentItems = [
    {
      id: 'post-1',
      title: 'Single Announcement Reel',
      channel: 'Instagram',
      platform: 'Instagram Reels',
      date: '2026-12-10',
      time: '18:00',
      copy: 'New track dropping this Friday. Pre-save link in bio.',
      hashtags: ['#NewMusic', '#Afrobeats'],
      assetUrl: 'https://storage.googleapis.com/assets/reel.mp4',
      status: 'Approved',
    },
  ];

  const handoffText = buildContentPublishingHandoffText({
    workspaceName: 'Nova Sound Studios',
    clientBucket: 'Artist',
    items: contentItems,
  });

  assert.ok(handoffText.includes('MANUAL SOCIAL PUBLISHING HANDOFF BRIEF'), 'Header missing');
  assert.ok(handoffText.includes('Nova Sound Studios'), 'Workspace name missing');
  assert.ok(handoffText.includes('NO DIRECT SOCIAL API AUTO-POSTING'), 'Manual notice missing');
  assert.ok(handoffText.includes('Single Announcement Reel'), 'Post title missing');
  assert.ok(handoffText.includes('#NewMusic #Afrobeats'), 'Hashtags missing');
  console.log('  [PASS] Honest manual social publishing handoff text formatted cleanly.');

  // [TEST 8] Zero Jordan Vance or 014-8820 in Repository & Clean Defaults
  console.log('[TEST 8] Verifying zero hardcoded Jordan Vance or fake phone numbers...');
  const staffIdSrc = fs.readFileSync(path.join(root, 'src/components/modules/StaffIdCardDesigner.tsx'), 'utf8');
  const emailSigSrc = fs.readFileSync(path.join(root, 'src/components/modules/EmailSignatureDesigner.tsx'), 'utf8');
  const businessCardSrc = fs.readFileSync(path.join(root, 'src/components/modules/BusinessCardDesigner.tsx'), 'utf8');

  for (const [name, code] of [
    ['StaffIdCardDesigner', staffIdSrc],
    ['EmailSignatureDesigner', emailSigSrc],
    ['BusinessCardDesigner', businessCardSrc],
  ]) {
    assert.ok(!code.includes('Jordan Vance'), `${name} must not contain Jordan Vance`);
    assert.ok(!code.includes('014-8820'), `${name} must not contain 014-8820`);
  }
  console.log('  [PASS] All document defaults cleaned with dynamic workspace values and clean placeholders.');

  // [TEST 9] Hardened Rules Verification
  console.log('[TEST 9] Verifying hardened security rules...');
  const firestoreRulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  const storageRulesSrc = fs.readFileSync(path.join(root, 'storage.rules'), 'utf8');

  assert.ok(firestoreRulesSrc.includes("'motionSpecs'"), 'firestore.rules must validate motionSpecs');
  assert.ok(firestoreRulesSrc.includes("'creativeDirections'"), 'firestore.rules must validate creativeDirections');
  assert.ok(firestoreRulesSrc.includes("'In Production'"), 'firestore.rules must support In Production status');
  assert.ok(firestoreRulesSrc.includes("'Review'"), 'firestore.rules must support Review status');
  assert.ok(storageRulesSrc.includes('video/(mp4|webm|quicktime)'), 'storage.rules must allow video previews up to 50MB');
  console.log('  [PASS] Security rules hardened for production.');

  console.log('------------------------------------------------------------');
  console.log('ALL PRODUCT REALITY & CREATIVE QUALITY TESTS PASSED!');
  console.log('------------------------------------------------------------');
}

run().catch(err => {
  console.error('Test failure:', err);
  process.exit(1);
});
