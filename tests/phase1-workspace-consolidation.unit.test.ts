import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CLIENT_PRIMARY_NAV_IDS,
  formatClientWorkspaceHash,
  getRequestCategoriesForExperience,
  parseClientWorkspaceHash,
  resolveClientExperience,
  resolveClientRoute,
  type ClientTab,
} from '../src/lib/clientOS';
import { ADMIN_HQ_SECTIONS } from '../src/lib/adminHQNavigation';

function run() {
  // 1. Primary navigation consolidates cleanly into 5 core destinations + Account footer
  for (const [accountType, wsType, expectedMode] of [
    ['Artist', 'Artist', 'artist'],
    ['Brand', 'Brand', 'brand'],
    ['Company', 'Business', 'brand'],
  ] as const) {
    const exp = resolveClientExperience(accountType, wsType);
    assert.equal(exp.osMode, expectedMode);
    assert.equal(exp.navGroups.length, 1, 'Sidebar must use 1 clean primary navigation group without duplicate sections');
    const ids = exp.navGroups[0].items.map(item => item.id);
    assert.deepEqual(ids, ['home', 'creative-department', 'my-work', 'documents', 'membership']);
    assert.deepEqual(ids, [...CLIENT_PRIMARY_NAV_IDS]);
    assert.equal(new Set(ids).size, 5);
    assert.equal(exp.accountNavItem.id, 'account');
    assert.ok(!/\bOS\b/i.test(exp.osTitle), `Expected unified Creative Department framing, got ${exp.osTitle}`);
  }

  // 2. Every legacy route/deep-link resolves cleanly into the 5 consolidated views + Account
  const legacyCases: Array<{
    tab: ClientTab;
    isArtist: boolean;
    primaryTab: string;
    subKey?: 'creativeDeptTab' | 'creativePlanningView' | 'myWorkTab' | 'documentsTab' | 'accountTab';
    subValue?: string;
  }> = [
    { tab: 'overview', isArtist: true, primaryTab: 'home' },
    { tab: 'home', isArtist: false, primaryTab: 'home' },
    { tab: 'creative-hub', isArtist: true, primaryTab: 'creative-department', subKey: 'creativeDeptTab', subValue: 'catalog' },
    { tab: 'studio', isArtist: false, primaryTab: 'creative-department', subKey: 'creativeDeptTab', subValue: 'services' },
    { tab: 'concierge', isArtist: true, primaryTab: 'creative-department', subKey: 'creativeDeptTab', subValue: 'concierge' },
    { tab: 'releases', isArtist: true, primaryTab: 'creative-department', subKey: 'creativePlanningView', subValue: 'releases' },
    { tab: 'releases', isArtist: false, primaryTab: 'creative-department', subKey: 'creativeDeptTab', subValue: 'catalog' },
    { tab: 'content', isArtist: false, primaryTab: 'creative-department', subKey: 'creativePlanningView', subValue: 'content' },
    { tab: 'assets', isArtist: true, primaryTab: 'creative-department', subKey: 'creativeDeptTab', subValue: 'assets' },
    { tab: 'my-work', isArtist: true, primaryTab: 'my-work', subKey: 'myWorkTab', subValue: 'overview' },
    { tab: 'requests', isArtist: false, primaryTab: 'my-work', subKey: 'myWorkTab', subValue: 'requests' },
    { tab: 'projects', isArtist: true, primaryTab: 'my-work', subKey: 'myWorkTab', subValue: 'projects' },
    { tab: 'deliverables', isArtist: false, primaryTab: 'my-work', subKey: 'myWorkTab', subValue: 'deliverables' },
    { tab: 'updates', isArtist: true, primaryTab: 'my-work', subKey: 'myWorkTab', subValue: 'updates' },
    { tab: 'documents', isArtist: false, primaryTab: 'documents', subKey: 'documentsTab', subValue: 'department' },
    { tab: 'proposals', isArtist: true, primaryTab: 'documents', subKey: 'documentsTab', subValue: 'proposals' },
    { tab: 'invoices', isArtist: false, primaryTab: 'documents', subKey: 'documentsTab', subValue: 'financial' },
    { tab: 'billing', isArtist: true, primaryTab: 'membership' },
    { tab: 'membership', isArtist: false, primaryTab: 'membership' },
    { tab: 'account', isArtist: true, primaryTab: 'account', subKey: 'accountTab', subValue: 'profile' },
    { tab: 'artist-profile', isArtist: true, primaryTab: 'account', subKey: 'accountTab', subValue: 'identity' },
    { tab: 'brand', isArtist: false, primaryTab: 'account', subKey: 'accountTab', subValue: 'identity' },
  ];

  for (const tc of legacyCases) {
    const resolved = resolveClientRoute(tc.tab, tc.isArtist);
    assert.equal(resolved.primaryTab, tc.primaryTab, `Failed primaryTab for ${tc.tab}`);
    if (tc.subKey && tc.subValue) {
      assert.equal(resolved[tc.subKey], tc.subValue, `Failed ${tc.subKey} for ${tc.tab}`);
    }
    const formatted = formatClientWorkspaceHash(resolved);
    const parsed = parseClientWorkspaceHash(formatted, tc.isArtist);
    assert.ok(parsed, `Must round-trip hash ${formatted}`);
    assert.equal(parsed.primaryTab, resolved.primaryTab);
  }

  // 3. Hash router ignores Admin HQ and auth hashes
  assert.equal(parseClientWorkspaceHash('#/admin/overview', true), null);
  assert.equal(parseClientWorkspaceHash('#/admin-login', false), null);
  assert.equal(parseClientWorkspaceHash('#/login', true), null);
  assert.equal(parseClientWorkspaceHash('#/register', false), null);

  // 4. Legacy flat hashes route safely
  const parsedRequests = parseClientWorkspaceHash('#/requests', false);
  assert.equal(parsedRequests?.primaryTab, 'my-work');
  assert.equal(parsedRequests?.myWorkTab, 'requests');

  // 5. Artist vs Brand isolation across request categories
  const artistCats = getRequestCategoriesForExperience(true);
  const brandCats = getRequestCategoriesForExperience(false);
  assert.ok(!artistCats.includes('Brand Identity'));
  assert.ok(!brandCats.includes('Music Cover Artwork'));

  // 6. Admin HQ canonical 8 pillars remain untouched
  assert.equal(ADMIN_HQ_SECTIONS.length, 8);

  // 7. Source boundaries: no DIY DesignCanvasEditor leakage & no multi-app OS switching phrasing in client UI
  const rootDir = path.resolve(import.meta.dirname || process.cwd(), '..');
  const clientFiles = [
    'src/components/client/ClientWorkspace.tsx',
    'src/components/client/WorkspaceHome.tsx',
    'src/components/client/CreativeDepartmentView.tsx',
    'src/components/client/MyWorkView.tsx',
    'src/components/client/DocumentsView.tsx',
    'src/components/client/WorkspaceStudioHub.tsx',
    'src/components/client/WorkspaceSearchModal.tsx',
  ];

  for (const relPath of clientFiles) {
    const content = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
    assert.ok(!content.includes('DesignCanvasEditor'), `${relPath} must never import DesignCanvasEditor`);
    assert.ok(!content.includes('Design Canvas'), `${relPath} must never advertise Design Canvas`);
    assert.ok(!/Switch to (Brand|Artist) OS/i.test(content), `${relPath} must not contain multi-app OS switching copy`);
  }

  const clientWsSrc = fs.readFileSync(path.join(rootDir, 'src/components/client/ClientWorkspace.tsx'), 'utf8');
  assert.ok(clientWsSrc.includes('CreativeDepartmentView'), 'ClientWorkspace must render CreativeDepartmentView');
  assert.ok(clientWsSrc.includes('MyWorkView'), 'ClientWorkspace must render MyWorkView');
  assert.ok(clientWsSrc.includes('DocumentsView'), 'ClientWorkspace must render DocumentsView');
  assert.ok(clientWsSrc.includes('ClientBillingCenter'), 'ClientWorkspace must render ClientBillingCenter');
  assert.ok(clientWsSrc.includes('parseClientWorkspaceHash'), 'ClientWorkspace must integrate hash routing');

  console.log('ALL PHASE 1 CLIENT WORKSPACE CONSOLIDATION TESTS PASSED');
}

run();
