/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Admin Document Template Governance & Issuance Panel
 * Embedded directly within Artist Department, Brand Department, and Shared Operations.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Archive,
  CheckCircle2,
  Edit3,
  Eye,
  FilePlus2,
  GitBranch,
  Layers,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { db, logFirestoreError, OperationType } from '../../lib/firebase';
import { useApp } from '../../context/AppContext';
import {
  ARTIST_DOCUMENT_TYPE_OPTIONS,
  BRAND_DOCUMENT_TYPE_OPTIONS,
  requiresLegalDisclaimer,
} from '../../lib/financeDocuments';
import {
  DEFAULT_DOCUMENT_TEMPLATES,
  buildIssuedDocumentFromTemplate,
  bumpTemplateVersion,
  filterTemplatesForDepartment,
  mergeTemplatesWithDefaults,
} from '../../lib/documentTemplateService';
import {
  STANDARD_LEGAL_DISCLAIMER,
  buildDocumentSpreadSvgDataUrl,
  validateCuratedSuiteIntake,
} from '../../data/curatedDocumentCatalog';
import { templateRecordToCuratedSuite } from '../../lib/documentTemplateService';
import { generateCorporateDocumentPdf } from '../../utils/pdfGenerator';
import type {
  DocumentTemplateDepartment,
  DocumentTemplateFieldConfig,
  DocumentTemplateRecord,
  DocumentTemplateStatus,
  DocumentTemplateVisibility,
  DocumentType,
  Workspace,
} from '../../types';

export interface DocumentTemplateManagerProps {
  department: DocumentTemplateDepartment;
  workspaces: Workspace[];
  activeWorkspace?: Workspace;
  onIssuedDocument?: (docId: string, workspaceId: string) => void;
}

export const DocumentTemplateManager: React.FC<DocumentTemplateManagerProps> = ({
  department,
  workspaces,
  activeWorkspace,
  onIssuedDocument,
}) => {
  const { firebaseUser, canAccessAdminCenter } = useApp();
  const [firestoreTemplates, setFirestoreTemplates] = useState<DocumentTemplateRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | DocumentTemplateStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Editor modal state
  const [editingTemplate, setEditingTemplate] = useState<DocumentTemplateRecord | null>(null);
  const [isNewTemplate, setIsNewTemplate] = useState(false);

  // Issue to Client Workspace modal state
  const [issueTemplateTarget, setIssueTemplateTarget] = useState<DocumentTemplateRecord | null>(null);
  const [issueWorkspaceId, setIssueWorkspaceId] = useState(activeWorkspace?.id || workspaces[0]?.id || '');
  const [issueRecipientName, setIssueRecipientName] = useState('');
  const [issueRecipientEmail, setIssueRecipientEmail] = useState('');
  const [issueAnswers, setIssueAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!firebaseUser || !canAccessAdminCenter) return;
    const unsub = onSnapshot(
      collection(db, 'documentTemplates'),
      snap => {
        const rows = snap.docs.map(d => ({ ...(d.data() as DocumentTemplateRecord), id: d.id }));
        setFirestoreTemplates(rows);
      },
      err => {
        logFirestoreError(err, OperationType.LIST, 'documentTemplates');
        setError(err?.message || 'Unable to load custom templates from Firestore.');
      },
    );
    return () => unsub();
  }, [firebaseUser, canAccessAdminCenter]);

  useEffect(() => {
    if (activeWorkspace?.id) {
      setIssueWorkspaceId(activeWorkspace.id);
    } else if (!issueWorkspaceId && workspaces[0]?.id) {
      setIssueWorkspaceId(workspaces[0].id);
    }
  }, [activeWorkspace?.id, workspaces, issueWorkspaceId]);

  const mergedTemplates = useMemo(
    () => mergeTemplatesWithDefaults(firestoreTemplates, DEFAULT_DOCUMENT_TEMPLATES),
    [firestoreTemplates],
  );

  const deptTemplates = useMemo(
    () => filterTemplatesForDepartment(mergedTemplates, department),
    [mergedTemplates, department],
  );

  const visibleTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deptTemplates.filter(t => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.docType.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q)
      );
    });
  }, [deptTemplates, statusFilter, searchQuery]);

  const docTypeChoices = useMemo(() => {
    if (department === 'Artist') return ARTIST_DOCUMENT_TYPE_OPTIONS;
    if (department === 'Brand') return BRAND_DOCUMENT_TYPE_OPTIONS;
    return [...BRAND_DOCUMENT_TYPE_OPTIONS, ...ARTIST_DOCUMENT_TYPE_OPTIONS];
  }, [department]);

  const openCreateModal = () => {
    const now = new Date().toISOString();
    const id = `tpl-${department.toLowerCase()}-${Date.now().toString(36)}`;
    const defaultDocType = docTypeChoices[0]?.type || 'official_letter';
    setIsNewTemplate(true);
    setError('');
    setEditingTemplate({
      id,
      docType: defaultDocType,
      department,
      category: department === 'Artist' ? 'Identity & Press' : department === 'Brand' ? 'Brand Identity' : 'Shared Operations',
      title: '',
      subtitle: '',
      purpose: '',
      pageCountLabel: '2–4 Pages · Editorial A4 PDF',
      formats: ['PDF'],
      includedSections: ['Executive Header & Overview', 'Structured Brief Details', 'Signatory & Workspace Seal'],
      spreadArchetype: department === 'Artist' ? 'epk' : 'profile',
      intakeFields: [
        { key: 'primaryBrief', label: 'Primary Brief Details', placeholder: 'Enter details…', type: 'textarea', required: true },
      ],
      bodySkeleton: '',
      legalDisclaimer: requiresLegalDisclaimer(defaultDocType) ? STANDARD_LEGAL_DISCLAIMER : '',
      requiresLegalReview: requiresLegalDisclaimer(defaultDocType),
      outputConfig: {
        orientation: 'portrait',
        pageSize: 'a4',
        showCoverPage: true,
        showPageNumbers: true,
      },
      status: 'Draft',
      version: 'v1.0',
      visibility: 'AllClients',
      allowedWorkspaceIds: [],
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    });
  };

  const openEditModal = (tpl: DocumentTemplateRecord) => {
    setIsNewTemplate(false);
    setError('');
    setEditingTemplate({
      ...tpl,
      includedSections: [...(tpl.includedSections || [])],
      intakeFields: (tpl.intakeFields || []).map(f => ({ ...f })),
      formats: [...(tpl.formats || ['PDF'])],
      allowedWorkspaceIds: [...(tpl.allowedWorkspaceIds || [])],
      outputConfig: {
        orientation: tpl.outputConfig?.orientation || 'portrait',
        pageSize: tpl.outputConfig?.pageSize || 'a4',
        showCoverPage: tpl.outputConfig?.showCoverPage ?? true,
        showPageNumbers: tpl.outputConfig?.showPageNumbers ?? true,
      },
    });
  };

  const handleSaveTemplate = async (e: React.FormEvent, nextStatus?: DocumentTemplateStatus, bumpVer?: boolean) => {
    e.preventDefault();
    if (!editingTemplate || !firebaseUser) return;
    if (!editingTemplate.title.trim()) {
      setError('Template title is required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const now = new Date().toISOString();
      const finalStatus = nextStatus || editingTemplate.status;
      const finalVersion = bumpVer ? bumpTemplateVersion(editingTemplate.version) : editingTemplate.version || 'v1.0';
      const payload: DocumentTemplateRecord = {
        ...editingTemplate,
        title: editingTemplate.title.trim().slice(0, 160),
        category: editingTemplate.category.trim() || department,
        status: finalStatus,
        version: finalVersion,
        updatedAt: now,
        updatedByUid: firebaseUser.uid,
        createdAt: editingTemplate.createdAt || now,
        createdByUid: editingTemplate.createdByUid || firebaseUser.uid,
      };
      await setDoc(doc(db, 'documentTemplates', payload.id), payload);
      setNotice(
        `Saved template "${payload.title}" (${payload.version} · ${payload.status}) without altering historical generated documents.`,
      );
      setEditingTemplate(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save document template.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (tpl: DocumentTemplateRecord, nextStatus: DocumentTemplateStatus) => {
    if (!firebaseUser) return;
    setSaving(true);
    setError('');
    try {
      const now = new Date().toISOString();
      await setDoc(doc(db, 'documentTemplates', tpl.id), {
        ...tpl,
        status: nextStatus,
        updatedAt: now,
        updatedByUid: firebaseUser.uid,
      });
      setNotice(`Template "${tpl.title}" updated to ${nextStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update template status.');
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewTemplatePdf = (tpl: DocumentTemplateRecord) => {
    const sampleWorkspace: Workspace = activeWorkspace || workspaces[0] || {
      id: 'preview-ws',
      name: `${department} Preview Studio`,
      type: department === 'Artist' ? 'Artist' : 'Brand',
      ownerId: 'admin',
      createdAt: new Date().toISOString(),
      brand: {
        name: `${department} Preview Studio`,
        tagline: 'CREATIVE OPERATIONS · EDITORIAL SYSTEM',
        primaryColor: '#FF1E1E',
        secondaryColor: '#101014',
        accentColor: '#FFFFFF',
      },
    };
    const previewPayload = buildIssuedDocumentFromTemplate({
      template: tpl,
      workspace: sampleWorkspace,
      issuedByUid: firebaseUser?.uid || 'admin',
      issuedByName: 'KeedoHub Template Preview',
    });
    generateCorporateDocumentPdf(
      {
        ...previewPayload,
        id: `preview-${tpl.id}`,
        status: 'Draft',
      },
      sampleWorkspace,
    );
    setNotice(`Generated sample A4 PDF preview for "${tpl.title}" (${tpl.version}).`);
  };

  const openIssueModal = (tpl: DocumentTemplateRecord) => {
    const targetWs =
      workspaces.find(w => w.id === (activeWorkspace?.id || issueWorkspaceId)) || workspaces[0];
    setIssueTemplateTarget(tpl);
    setIssueWorkspaceId(targetWs?.id || '');
    setIssueRecipientName(targetWs?.name || '');
    setIssueRecipientEmail(targetWs?.contactEmail || '');
    const initial: Record<string, string> = {};
    (tpl.intakeFields || []).forEach(f => {
      initial[f.key] = f.type === 'select' && f.options?.[0] ? f.options[0] : '';
    });
    setIssueAnswers(initial);
    setError('');
  };

  const handleIssueToWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueTemplateTarget || !firebaseUser) return;
    const targetWs = workspaces.find(w => w.id === issueWorkspaceId);
    if (!targetWs) {
      setError('Select a target client workspace to issue this document.');
      return;
    }
    const validation = validateCuratedSuiteIntake(
      { intakeFields: issueTemplateTarget.intakeFields || [] },
      issueAnswers,
    );
    if (!validation.valid) {
      setError(validation.error || `Please complete "${validation.missingFieldLabel || 'required field'}" before issuing this document.`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = buildIssuedDocumentFromTemplate({
        template: issueTemplateTarget,
        workspace: targetWs,
        recipientName: issueRecipientName,
        recipientEmail: issueRecipientEmail,
        customAnswers: issueAnswers,
        issuedByUid: firebaseUser.uid,
        issuedByName: 'Platform Admin',
      });
      const created = await addDoc(collection(db, 'workspaces', targetWs.id, 'documents'), payload);
      // Track template usage count in Firestore if already persisted (best-effort)
      try {
        await updateDoc(doc(db, 'documentTemplates', issueTemplateTarget.id), {
          usageCount: (issueTemplateTarget.usageCount || 0) + 1,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        // Default templates not yet overridden in Firestore skip counter update silently
      }
      setNotice(
        `Issued "${issueTemplateTarget.title}" (${issueTemplateTarget.version}) directly into ${targetWs.name} Workspace Vault.`,
      );
      setIssueTemplateTarget(null);
      if (onIssuedDocument) {
        onIssuedDocument(created.id, targetWs.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to issue document.');
    } finally {
      setSaving(false);
    }
  };

  const updateFieldItem = (idx: number, patch: Partial<DocumentTemplateFieldConfig>) => {
    if (!editingTemplate) return;
    const next = [...(editingTemplate.intakeFields || [])];
    next[idx] = { ...next[idx], ...patch };
    setEditingTemplate({ ...editingTemplate, intakeFields: next });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#1E1E1E] bg-[#0B0B0E] p-4 rounded-lg">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
            {department} Department Governance
          </p>
          <h3 className="mt-1 text-base font-bold text-white">
            Document Template Library &amp; Versioning ({deptTemplates.length})
          </h3>
          <p className="mt-0.5 text-xs text-neutral-400">
            Create, configure fields, preview PDFs, bump versions without breaking prior issued records, and issue documents to workspaces.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded bg-[#FF1E1E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-600 whitespace-nowrap shrink-0"
        >
          <Plus size={14} />
          <span>Create {department} Template</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded border border-red-500/30 bg-red-950/30 p-3 text-xs text-red-300 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}><X size={13} /></button>
        </div>
      )}
      {notice && (
        <div role="status" className="rounded border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-300 flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}><X size={13} /></button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Published', 'Draft', 'Retired'] as const).map(st => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
                statusFilter === st
                  ? 'border-[#FF1E1E] bg-[#180A0A] text-white'
                  : 'border-[#242424] bg-[#101010] text-neutral-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search templates by title, category, or docType…"
          className="w-full sm:w-72 rounded border border-[#282828] bg-[#121214] px-3 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
        />
      </div>

      {/* Template Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleTemplates.map(tpl => (
          <article
            key={tpl.id}
            className="rounded-lg border border-[#22222A] bg-[#0D0D10] p-4 flex flex-col justify-between gap-4 hover:border-[#343440] transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span className="text-[#FF1E1E] uppercase tracking-wider truncate">
                  {tpl.category} · {tpl.version}
                </span>
                <span
                  className={
                    tpl.status === 'Published'
                      ? 'text-emerald-400'
                      : tpl.status === 'Retired'
                      ? 'text-neutral-500'
                      : 'text-amber-400'
                  }
                >
                  {tpl.status}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-white leading-snug">{tpl.title}</h4>
                <p className="mt-1 text-xs text-neutral-400 line-clamp-2">{tpl.subtitle}</p>
              </div>

              <div className="text-[11px] font-mono text-neutral-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Type: {tpl.docType}</span>
                <span>·</span>
                <span>Visibility: {tpl.visibility}</span>
                {tpl.requiresLegalReview && (
                  <>
                    <span>·</span>
                    <span className="text-amber-400">Legal Notice</span>
                  </>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#1D1D24] flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => openEditModal(tpl)}
                className="inline-flex items-center gap-1 rounded border border-[#2B2B32] bg-[#141418] px-2.5 py-1.5 text-[11px] font-medium text-neutral-200 hover:border-[#FF1E1E] hover:text-white"
              >
                <Edit3 size={12} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => handlePreviewTemplatePdf(tpl)}
                className="inline-flex items-center gap-1 rounded border border-[#2B2B32] bg-[#141418] px-2.5 py-1.5 text-[11px] font-medium text-neutral-200 hover:border-[#FF1E1E] hover:text-white"
              >
                <Eye size={12} />
                <span>Preview PDF</span>
              </button>
              {tpl.status !== 'Retired' && (
                <button
                  type="button"
                  onClick={() => openIssueModal(tpl)}
                  className="inline-flex items-center gap-1 rounded bg-[#FF1E1E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-600"
                >
                  <Send size={12} />
                  <span>Issue to Client</span>
                </button>
              )}
              {tpl.status === 'Published' ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleQuickStatusChange(tpl, 'Retired')}
                  className="inline-flex items-center gap-1 rounded border border-[#2B2B32] px-2 py-1.5 text-[11px] text-neutral-400 hover:text-amber-300"
                  title="Retire template safely (preserves issued documents)"
                >
                  <Archive size={12} />
                  <span>Retire</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleQuickStatusChange(tpl, 'Published')}
                  className="inline-flex items-center gap-1 rounded border border-emerald-700/40 bg-emerald-950/20 px-2 py-1.5 text-[11px] text-emerald-300 hover:bg-emerald-950/40"
                >
                  <CheckCircle2 size={12} />
                  <span>Publish</span>
                </button>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Template Create / Edit Modal */}
      {editingTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#2A2A34] bg-[#0B0B0E] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#1D1D24] pb-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
                  {isNewTemplate ? 'Create New Template' : `Edit Template · ${editingTemplate.version}`}
                </p>
                <h3 className="mt-1 text-lg font-bold text-white">
                  {editingTemplate.title || `New ${department} Document Template`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="rounded border border-[#2E2E36] p-1.5 text-neutral-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={e => void handleSaveTemplate(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Template Title *
                  </span>
                  <input
                    required
                    value={editingTemplate.title}
                    onChange={e => setEditingTemplate({ ...editingTemplate, title: e.target.value })}
                    placeholder="e.g. Official Sync Licensing Agreement Brief"
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Category
                  </span>
                  <input
                    required
                    value={editingTemplate.category}
                    onChange={e => setEditingTemplate({ ...editingTemplate, category: e.target.value })}
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Document Type
                  </span>
                  <select
                    value={editingTemplate.docType}
                    onChange={e => {
                      const nextType = e.target.value as DocumentType;
                      const needsLegal = requiresLegalDisclaimer(nextType);
                      setEditingTemplate({
                        ...editingTemplate,
                        docType: nextType,
                        requiresLegalReview: needsLegal || editingTemplate.requiresLegalReview,
                        legalDisclaimer:
                          editingTemplate.legalDisclaimer || (needsLegal ? STANDARD_LEGAL_DISCLAIMER : ''),
                      });
                    }}
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  >
                    {docTypeChoices.map(opt => (
                      <option key={opt.type} value={opt.type}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Department Ownership
                  </span>
                  <select
                    value={editingTemplate.department}
                    onChange={e =>
                      setEditingTemplate({
                        ...editingTemplate,
                        department: e.target.value as DocumentTemplateDepartment,
                      })
                    }
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  >
                    <option value="Artist">Artist</option>
                    <option value="Brand">Brand</option>
                    <option value="Shared">Shared</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Client Visibility
                  </span>
                  <select
                    value={editingTemplate.visibility}
                    onChange={e =>
                      setEditingTemplate({
                        ...editingTemplate,
                        visibility: e.target.value as DocumentTemplateVisibility,
                      })
                    }
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  >
                    <option value="AllClients">All Matching Clients</option>
                    <option value="WorkspaceOnly">Selected Workspaces Only</option>
                    <option value="AdminOnly">Admin-Only Internal</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                  Subtitle / Short Editorial Descriptor
                </span>
                <input
                  value={editingTemplate.subtitle}
                  onChange={e => setEditingTemplate({ ...editingTemplate, subtitle: e.target.value })}
                  className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                  Purpose &amp; Operational Usage
                </span>
                <textarea
                  rows={2}
                  value={editingTemplate.purpose}
                  onChange={e => setEditingTemplate({ ...editingTemplate, purpose: e.target.value })}
                  className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                  Included Architecture Sections (one per line)
                </span>
                <textarea
                  rows={3}
                  value={(editingTemplate.includedSections || []).join('\n')}
                  onChange={e =>
                    setEditingTemplate({
                      ...editingTemplate,
                      includedSections: e.target.value
                        .split(/\r?\n/)
                        .map(s => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                />
              </label>

              {/* Intake Field Configurator */}
              <div className="rounded-lg border border-[#22222A] bg-[#101014] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Structured Intake Fields</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTemplate({
                        ...editingTemplate,
                        intakeFields: [
                          ...(editingTemplate.intakeFields || []),
                          {
                            key: `field_${Date.now().toString(36)}`,
                            label: 'New Brief Field',
                            type: 'text',
                            required: false,
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs text-[#FF1E1E] hover:text-white"
                  >
                    <Plus size={12} />
                    <span>Add Field</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {(editingTemplate.intakeFields || []).map((field, idx) => (
                    <div key={field.key} className="grid gap-2 sm:grid-cols-[1.2fr_0.7fr_auto_auto] items-center">
                      <input
                        value={field.label}
                        onChange={e => updateFieldItem(idx, { label: e.target.value })}
                        placeholder="Field label"
                        className="rounded border border-[#282830] bg-[#16161B] px-2.5 py-1.5 text-xs text-white"
                      />
                      <select
                        value={field.type}
                        onChange={e => updateFieldItem(idx, { type: e.target.value as 'text' | 'textarea' | 'select' })}
                        className="rounded border border-[#282830] bg-[#16161B] px-2 py-1.5 text-xs text-white"
                      >
                        <option value="text">Single Line</option>
                        <option value="textarea">Multi-Line</option>
                        <option value="select">Select</option>
                      </select>
                      <label className="flex items-center gap-1.5 text-xs text-neutral-300">
                        <input
                          type="checkbox"
                          checked={Boolean(field.required)}
                          onChange={e => updateFieldItem(idx, { required: e.target.checked })}
                        />
                        <span>Req</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (editingTemplate.intakeFields || []).filter((_, i) => i !== idx);
                          setEditingTemplate({ ...editingTemplate, intakeFields: next });
                        }}
                        className="p-1.5 text-neutral-400 hover:text-red-400"
                        aria-label="Remove field"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legal Notice & Output Configuration */}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Legal / Operational Review Disclaimer (Optional)
                  </span>
                  <textarea
                    rows={3}
                    value={editingTemplate.legalDisclaimer || ''}
                    onChange={e =>
                      setEditingTemplate({
                        ...editingTemplate,
                        legalDisclaimer: e.target.value,
                        requiresLegalReview: Boolean(e.target.value.trim()),
                      })
                    }
                    placeholder="Add mandatory legal counsel disclaimer if this template is an agreement, NDA, or split sheet…"
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  />
                </label>

                <div className="rounded-lg border border-[#22222A] bg-[#101014] p-3.5 space-y-2.5 text-xs">
                  <span className="block text-[10px] font-mono uppercase text-neutral-400">
                    Output Configuration
                  </span>
                  <label className="flex items-center gap-2 text-neutral-200">
                    <input
                      type="checkbox"
                      checked={editingTemplate.outputConfig?.showCoverPage ?? true}
                      onChange={e =>
                        setEditingTemplate({
                          ...editingTemplate,
                          outputConfig: { ...editingTemplate.outputConfig, showCoverPage: e.target.checked },
                        })
                      }
                    />
                    <span>Editorial Cover Page (for long dossiers)</span>
                  </label>
                  <label className="flex items-center gap-2 text-neutral-200">
                    <input
                      type="checkbox"
                      checked={editingTemplate.outputConfig?.showPageNumbers ?? true}
                      onChange={e =>
                        setEditingTemplate({
                          ...editingTemplate,
                          outputConfig: { ...editingTemplate.outputConfig, showPageNumbers: e.target.checked },
                        })
                      }
                    />
                    <span>Footer Page Numbering (Page X of Y)</span>
                  </label>
                  <p className="text-[11px] font-mono text-neutral-500 pt-1">
                    Active Version: {editingTemplate.version}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#1D1D24]">
                <button
                  type="button"
                  onClick={() => handlePreviewTemplatePdf(editingTemplate)}
                  className="inline-flex items-center gap-1.5 rounded border border-[#303038] bg-[#141418] px-3 py-2 text-xs font-medium text-neutral-200 hover:text-white"
                >
                  <Eye size={13} />
                  <span>Preview PDF</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={e => void handleSaveTemplate(e, 'Draft', false)}
                    className="rounded border border-[#303038] px-3 py-2 text-xs text-neutral-200 hover:text-white"
                  >
                    Save Draft
                  </button>
                  {!isNewTemplate && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={e => void handleSaveTemplate(e, 'Published', true)}
                      className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-950/20 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-950/40"
                    >
                      <GitBranch size={13} />
                      <span>Publish New Version ({bumpTemplateVersion(editingTemplate.version)})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={e => void handleSaveTemplate(e, 'Published', false)}
                    className="inline-flex items-center gap-1.5 rounded bg-[#FF1E1E] px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    <Sparkles size={13} />
                    <span>{saving ? 'Saving…' : 'Save & Publish'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Document to Client Workspace Modal */}
      {issueTemplateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#2A2A34] bg-[#0B0B0E] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#1D1D24] pb-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                  Admin Issuance · {issueTemplateTarget.version}
                </p>
                <h3 className="mt-1 text-lg font-bold text-white">
                  Generate &amp; Issue: {issueTemplateTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIssueTemplateTarget(null)}
                className="rounded border border-[#2E2E36] p-1.5 text-neutral-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#23232A] bg-[#070709]">
              <img
                src={buildDocumentSpreadSvgDataUrl(
                  templateRecordToCuratedSuite(issueTemplateTarget),
                  workspaces.find(w => w.id === issueWorkspaceId)?.name || 'Client Workspace',
                )}
                alt={issueTemplateTarget.title}
                className="w-full h-auto max-h-60 object-contain"
              />
            </div>

            <form onSubmit={e => void handleIssueToWorkspace(e)} className="space-y-4">
              {error && (
                <div role="alert" className="rounded border border-red-500/35 bg-red-950/35 p-2.5 text-xs text-red-200">
                  {error}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Target Workspace *
                  </span>
                  <select
                    required
                    value={issueWorkspaceId}
                    onChange={e => {
                      const nextId = e.target.value;
                      setIssueWorkspaceId(nextId);
                      const ws = workspaces.find(w => w.id === nextId);
                      if (ws) {
                        setIssueRecipientName(ws.name);
                        setIssueRecipientEmail(ws.contactEmail || '');
                      }
                    }}
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  >
                    {workspaces.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.type})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Recipient Name
                  </span>
                  <input
                    value={issueRecipientName}
                    onChange={e => setIssueRecipientName(e.target.value)}
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    Recipient Email
                  </span>
                  <input
                    type="email"
                    value={issueRecipientEmail}
                    onChange={e => setIssueRecipientEmail(e.target.value)}
                    className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                  />
                </label>
              </div>

              {(issueTemplateTarget.intakeFields || []).map(field => (
                <label key={field.key} className="block">
                  <span className="mb-1 block text-[10px] font-mono uppercase text-neutral-400">
                    {field.label} {field.required ? '*' : ''}
                  </span>
                  {field.type === 'select' ? (
                    <select
                      value={issueAnswers[field.key] || ''}
                      onChange={e => setIssueAnswers({ ...issueAnswers, [field.key]: e.target.value })}
                      className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                    >
                      {(field.options || []).map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={issueAnswers[field.key] || ''}
                      onChange={e => setIssueAnswers({ ...issueAnswers, [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                    />
                  ) : (
                    <input
                      value={issueAnswers[field.key] || ''}
                      onChange={e => setIssueAnswers({ ...issueAnswers, [field.key]: e.target.value })}
                      placeholder={field.placeholder}
                      className="w-full rounded border border-[#282830] bg-[#131317] px-3 py-2 text-xs text-white"
                    />
                  )}
                </label>
              ))}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1D1D24]">
                <button
                  type="button"
                  onClick={() => setIssueTemplateTarget(null)}
                  className="rounded border border-[#303038] px-4 py-2 text-xs text-neutral-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <FilePlus2 size={13} />
                  <span>{saving ? 'Issuing…' : 'Issue Approved Document to Workspace'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentTemplateManager;
