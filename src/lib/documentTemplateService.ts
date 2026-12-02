/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Unified Document Template & Governance Service
 * Bridges built-in Artist/Brand suites with Firestore Admin-managed templates, versioning,
 * visibility filtering, and immutable workspace issuance.
 */

import {
  CURATED_ARTIST_DOCUMENTS,
  CURATED_BRAND_DOCUMENTS,
  STANDARD_LEGAL_DISCLAIMER,
  assembleCuratedDocumentBody,
  type CuratedDocumentSuite,
} from '../data/curatedDocumentCatalog';
import { requiresLegalDisclaimer } from './financeDocuments';
import type {
  CorporateDocument,
  DocumentTemplateDepartment,
  DocumentTemplateRecord,
  DocumentType,
  Workspace,
} from '../types';

export function suiteToTemplateRecord(
  suite: CuratedDocumentSuite,
  departmentOverride?: DocumentTemplateDepartment,
): DocumentTemplateRecord {
  const now = '2026-01-01T00:00:00.000Z';
  return {
    id: suite.id,
    docType: suite.docType as DocumentType,
    department: departmentOverride || suite.audience,
    category: suite.category,
    title: suite.title,
    subtitle: suite.subtitle,
    purpose: suite.purpose,
    pageCountLabel: suite.pageCountLabel,
    formats: [...suite.formats],
    includedSections: [...suite.includedSections],
    spreadArchetype: suite.spreadArchetype,
    intakeFields: suite.intakeFields.map(f => ({ ...f })),
    legalDisclaimer: suite.legalDisclaimer,
    requiresLegalReview: Boolean(suite.requiresLegalReview || requiresLegalDisclaimer(suite.docType)),
    outputConfig: {
      orientation: 'portrait',
      pageSize: 'a4',
      showCoverPage: true,
      showPageNumbers: true,
    },
    status: 'Published',
    version: suite.version || 'v1.0',
    visibility: 'AllClients',
    usageCount: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export const DEFAULT_SHARED_TEMPLATES: DocumentTemplateRecord[] = [
  {
    id: 'doc-suite-shared-project-kickoff',
    docType: 'client_project_brief',
    department: 'Shared',
    category: 'Shared Operations',
    title: 'Cross-Department Studio Kickoff & Delivery Memo',
    subtitle: 'Unified operational kickoff memo linking scope milestones, SLA windows & sign-off.',
    purpose: 'Used across Artist and Brand departments when aligning cross-functional studio teams on delivery dates and asset handovers.',
    pageCountLabel: '2 Pages · Operations PDF',
    formats: ['PDF'],
    includedSections: [
      'Workspace & Department Scope Header',
      'SLA Turnaround Milestones & Assigned Producer',
      'Asset Checklist & Client Approval Cadence',
      'Delivery Handover & Revision Policy Summary',
    ],
    spreadArchetype: 'proposal',
    intakeFields: [
      { key: 'scopeSummary', label: 'Production Scope & Milestones', placeholder: 'Outline key stages and target delivery window…', type: 'textarea', required: true },
      { key: 'slaNotes', label: 'Turnaround SLA & Revision Policy Notes', placeholder: 'Standard or Priority SLA notes…', type: 'text' },
    ],
    outputConfig: {
      orientation: 'portrait',
      pageSize: 'a4',
      showCoverPage: false,
      showPageNumbers: true,
    },
    status: 'Published',
    version: 'v1.0',
    visibility: 'AllClients',
    usageCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'doc-suite-shared-asset-handover',
    docType: 'asset_handover',
    department: 'Shared',
    category: 'Shared Operations',
    title: 'Master Creative Asset Handover Certificate',
    subtitle: 'Official custody transfer log confirming final files, formats, and workspace storage delivery.',
    purpose: 'Documents clean completion and transfer of approved deliverables for both Artist and Brand client engagements.',
    pageCountLabel: '1–2 Pages · Handover PDF',
    formats: ['PDF'],
    includedSections: [
      'Delivered Package & File Format Inventory',
      'Master Storage Location & Version Reference',
      'Rights & Permitted Use Summary',
      'Studio Producer & Workspace Acceptance Sign-Off',
    ],
    spreadArchetype: 'stationery',
    intakeFields: [
      { key: 'deliveredAssets', label: 'Delivered Files & Format Manifest', placeholder: 'List ZIP archives, masters, print PDFs, and asset links…', type: 'textarea', required: true },
    ],
    outputConfig: {
      orientation: 'portrait',
      pageSize: 'a4',
      showCoverPage: false,
      showPageNumbers: true,
    },
    status: 'Published',
    version: 'v1.0',
    visibility: 'AllClients',
    usageCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_DOCUMENT_TEMPLATES: DocumentTemplateRecord[] = [
  ...CURATED_ARTIST_DOCUMENTS.map(s => suiteToTemplateRecord(s, 'Artist')),
  ...CURATED_BRAND_DOCUMENTS.map(s => suiteToTemplateRecord(s, 'Brand')),
  ...DEFAULT_SHARED_TEMPLATES,
];

/**
 * Merges Firestore custom/overridden templates on top of canonical built-in defaults.
 */
export function mergeTemplatesWithDefaults(
  firestoreTemplates: DocumentTemplateRecord[],
  defaults: DocumentTemplateRecord[] = DEFAULT_DOCUMENT_TEMPLATES,
): DocumentTemplateRecord[] {
  const byId = new Map<string, DocumentTemplateRecord>();
  for (const tpl of defaults) {
    byId.set(tpl.id, tpl);
  }
  for (const tpl of firestoreTemplates) {
    if (tpl?.id) {
      byId.set(tpl.id, tpl);
    }
  }
  return Array.from(byId.values());
}

/**
 * Admin filter: partitions templates strictly by Department ownership.
 */
export function filterTemplatesForDepartment(
  templates: DocumentTemplateRecord[],
  department: DocumentTemplateDepartment,
): DocumentTemplateRecord[] {
  return templates.filter(tpl => tpl.department === department);
}

/**
 * Client filter: returns only Published, visible templates matching the client's Artist/Brand experience (plus Shared).
 */
export function filterTemplatesForClient(params: {
  templates: DocumentTemplateRecord[];
  accountType: 'Artist' | 'Brand';
  workspaceId?: string;
}): CuratedDocumentSuite[] {
  const { templates, accountType, workspaceId } = params;
  return templates
    .filter(tpl => {
      if (tpl.status !== 'Published') return false;
      if (tpl.visibility === 'AdminOnly') return false;
      if (tpl.visibility === 'WorkspaceOnly') {
        if (!workspaceId || !(tpl.allowedWorkspaceIds || []).includes(workspaceId)) {
          return false;
        }
      }
      return tpl.department === accountType || tpl.department === 'Shared';
    })
    .map(tpl => templateRecordToCuratedSuite(tpl, accountType));
}

export function templateRecordToCuratedSuite(
  tpl: DocumentTemplateRecord,
  fallbackAudience: 'Artist' | 'Brand' = 'Brand',
): CuratedDocumentSuite {
  return {
    id: tpl.id,
    docType: tpl.docType,
    audience: tpl.department === 'Artist' || tpl.department === 'Brand' ? tpl.department : fallbackAudience,
    category: tpl.category,
    title: tpl.title,
    subtitle: tpl.subtitle,
    purpose: tpl.purpose,
    pageCountLabel: tpl.pageCountLabel,
    formats: tpl.formats && tpl.formats.length > 0 ? tpl.formats : ['PDF'],
    includedSections: tpl.includedSections || [],
    serviceCategory: tpl.department === 'Artist' ? 'Artist Promotional Graphics' : 'Other Creative Work',
    turnaroundHint: '2–5 business days',
    spreadArchetype: tpl.spreadArchetype || 'profile',
    version: tpl.version || 'v1.0',
    requiresLegalReview: Boolean(tpl.requiresLegalReview || requiresLegalDisclaimer(tpl.docType)),
    legalDisclaimer: tpl.legalDisclaimer,
    intakeFields: tpl.intakeFields || [],
  };
}

/**
 * Increments template minor version safely (`v1.0` -> `v1.1`).
 */
export function bumpTemplateVersion(currentVersion?: string): string {
  const match = String(currentVersion || 'v1.0').trim().match(/^v?(\d+)\.(\d+)$/i);
  if (!match) return 'v1.1';
  const major = Number(match[1]);
  const minor = Number(match[2]) + 1;
  return `v${major}.${minor}`;
}

/**
 * Builds an Admin-issued workspace document from any DocumentTemplateRecord without mutating historical versions.
 */
export function buildIssuedDocumentFromTemplate(params: {
  template: DocumentTemplateRecord;
  workspace: Workspace;
  recipientName?: string;
  recipientEmail?: string;
  customAnswers?: Record<string, string>;
  issuedByUid: string;
  issuedByName?: string;
  referenceNo?: string;
}): Omit<CorporateDocument, 'id'> {
  const {
    template,
    workspace,
    recipientName,
    recipientEmail,
    customAnswers = {},
    issuedByUid,
    issuedByName = 'KeedoHub Studio Admin',
    referenceNo,
  } = params;

  const now = new Date().toISOString();
  const dateStr = now.slice(0, 10);
  const wsPrefix = (workspace.name || 'KH').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'KH';
  const generatedRef =
    referenceNo?.trim() || `${wsPrefix}-DOC-${now.slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`;

  const suite = templateRecordToCuratedSuite(
    template,
    workspace.type === 'Artist' ? 'Artist' : 'Brand',
  );

  const answersWithDefaults: Record<string, string> = {};
  (template.intakeFields || []).forEach(field => {
    answersWithDefaults[field.key] =
      customAnswers[field.key]?.trim() ||
      (template.bodySkeleton ? '' : `Prepared via ${template.title} (${template.version})`);
  });

  const bodyContent = template.bodySkeleton?.trim()
    ? `${template.bodySkeleton.trim()}\n\n${assembleCuratedDocumentBody({
        suite,
        workspaceName: workspace.name,
        answers: customAnswers,
      })}`
    : assembleCuratedDocumentBody({
        suite,
        workspaceName: workspace.name,
        answers: answersWithDefaults,
      });

  const disclaimer =
    template.legalDisclaimer?.trim() ||
    (template.requiresLegalReview || requiresLegalDisclaimer(template.docType)
      ? STANDARD_LEGAL_DISCLAIMER
      : undefined);

  return {
    workspaceId: workspace.id,
    library: workspace.type === 'Artist' ? 'artist' : 'brand',
    department: template.department,
    type: template.docType,
    title: `${template.title} — ${workspace.name}`.slice(0, 155),
    referenceNo: generatedRef,
    date: dateStr,
    recipientName: recipientName?.trim() || workspace.name,
    recipientOrg: workspace.name,
    recipientEmail: recipientEmail?.trim() || workspace.contactEmail || '',
    authorName: issuedByName,
    authorRole: `${template.department} Department · KeedoHub`,
    status: 'Issued',
    subject: template.subtitle,
    bodyContent,
    issuedByAdmin: true,
    issuedByUid,
    templateId: template.id,
    templateVersion: template.version || 'v1.0',
    ...(disclaimer ? { disclaimer } : {}),
    createdAt: now,
    updatedAt: now,
  };
}
