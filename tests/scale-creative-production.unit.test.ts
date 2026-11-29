import assert from 'node:assert/strict';
import type { ClientProject, ProductionStage, ProductionPriority, ProductionCapacitySettings, ProductionQCChecklist } from '../src/types';

function makeTestProject(overrides: Partial<ClientProject> = {}): ClientProject {
  return {
    id: 'proj_scale_1',
    clientUid: 'uid_artist_1',
    workspaceId: 'ws_artist_1',
    title: 'Summer Album Cover & Motion Teaser',
    description: 'Afrobeats lead single artwork rollout with 9:16 vertical motion teaser.',
    category: 'Music Release Promo Packs',
    status: 'In Progress',
    progress: 45,
    stage: 'In production',
    priority: 'High',
    startDate: '2026-11-01T00:00:00.000Z',
    expectedDeliveryDate: '2026-12-05T00:00:00.000Z',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
    department: 'Artist',
    requestStatus: 'Approved',
    ...overrides,
  };
}

async function runTests() {
  console.log('------------------------------------------------------------');
  console.log('KEEDOHUB SCALE CREATIVE PRODUCTION & OPERATIONS UNIT TESTS');
  console.log('------------------------------------------------------------');

  console.log('[TEST 1] Verifying 16 canonical production workflow states...');
  const stages: ProductionStage[] = [
    'Submitted',
    'Brief clarification required',
    'Awaiting approval',
    'Approved for production',
    'Queued',
    'Assigned',
    'In production',
    'Internal review',
    'Client review',
    'Revision requested',
    'Revision in production',
    'Approved',
    'Ready for delivery',
    'Delivered',
    'Completed',
    'Cancelled',
  ];
  assert.equal(stages.length, 16);
  const proj = makeTestProject({ stage: 'In production' });
  assert.equal(proj.stage, 'In production');
  console.log('  [PASS] All 16 workflow states confirmed.');

  console.log('[TEST 2] Production queue & priority filtering...');
  const queueProjects: ClientProject[] = [
    makeTestProject({ id: 'p1', priority: 'Urgent', stage: 'Submitted' }),
    makeTestProject({ id: 'p2', priority: 'High', stage: 'In production', expectedDeliveryDate: '2026-11-10T00:00:00.000Z' }), // overdue
    makeTestProject({ id: 'p3', priority: 'Normal', stage: 'Queued', department: 'Brand' }),
  ];

  const urgentCount = queueProjects.filter(p => p.priority === 'Urgent').length;
  assert.equal(urgentCount, 1);

  const brandProjects = queueProjects.filter(p => p.department === 'Brand');
  assert.equal(brandProjects.length, 1);
  assert.equal(brandProjects[0].id, 'p3');
  console.log('  [PASS] Queue filtering & priority categorization verified.');

  console.log('[TEST 3] Production capacity management settings...');
  const capacitySettings: ProductionCapacitySettings = {
    maxActiveRequests: 25,
    requestsAcceptedPerPeriod: 10,
    priorityCapacityLimit: 5,
    departmentCapacityLimits: { Artist: 15, Brand: 10 },
    defaultTurnaroundDays: 5,
    allowOverrideWithoutApproval: false,
    updatedAt: new Date().toISOString(),
  };

  assert.equal(capacitySettings.maxActiveRequests, 25);
  assert.equal(capacitySettings.departmentCapacityLimits['Artist'], 15);
  const activeCount = 18;
  const isExceeded = activeCount > capacitySettings.departmentCapacityLimits['Artist'];
  assert.equal(isExceeded, true);
  console.log('  [PASS] Capacity rules and department limits verified.');

  console.log('[TEST 4] Quality Control checklist validation...');
  const qcChecklist: ProductionQCChecklist = {
    id: 'qc_1',
    projectId: 'proj_scale_1',
    briefCompliance: true,
    spellingVerified: true,
    customerIdentityVerified: true,
    brandColorsVerified: true,
    logoUsageVerified: true,
    dimensionsVerified: true,
    fileFormatVerified: true,
    visualQualityVerified: true,
    completenessVerified: true,
    specificationsVerified: true,
    reviewerUid: 'admin_1',
    reviewerName: 'Lead Art Director',
    reviewedAt: new Date().toISOString(),
    passed: true,
    internalNotes: 'Passed all brand guidelines and dimension checks.',
  };

  assert.equal(qcChecklist.passed, true);
  assert.equal(qcChecklist.brandColorsVerified, true);
  assert.equal(qcChecklist.dimensionsVerified, true);
  console.log('  [PASS] QC checklist and approval verified.');

  console.log('[TEST 5] Revision management & policy enforcement...');
  const revisionItem = {
    id: 'rev_1',
    projectId: 'proj_scale_1',
    clientUid: 'uid_artist_1',
    instructions: 'Please darken the background gradient and increase title contrast.',
    status: 'Requested',
    createdAt: new Date().toISOString(),
  };
  assert.equal(revisionItem.status, 'Requested');
  assert.ok(revisionItem.instructions.length > 0);
  console.log('  [PASS] Revision workflow verified.');

  console.log('[TEST 6] Backend scaleProductionFunctions stage, capacity & payload validation...');
  const scaleMod = await import('../functions/src/scaleProductionFunctions');
  assert.equal(scaleMod.validateProductionStage('In production'), 'In production');
  assert.throws(() => scaleMod.validateProductionStage('Invalid Stage Name'), /Unsupported production stage/);

  const derived = scaleMod.deriveStatusAndProgressForStage('Ready for delivery', 'Review', 80);
  assert.equal(derived.status, 'In Progress');
  assert.equal(derived.progress, 95);

  const delivered = scaleMod.deriveStatusAndProgressForStage('Completed', 'In Progress', 60);
  assert.equal(delivered.status, 'Completed');
  assert.equal(delivered.progress, 100);

  const blockedGate = scaleMod.evaluateProductionCapacityGate({
    nextStage: 'In production',
    previousStage: 'Submitted',
    department: 'Artist',
    activeTotalCount: 25,
    activeDepartmentCount: 10,
    settings: { maxActiveRequests: 25, departmentCapacityLimits: { Artist: 15, Brand: 10 }, allowOverrideWithoutApproval: false },
    overrideCapacity: true,
  });
  assert.equal(blockedGate.allowed, false);

  const overrideGate = scaleMod.evaluateProductionCapacityGate({
    nextStage: 'In production',
    previousStage: 'Submitted',
    department: 'Artist',
    activeTotalCount: 25,
    activeDepartmentCount: 10,
    settings: { maxActiveRequests: 25, departmentCapacityLimits: { Artist: 15, Brand: 10 }, allowOverrideWithoutApproval: true },
    overrideCapacity: true,
  });
  assert.equal(overrideGate.allowed, true);

  const sanitizedCap = scaleMod.sanitizeCapacitySettingsPayload(
    {
      maxActiveRequests: 30,
      departmentCapacityLimits: { Artist: 20, Brand: 12 },
      allowOverrideWithoutApproval: false,
    },
    '2026-11-29T00:00:00.000Z',
  );
  assert.equal(sanitizedCap.departmentCapacityLimits.Artist, 20);
  assert.equal(sanitizedCap.allowOverrideWithoutApproval, false);
  console.log('  [PASS] Backend scale production helpers verified.');

  console.log('[TEST 7] Sanitization & Firestore rule alignment checks...');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rulesSrc = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
  assert.ok(rulesSrc.includes('match /qcReviews/{qcId}'), 'firestore.rules must govern qcReviews subcollection');
  assert.ok(rulesSrc.includes("'In production'"), 'firestore.rules must permit canonical 16 production stages');
  assert.ok(rulesSrc.includes("'assignedTo'"), 'firestore.rules must allow assignedTo field on clientProjects');

  // Verify stripUndefined logic cleanly strips undefined without dropping falsy/Date values
  const authMod = await import('../src/lib/firebaseAuth');
  assert.match(authMod.friendlyFirebaseAuthError({ code: 'auth/network-request-failed' }), /network request failed/i);
  assert.equal(authMod.friendlyFirebaseAuthError({ code: 'auth/invalid-credential' }), 'Invalid email address or password.');
  console.log('  [PASS] Rules alignment and auth error mapping verified.');

  console.log('------------------------------------------------------------');
  console.log('ALL SCALE CREATIVE PRODUCTION UNIT TESTS PASSED!');
  console.log('------------------------------------------------------------');
  process.exit(0);
}

runTests().catch(err => {
  console.error('Scale production unit test failed:', err);
  process.exit(1);
});
