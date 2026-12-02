/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Phase 3 Documents, Member ID, Admin Ownership & Final Integration Unit Tests
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildMemberVerificationUrl,
  deriveDeterministicMemberId,
  generateMemberIdCardPdfBlob,
  generateMemberIdCardSvgString,
  getOrAssignMemberId,
  isValidMemberId,
  verifyMemberIdRecord,
} from '../src/lib/memberIdService';
import {
  allocateUniqueMemberId,
  buildSanitizedPublicVerificationResponse,
  deriveCandidateMemberId,
} from '../functions/src/memberIdEngine';
import {
  CURATED_ARTIST_DOCUMENTS,
  CURATED_BRAND_DOCUMENTS,
  STANDARD_LEGAL_DISCLAIMER,
  assembleCuratedDocumentBody,
  validateCuratedSuiteIntake,
} from '../src/data/curatedDocumentCatalog';
import {
  ARTIST_DOCUMENT_TYPE_OPTIONS,
  BRAND_DOCUMENT_TYPE_OPTIONS,
  isCommercialDocumentType,
  requiresLegalDisclaimer,
} from '../src/lib/financeDocuments';
import {
  DEFAULT_DOCUMENT_TEMPLATES,
  DEFAULT_SHARED_TEMPLATES,
  buildIssuedDocumentFromTemplate,
  bumpTemplateVersion,
  filterTemplatesForClient,
  filterTemplatesForDepartment,
  mergeTemplatesWithDefaults,
} from '../src/lib/documentTemplateService';
import {
  buildCorporateDocumentPdfInstance,
  generateCorporateDocumentPdfBlob,
} from '../src/utils/pdfGenerator';
import { ADMIN_HQ_SECTIONS } from '../src/lib/adminHQNavigation';
import type { CorporateDocument, DocumentTemplateRecord, Workspace } from '../src/types';

async function run() {
  console.log('[PHASE 3 TEST 1] Member ID Determinism, Collision Resolution & Zero-UID Leakage');
  const uid1 = 'firebase_uid_alpha_992184';
  const uid2 = 'firebase_uid_beta_449102';

  const idArt1 = deriveDeterministicMemberId('Artist', uid1);
  const idArt1Repeat = deriveDeterministicMemberId('Artist', uid1);
  const idArt2 = deriveDeterministicMemberId('Artist', uid2);
  const idBrand1 = deriveDeterministicMemberId('Brand', uid1);

  assert.equal(idArt1, idArt1Repeat, 'Member ID derivation must be deterministic across calls');
  assert.notEqual(idArt1, idArt2, 'Distinct UIDs must yield distinct Member IDs');
  assert.notEqual(idArt1, idBrand1, 'Artist and Brand prefixes must differ for same UID');
  assert.match(idArt1, /^KH-ART-[A-Z0-9]{6}$/);
  assert.match(idBrand1, /^KH-BRD-[A-Z0-9]{6}$/);
  assert.ok(!idArt1.includes(uid1), 'Member ID must never expose raw Firebase UID');
  assert.ok(isValidMemberId(idArt1));
  assert.ok(!isValidMemberId(uid1));
  assert.ok(!isValidMemberId('KH-ADMIN-123456'));

  // Engine parity with attempt=0 and transactional collision resolution
  assert.equal(
    deriveCandidateMemberId('Artist', uid1, 0),
    idArt1,
    'Cloud Functions memberIdEngine attempt=0 must match frontend deterministic ID',
  );

  const collisionA0 = deriveCandidateMemberId('Artist', uid1, 0);
  const collisionA1 = deriveCandidateMemberId('Artist', uid1, 1);
  const collisionA2 = deriveCandidateMemberId('Artist', uid1, 2);
  assert.notEqual(collisionA0, collisionA1);
  assert.notEqual(collisionA1, collisionA2);

  const mockTakenRegistry = new Map<string, string>([
    [collisionA0, 'other_uid_1'],
    [collisionA1, 'other_uid_2'],
  ]);
  const allocated = await allocateUniqueMemberId({
    uid: uid1,
    accountType: 'Artist',
    checkCandidateOwner: async candidateId => ({
      exists: mockTakenRegistry.has(candidateId),
      ownerUid: mockTakenRegistry.get(candidateId),
    }),
  });
  assert.equal(allocated, collisionA2, 'Collision allocator must advance past taken candidates');
  assert.ok(!mockTakenRegistry.has(allocated));

  // Idempotent preservation for same owner UID
  const preservedForOwner = await allocateUniqueMemberId({
    uid: 'other_uid_1',
    accountType: 'Artist',
    preferredExistingId: collisionA0,
    checkCandidateOwner: async candidateId => ({
      exists: mockTakenRegistry.has(candidateId),
      ownerUid: mockTakenRegistry.get(candidateId),
    }),
  });
  assert.equal(preservedForOwner, collisionA0);

  // Legacy profile fallback without stored memberId
  const legacyAssigned = getOrAssignMemberId({
    profile: { uid: uid2, accountType: 'Brand' },
    uid: uid2,
  });
  assert.match(legacyAssigned, /^KH-BRD-[A-Z0-9]{6}$/);

  // Stored valid memberId always wins over regeneration
  assert.equal(
    getOrAssignMemberId({
      profile: { uid: uid2, memberId: 'KH-ART-ZX992A', accountType: 'Artist' },
      uid: uid2,
    }),
    'KH-ART-ZX992A',
  );

  console.log('[PHASE 3 TEST 2] Public Registry Verification (Active, Suspended, Unregistered, Invalid) & Zero-PII');
  const verifyUrl = buildMemberVerificationUrl(idArt1);
  assert.ok(verifyUrl.includes('?verifyMember=KH-ART-'), 'Verification URL must carry ?verifyMember query param');

  const formatOnlyValid = verifyMemberIdRecord(idArt1);
  assert.equal(formatOnlyValid.valid, true);
  assert.equal(formatOnlyValid.verificationSource, 'format_only');
  assert.equal(formatOnlyValid.department, 'Artist');

  const verifiedInvalid = verifyMemberIdRecord('BAD-ID-000');
  assert.equal(verifiedInvalid.valid, false);
  assert.equal(verifiedInvalid.status, 'Invalid Member ID');

  // Unregistered syntax-valid ID MUST fail server verification (rejects forged valid-format IDs)
  const unregisteredRes = buildSanitizedPublicVerificationResponse({
    rawMemberId: 'KH-ART-ZZZZ99',
    credential: null,
  });
  assert.equal(unregisteredRes.valid, false);
  assert.equal(unregisteredRes.registered, false);
  assert.equal(unregisteredRes.status, 'Unregistered Member ID');

  // Registered Active ID returns zero PII
  const registeredActiveRes = buildSanitizedPublicVerificationResponse({
    rawMemberId: idArt1,
    credential: {
      memberId: idArt1,
      uid: uid1,
      department: 'Artist',
      status: 'Active',
      membershipTier: 'Pro Artist Department',
      memberSince: '2026-03-14T10:00:00.000Z',
    } as any,
    liveStatus: 'Active',
    liveMembershipTier: 'Pro Artist Department',
  });
  assert.equal(registeredActiveRes.valid, true);
  assert.equal(registeredActiveRes.registered, true);
  assert.equal(registeredActiveRes.status, 'Verified Active');
  assert.equal(registeredActiveRes.memberSinceYear, '2026');
  const verifiedJson = JSON.stringify(registeredActiveRes);
  assert.ok(!verifiedJson.includes('@'), 'Verification result must never expose email PII');
  assert.ok(!verifiedJson.includes(uid1), 'Verification result must never expose UID');
  assert.ok(!('uid' in registeredActiveRes));

  // Registered Suspended ID reflects Suspended live status
  const registeredSuspendedRes = buildSanitizedPublicVerificationResponse({
    rawMemberId: idBrand1,
    credential: {
      memberId: idBrand1,
      department: 'Brand',
      status: 'Active',
      membershipTier: 'Brand Enterprise',
      memberSince: '2026-02-01T00:00:00.000Z',
    },
    liveStatus: 'Suspended',
  });
  assert.equal(registeredSuspendedRes.valid, false);
  assert.equal(registeredSuspendedRes.registered, true);
  assert.equal(registeredSuspendedRes.status, 'Verified Suspended');

  console.log('[PHASE 3 TEST 3] Member ID SVG & CR80 PDF Card Generation (Active & Suspended)');
  const svgCard = generateMemberIdCardSvgString({
    memberId: idArt1,
    displayName: 'Tola Vance',
    organizationName: 'Vance Sound',
    accountType: 'Artist',
    membershipTier: 'Pro Artist Department',
    memberSince: '2026-03-14',
    status: 'Active',
  });
  assert.ok(svgCard.startsWith('<svg'), 'SVG card string must start with <svg');
  assert.ok(svgCard.includes(idArt1), 'SVG card must embed Member ID');
  assert.ok(svgCard.includes('Tola Vance'), 'SVG card must embed Member display name');
  assert.ok(svgCard.includes('MEMBER ACTIVE'));
  assert.ok(!svgCard.includes(uid1), 'SVG card must not embed Firebase UID');

  const svgSuspended = generateMemberIdCardSvgString({
    memberId: idBrand1,
    displayName: 'Kora Studio',
    organizationName: 'Kora Apparel Ltd',
    accountType: 'Brand',
    status: 'Suspended',
  });
  assert.ok(svgSuspended.includes('SUSPENDED'));

  const cardPdfBlob = generateMemberIdCardPdfBlob({
    memberId: idBrand1,
    displayName: 'Kora Studio',
    organizationName: 'Kora Apparel Ltd',
    accountType: 'Brand',
    membershipTier: 'Brand Enterprise',
    memberSince: '2026-02-01',
    status: 'Active',
  });
  assert.ok(cardPdfBlob.size > 1000, 'CR80 Member ID PDF blob must contain generated PDF bytes');
  const cardPdfBytes = new Uint8Array(await cardPdfBlob.slice(0, 8).arrayBuffer());
  assert.equal(new TextDecoder().decode(cardPdfBytes).slice(0, 5), '%PDF-', 'Card PDF must begin with %PDF- signature');

  console.log('[PHASE 3 TEST 4] Document Catalog Reconciliation, Uniqueness & Required Field Enforcement');
  assert.equal(CURATED_ARTIST_DOCUMENTS.length, 16, 'Expected 16 Artist curated document suites');
  assert.equal(CURATED_BRAND_DOCUMENTS.length, 16, 'Expected 16 Brand curated document suites');
  assert.equal(DEFAULT_SHARED_TEMPLATES.length, 2, 'Expected 2 Shared operational templates');
  assert.equal(DEFAULT_DOCUMENT_TEMPLATES.length, 34, 'Expected 34 total default document templates (16 + 16 + 2)');

  const allIds = DEFAULT_DOCUMENT_TEMPLATES.map(t => t.id);
  assert.equal(new Set(allIds).size, DEFAULT_DOCUMENT_TEMPLATES.length, 'Every default template ID must be unique');

  for (const tpl of DEFAULT_DOCUMENT_TEMPLATES) {
    assert.ok(tpl.title.trim().length > 0, `Template ${tpl.id} must have non-empty title`);
    assert.ok(tpl.subtitle.trim().length > 0, `Template ${tpl.id} must have non-empty subtitle`);
    assert.ok(tpl.purpose.trim().length > 0, `Template ${tpl.id} must have non-empty purpose`);
    assert.ok(tpl.category.trim().length > 0, `Template ${tpl.id} must have non-empty category`);
    assert.ok(tpl.includedSections.length > 0, `Template ${tpl.id} must include >= 1 section`);
    assert.ok(tpl.intakeFields.length > 0, `Template ${tpl.id} must define >= 1 intake field`);
    assert.equal(
      isCommercialDocumentType(tpl.docType),
      false,
      `Document catalog template ${tpl.id} (${tpl.docType}) must remain strictly non-commercial`,
    );

    const hasRequired = tpl.intakeFields.some(f => f.required);
    if (hasRequired) {
      const blankValidation = validateCuratedSuiteIntake(tpl, {});
      assert.equal(blankValidation.valid, false, `Template ${tpl.id} must reject blank required fields`);
      assert.ok(blankValidation.missingFieldLabel);
    }

    const filledAnswers: Record<string, string> = {};
    for (const field of tpl.intakeFields) {
      if (field.required) {
        filledAnswers[field.key] = `Verified entry for ${field.label}`;
      }
    }
    const okValidation = validateCuratedSuiteIntake(tpl, filledAnswers);
    assert.equal(okValidation.valid, true, `Template ${tpl.id} must pass validation when required fields are supplied`);
  }

  assert.ok(ARTIST_DOCUMENT_TYPE_OPTIONS.length >= 16, 'Artist options must include full Phase 3 suite');
  assert.ok(BRAND_DOCUMENT_TYPE_OPTIONS.length >= 16, 'Brand options must include full Phase 3 suite');

  const legalTypes = [
    'split_sheet',
    'collaboration_agreement_memo',
    'music_licensing_memo',
    'service_agreement_memo',
    'nda_template',
    'master_authorization',
    'producer_agreement_memo',
  ];
  for (const t of legalTypes) {
    assert.equal(requiresLegalDisclaimer(t), true, `Document type ${t} must require legal disclaimer`);
  }
  assert.equal(requiresLegalDisclaimer('epk'), false);
  assert.equal(requiresLegalDisclaimer('brand_guideline'), false);

  for (const suite of [...CURATED_ARTIST_DOCUMENTS, ...CURATED_BRAND_DOCUMENTS]) {
    const body = assembleCuratedDocumentBody({
      suite,
      workspaceName: 'Test Workspace Studio',
      answers: { overview: 'Structured editorial brief summary.' },
    });
    assert.ok(body.includes('## OVERVIEW & PURPOSE'), `Suite ${suite.id} assembled body must include ## OVERVIEW & PURPOSE`);
    if (suite.requiresLegalReview || requiresLegalDisclaimer(suite.docType)) {
      assert.ok(
        body.includes('## LEGAL & USE NOTICE') && body.includes(STANDARD_LEGAL_DISCLAIMER.slice(0, 40)),
        `Legal suite ${suite.id} must embed STANDARD_LEGAL_DISCLAIMER`,
      );
    }
  }

  console.log('[PHASE 3 TEST 5] Representative Multi-Type Branded PDF Generation (7 Document Types)');
  const artistWorkspace: Workspace = {
    id: 'ws-test-artist-1',
    name: 'Tola Vance Sound',
    type: 'Artist',
    ownerId: uid1,
    createdAt: '2026-01-01T00:00:00.000Z',
    contactEmail: 'mgmt@tolavance.com',
    brand: {
      name: 'Tola Vance Sound',
      tagline: 'AFRO-SOUL · RECORDING & LIVE',
      primaryColor: '#FF1E1E',
      secondaryColor: '#101014',
      accentColor: '#FFFFFF',
    },
  };

  const brandWorkspace: Workspace = {
    id: 'ws-test-brand-1',
    name: 'Nero Coffee Roasters',
    type: 'Brand',
    ownerId: uid2,
    createdAt: '2026-01-01T00:00:00.000Z',
    contactEmail: 'brand@neroroasters.com',
    brand: {
      name: 'Nero Coffee Roasters',
      tagline: 'CRAFT ROASTING · VISUAL IDENTITY',
      primaryColor: '#D9381E',
      secondaryColor: '#121318',
      accentColor: '#F5EFE6',
    },
  };

  const representativeSpecs: Array<{
    templateId: string;
    expectedType: string;
    workspace: Workspace;
    minPages: number;
  }> = [
    { templateId: 'doc-suite-artist-epk', expectedType: 'epk', workspace: artistWorkspace, minPages: 2 },
    { templateId: 'doc-suite-artist-music-production-brief', expectedType: 'music_production_brief', workspace: artistWorkspace, minPages: 1 },
    { templateId: 'doc-suite-artist-split-sheet', expectedType: 'split_sheet', workspace: artistWorkspace, minPages: 1 },
    { templateId: 'doc-suite-brand-company-profile', expectedType: 'company_profile', workspace: brandWorkspace, minPages: 2 },
    { templateId: 'doc-suite-brand-guidelines', expectedType: 'brand_guideline', workspace: brandWorkspace, minPages: 2 },
    { templateId: 'doc-suite-brand-proposal-deck', expectedType: 'business_proposal', workspace: brandWorkspace, minPages: 1 },
    { templateId: 'doc-suite-shared-asset-handover', expectedType: 'asset_handover', workspace: brandWorkspace, minPages: 1 },
  ];

  for (const spec of representativeSpecs) {
    const tpl = DEFAULT_DOCUMENT_TEMPLATES.find(t => t.id === spec.templateId);
    assert.ok(tpl, `Representative template ${spec.templateId} must exist in DEFAULT_DOCUMENT_TEMPLATES`);
    assert.equal(tpl.docType, spec.expectedType);

    const customAnswers: Record<string, string> = {};
    for (const f of tpl.intakeFields) {
      customAnswers[f.key] = `Approved verification sample content for ${f.label} (${spec.workspace.name}).`;
    }
    const issued = buildIssuedDocumentFromTemplate({
      template: tpl,
      workspace: spec.workspace,
      customAnswers,
      issuedByUid: 'admin-verifier-1',
    });
    const fullDoc: CorporateDocument = { ...issued, id: `pdf-check-${spec.expectedType}` };

    const pdfInstance = buildCorporateDocumentPdfInstance(fullDoc, spec.workspace);
    assert.ok(
      pdfInstance.getNumberOfPages() >= spec.minPages,
      `PDF for ${spec.expectedType} must generate >= ${spec.minPages} pages`,
    );

    const blob = generateCorporateDocumentPdfBlob(fullDoc, spec.workspace);
    assert.ok(blob.size > 2000, `PDF blob for ${spec.expectedType} must exceed 2000 bytes (got ${blob.size})`);
    const hdr = new TextDecoder().decode(new Uint8Array(await blob.slice(0, 8).arrayBuffer()));
    assert.ok(hdr.startsWith('%PDF-'), `PDF for ${spec.expectedType} must start with %PDF-`);
  }

  // Long multi-page pagination stress check
  const longNdaBody = Array.from({ length: 18 }, (_, i) => (
    `## CLAUSE ${i + 1}: CONFIDENTIALITY & CREATIVE ASSET CUSTODY\n` +
    `Party recipients engaging with ${brandWorkspace.name} agree to maintain strict confidentiality across brand systems, packaging dielines, release plans, and campaign direction materials during engagement.`
  )).join('\n\n');

  const sampleCorporateDoc: CorporateDocument = {
    id: 'doc-test-nda',
    workspaceId: brandWorkspace.id,
    library: 'brand',
    department: 'Brand',
    type: 'nda_template',
    title: 'Mutual NDA & Brand Guidelines Dossier',
    referenceNo: 'NERO-NDA-2026-01',
    date: '2026-05-12',
    recipientName: 'Studio Creative Partner',
    recipientOrg: 'Partner Agency',
    authorName: 'Platform Admin',
    authorRole: 'Brand Operations',
    status: 'Issued',
    subject: 'Mutual Confidentiality & Brand Custody Dossier',
    bodyContent: longNdaBody,
    templateId: 'doc-suite-brand-nda-brief',
    templateVersion: 'v1.0',
    disclaimer: STANDARD_LEGAL_DISCLAIMER,
    issuedByAdmin: true,
    createdAt: '2026-05-12T00:00:00.000Z',
    updatedAt: '2026-05-12T00:00:00.000Z',
  };

  const pdfInstance = buildCorporateDocumentPdfInstance(sampleCorporateDoc, brandWorkspace);
  assert.ok(pdfInstance.getNumberOfPages() >= 2, 'Long multi-section dossier must paginate cleanly across >= 2 pages');

  console.log('[PHASE 3 TEST 6] Admin Document Template Governance, Versioning & Visibility Isolation');
  const customDraftTemplate: DocumentTemplateRecord = {
    ...DEFAULT_DOCUMENT_TEMPLATES[0],
    id: 'tpl-custom-artist-draft',
    department: 'Artist',
    title: 'Internal Draft Artist Release Sheet',
    status: 'Draft',
    visibility: 'AllClients',
    version: 'v1.0',
  };
  const customWorkspaceOnlyTemplate: DocumentTemplateRecord = {
    ...DEFAULT_DOCUMENT_TEMPLATES[0],
    id: 'tpl-ws-only-brand',
    department: 'Brand',
    title: 'Exclusive Flagship Brand Dossier',
    status: 'Published',
    visibility: 'WorkspaceOnly',
    allowedWorkspaceIds: ['ws-vip-99'],
    version: 'v1.2',
  };
  const customRetiredTemplate: DocumentTemplateRecord = {
    ...DEFAULT_DOCUMENT_TEMPLATES[0],
    id: 'tpl-retired-shared',
    department: 'Shared',
    title: 'Retired Legacy Operations Sheet',
    status: 'Retired',
    visibility: 'AllClients',
    version: 'v2.0',
  };

  const merged = mergeTemplatesWithDefaults([
    customDraftTemplate,
    customWorkspaceOnlyTemplate,
    customRetiredTemplate,
  ]);

  const artistAdminList = filterTemplatesForDepartment(merged, 'Artist');
  const brandAdminList = filterTemplatesForDepartment(merged, 'Brand');
  const sharedAdminList = filterTemplatesForDepartment(merged, 'Shared');
  assert.ok(artistAdminList.every(t => t.department === 'Artist'));
  assert.ok(brandAdminList.every(t => t.department === 'Brand'));
  assert.ok(sharedAdminList.every(t => t.department === 'Shared'));
  assert.ok(artistAdminList.some(t => t.id === 'tpl-custom-artist-draft'));

  const visibleToArtist = filterTemplatesForClient({
    templates: merged,
    accountType: 'Artist',
    workspaceId: 'ws-artist-1',
  });
  assert.ok(!visibleToArtist.some(s => s.id === 'tpl-custom-artist-draft'), 'Draft templates must not appear to clients');
  assert.ok(!visibleToArtist.some(s => s.id === 'tpl-retired-shared'), 'Retired templates must not appear to clients');
  assert.ok(visibleToArtist.some(s => s.id === 'doc-suite-shared-project-kickoff'), 'Published Shared templates must appear to Artist clients');

  const visibleToNonVipBrand = filterTemplatesForClient({
    templates: merged,
    accountType: 'Brand',
    workspaceId: 'ws-standard-1',
  });
  assert.ok(!visibleToNonVipBrand.some(s => s.id === 'tpl-ws-only-brand'), 'WorkspaceOnly template must be hidden from other workspaces');

  const visibleToVipBrand = filterTemplatesForClient({
    templates: merged,
    accountType: 'Brand',
    workspaceId: 'ws-vip-99',
  });
  assert.ok(visibleToVipBrand.some(s => s.id === 'tpl-ws-only-brand'), 'WorkspaceOnly template must appear for allowed workspace');

  assert.equal(bumpTemplateVersion('v1.0'), 'v1.1');
  assert.equal(bumpTemplateVersion('v2.4'), 'v2.5');
  const issuedV1 = buildIssuedDocumentFromTemplate({
    template: customWorkspaceOnlyTemplate,
    workspace: brandWorkspace,
    issuedByUid: 'admin-uid-1',
  });
  assert.equal(issuedV1.templateVersion, 'v1.2');
  assert.equal(issuedV1.status, 'Issued');
  assert.equal(issuedV1.issuedByAdmin, true);

  console.log('[PHASE 3 TEST 7] Security Rules, Cloud Functions Registry, Admin HQ Invariants & Ownership Boundaries');
  assert.equal(ADMIN_HQ_SECTIONS.length, 8, 'Canonical 8 Admin HQ sections must remain unchanged');
  const root = process.cwd();
  const rulesSrc = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  assert.ok(!rulesSrc.includes('|| true'), 'firestore.rules must never use permissive || true');
  assert.ok(rulesSrc.includes('match /documentTemplates/{templateId}'), 'firestore.rules must define documentTemplates rules');
  assert.ok(rulesSrc.includes('match /memberCredentials/{memberId}'), 'firestore.rules must define memberCredentials rules');
  assert.ok(
    rulesSrc.includes("allow get: if isPlatformAdmin() || (isSignedIn() && resource.data.uid == request.auth.uid);") &&
      rulesSrc.includes('allow write: if false;'),
    'memberCredentials must forbid client writes and public reads',
  );
  assert.ok(
    rulesSrc.includes("'memberId', 'memberSince', 'membershipTier'") &&
      rulesSrc.includes("request.resource.data.memberId.matches('^KH-(ART|BRD)-[A-Z0-9]{6}$')"),
    'firestore.rules must lock memberId format and prevent client tampering',
  );

  const functionsSrc = fs.readFileSync(path.join(root, 'functions/src/index.ts'), 'utf8');
  assert.ok(functionsSrc.includes('export const ensureClientMemberId'), 'functions/src/index.ts must export ensureClientMemberId');
  assert.ok(functionsSrc.includes('export const verifyPublicMemberId'), 'functions/src/index.ts must export verifyPublicMemberId');

  // Verify Admin Department & Shared Operations ownership boundaries
  const deptConsoleSrc = fs.readFileSync(path.join(root, 'src/components/admin/AdminDepartmentConsole.tsx'), 'utf8');
  const sharedOpsSrc = fs.readFileSync(path.join(root, 'src/components/admin/AdminSharedOperations.tsx'), 'utf8');
  const creativeProductsAdminSrc = fs.readFileSync(path.join(root, 'src/components/admin/AdminCreativeProducts.tsx'), 'utf8');
  assert.ok(deptConsoleSrc.includes('CorporateDocuments'), 'AdminDepartmentConsole must host Artist & Brand document suites');
  assert.ok(sharedOpsSrc.includes('<CorporateDocuments departmentScope="Shared"'), 'AdminSharedOperations must host Shared Document Templates & Archive');
  assert.ok(!creativeProductsAdminSrc.includes('DocumentTemplateManager'), 'Creative Products must remain distinct from Document Template Governance');

  // Ensure Canvas remains Admin-only
  const clientFiles = [
    'src/components/client/MemberIdCard.tsx',
    'src/components/client/ArtistDocumentLibrary.tsx',
    'src/components/client/BrandDocumentLibrary.tsx',
    'src/components/client/ClientWorkspace.tsx',
  ];
  for (const rel of clientFiles) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(!content.includes('DesignCanvasEditor'), `${rel} must not expose Admin DesignCanvasEditor`);
  }

  console.log('ALL PHASE 3 DOCUMENTS, MEMBER ID & ADMIN GOVERNANCE TESTS PASSED');
  process.exit(0);
}

void run().catch(err => {
  console.error(err);
  process.exit(1);
});
