import assert from 'node:assert/strict';
import {
  DEFAULT_CUSTOMER_FEEDBACK,
  DEFAULT_LAUNCH_CHECKLIST,
  getLocalCustomerFeedback,
  saveLocalCustomerFeedback,
  submitCustomerFeedback,
  subscribeCustomerFeedback,
  updateFeedbackStatus,
} from '../src/lib/launchValidation';
import type { CustomerFeedbackSubmission } from '../src/types/launch';

async function runTests() {
  console.log('------------------------------------------------------------');
  console.log('KEEDOHUB LAUNCH VALIDATION & FEEDBACK UNIT TESTS');
  console.log('------------------------------------------------------------');

  console.log('[TEST 1] Default launch checklist integrity...');
  assert.ok(DEFAULT_LAUNCH_CHECKLIST.length >= 8);
  const categories = new Set(DEFAULT_LAUNCH_CHECKLIST.map(item => item.category));
  assert.ok(categories.has('Product'));
  assert.ok(categories.has('Operations'));
  assert.ok(categories.has('Commercial'));
  assert.ok(categories.has('Security'));
  console.log('  [PASS] Launch checklist items and categories verified.');

  console.log('[TEST 2] Default customer feedback seed data...');
  assert.ok(DEFAULT_CUSTOMER_FEEDBACK.length >= 3);
  const feedback0 = DEFAULT_CUSTOMER_FEEDBACK[0];
  assert.ok(feedback0.title && feedback0.title.length > 0);
  assert.ok(feedback0.description && feedback0.description.length > 0);
  assert.ok(feedback0.category);
  assert.ok(feedback0.status === 'Submitted' || feedback0.status === 'Under Review' || feedback0.status === 'Addressed');
  console.log('  [PASS] Seed feedback items verified.');

  console.log('[TEST 3] Local customer feedback getter and setter...');
  const initial = getLocalCustomerFeedback();
  assert.ok(Array.isArray(initial));
  assert.ok(initial.length >= 3);

  const customItem: CustomerFeedbackSubmission = {
    id: 'fb-unit-test-1',
    clientUid: 'uid_test_artist',
    workspaceId: 'ws_test_artist',
    workspaceName: 'Test Artist Studio',
    accountType: 'Artist',
    category: 'Creative Resources',
    rating: 5,
    title: 'Superb Typography Systems',
    description: 'The creative pack fonts and layouts matched our release campaign perfectly.',
    status: 'Submitted',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  saveLocalCustomerFeedback([customItem, ...initial]);
  const retrieved = getLocalCustomerFeedback();
  assert.equal(retrieved[0].id, 'fb-unit-test-1');
  console.log('  [PASS] Local feedback caching verified.');

  console.log('[TEST 4] subscribeCustomerFeedback scoping (Client vs Admin)...');
  let receivedAdminList: CustomerFeedbackSubmission[] = [];
  const unsubAdmin = subscribeCustomerFeedback(list => {
    receivedAdminList = list;
  }, { isAdmin: true });
  assert.ok(receivedAdminList.length >= 3);
  unsubAdmin();

  let receivedClientList: CustomerFeedbackSubmission[] = [];
  const unsubClient = subscribeCustomerFeedback(list => {
    receivedClientList = list;
  }, { clientUid: 'uid_test_artist', isAdmin: false });
  assert.ok(receivedClientList.length >= 1);
  assert.ok(receivedClientList.every(i => i.clientUid === 'uid_test_artist'));
  unsubClient();

  let receivedUnauthedList: CustomerFeedbackSubmission[] = [];
  const unsubUnauth = subscribeCustomerFeedback(list => {
    receivedUnauthedList = list;
  });
  assert.ok(receivedUnauthedList.length >= 1);
  unsubUnauth();
  console.log('  [PASS] Scoped feedback subscription verified.');

  console.log('[TEST 5] updateFeedbackStatus local update...');
  await updateFeedbackStatus('fb-unit-test-1', 'Under Review', 'Verified by test');
  const updatedList = getLocalCustomerFeedback();
  const target = updatedList.find(i => i.id === 'fb-unit-test-1');
  assert.ok(target);
  assert.equal(target?.status, 'Under Review');
  assert.equal(target?.internalNotes, 'Verified by test');
  console.log('  [PASS] Status update verified.');

  console.log('------------------------------------------------------------');
  console.log('ALL LAUNCH VALIDATION & FEEDBACK UNIT TESTS PASSED!');
  console.log('------------------------------------------------------------');
  process.exit(0);
}

runTests().catch(err => {
  console.error('Launch validation test failed:', err);
  process.exit(1);
});
