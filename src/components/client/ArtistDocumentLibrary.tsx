import React, { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowDownToLine,
  CheckCircle2,
  Eye,
  FileCheck2,
  FilePlus2,
  Lock,
  Music2,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import {
  ARTIST_DOCUMENT_TYPE_OPTIONS,
  isCommercialDocumentType,
  isLegacyCommercialWorkspaceDoc,
  requiresLegalDisclaimer,
} from '../../lib/financeDocuments';
import type { ProductionRequestPrefill } from '../../lib/clientOS';
import { buildDocumentRequestPrefill } from '../../lib/clientOS';
import {
  CURATED_ARTIST_DOCUMENTS,
  STANDARD_LEGAL_DISCLAIMER,
  assembleCuratedDocumentBody,
  buildDocumentSpreadSvgDataUrl,
  validateCuratedSuiteIntake,
  type CuratedDocumentSuite,
} from '../../data/curatedDocumentCatalog';
import {
  DEFAULT_DOCUMENT_TEMPLATES,
  filterTemplatesForClient,
  mergeTemplatesWithDefaults,
} from '../../lib/documentTemplateService';
import type {
  BrandAsset,
  ClientProfile,
  CorporateDocument,
  DocumentTemplateRecord,
  DocumentType,
  Workspace,
} from '../../types';
import { generateCorporateDocumentPdf } from '../../utils/pdfGenerator';

export interface ArtistReleaseInput {
  id: string;
  title: string;
  type: string;
  releaseDate?: string;
  trackList?: string;
  featuredArtists?: string;
  producer?: string;
  songwriters?: string;
  rightsInfo?: string;
  isrc?: string;
  upc?: string;
  status?: string;
  distributionStatus?: string;
}

export interface ArtistDocumentLibraryProps {
  workspace: Workspace;
  clientProfile: ClientProfile | null;
  accountName: string;
  releases: ArtistReleaseInput[];
  projects?: Array<{ id: string; title: string }>;
  documents: CorporateDocument[];
  onOpenReleases?: () => void;
  onOpenBilling?: () => void;
  onOpenCreativeHub?: () => void;
  onRequestProduction?: (prefill: Partial<ProductionRequestPrefill>) => void;
}

const panelClass = 'rounded-lg border border-[#222222] bg-[#0C0C0C] p-4 sm:p-6';
const fieldClass =
  'w-full rounded border border-[#2E2E2E] bg-[#141414] px-3 py-2 text-sm text-white outline-none focus:border-[#FF1E1E] transition-colors';
const labelClass =
  'mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-neutral-500';

const CLIENT_DOC_STATUSES: Array<'Draft' | 'Under Review' | 'Archived'> = [
  'Draft',
  'Under Review',
  'Archived',
];

function isAdminApprovedDocument(docItem: CorporateDocument): boolean {
  return (
    docItem.issuedByAdmin === true ||
    docItem.status === 'Approved' ||
    docItem.status === 'Issued'
  );
}

export const ArtistDocumentLibrary: React.FC<ArtistDocumentLibraryProps> = ({
  workspace,
  clientProfile,
  accountName,
  releases,
  projects = [],
  documents,
  onOpenReleases,
  onOpenBilling,
  onOpenCreativeHub,
  onRequestProduction,
}) => {
  const [subTab, setSubTab] = useState<'catalog' | 'vault'>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewDoc, setPreviewDoc] = useState<CorporateDocument | null>(null);

  // Curated suite detail & request intake modal
  const [selectedSuite, setSelectedSuite] = useState<CuratedDocumentSuite | null>(null);
  const [intakeAnswers, setIntakeAnswers] = useState<Record<string, string>>({});
  const [linkedReleaseId, setLinkedReleaseId] = useState<string>('');
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [showFormattedDraftPreview, setShowFormattedDraftPreview] = useState(false);

  // Live published Firestore templates + workspace visual assets
  const [remoteTemplates, setRemoteTemplates] = useState<DocumentTemplateRecord[]>([]);
  const [workspaceAssets, setWorkspaceAssets] = useState<BrandAsset[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'documentTemplates'), where('status', '==', 'Published'));
    const unsub = onSnapshot(
      q,
      snap => {
        setRemoteTemplates(
          snap.docs.map(d => ({ ...(d.data() as DocumentTemplateRecord), id: d.id })),
        );
      },
      () => {
        // Fallback smoothly to canonical built-in suites if offline/restricted
        setRemoteTemplates([]);
      },
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!workspace?.id) return;
    const q = query(
      collection(db, 'workspaces', workspace.id, 'brandAssets'),
      where('isInternal', '==', false),
    );
    const unsub = onSnapshot(
      q,
      snap => {
        setWorkspaceAssets(snap.docs.map(d => ({ ...(d.data() as BrandAsset), id: d.id })));
      },
      () => setWorkspaceAssets([]),
    );
    return () => unsub();
  }, [workspace?.id]);

  // Working client brief notes form (Draft / Under Review / Archived only)
  const [editingId, setEditingId] = useState('');
  const [docForm, setDocForm] = useState({
    type: 'epk' as DocumentType,
    title: '',
    referenceNo: '',
    date: new Date().toISOString().slice(0, 10),
    recipientName: '',
    recipientOrg: '',
    recipientEmail: '',
    projectId: '',
    releaseId: '',
    subject: '',
    bodyContent: '',
    notes: '',
    status: 'Draft' as 'Draft' | 'Under Review' | 'Archived',
  });

  const artistSafeDocs = useMemo(
    () => documents.filter(d => !isLegacyCommercialWorkspaceDoc(d)),
    [documents],
  );
  const legacyCommercialDocs = useMemo(
    () => documents.filter(d => isLegacyCommercialWorkspaceDoc(d)),
    [documents],
  );

  const approvedDocs = useMemo(
    () => artistSafeDocs.filter(isAdminApprovedDocument),
    [artistSafeDocs],
  );
  const clientDraftDocs = useMemo(
    () => artistSafeDocs.filter(d => !isAdminApprovedDocument(d)),
    [artistSafeDocs],
  );

  const availableSuites = useMemo(() => {
    const merged = mergeTemplatesWithDefaults(remoteTemplates, DEFAULT_DOCUMENT_TEMPLATES);
    const filtered = filterTemplatesForClient({
      templates: merged,
      accountType: 'Artist',
      workspaceId: workspace.id,
    });
    return filtered.length > 0 ? filtered : CURATED_ARTIST_DOCUMENTS;
  }, [remoteTemplates, workspace.id]);

  const suiteCategories = useMemo(
    () => ['All', ...Array.from(new Set(availableSuites.map(s => s.category)))],
    [availableSuites],
  );

  const filteredSuites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableSuites.filter(suite => {
      if (categoryFilter !== 'All' && suite.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        suite.title.toLowerCase().includes(q) ||
        suite.subtitle.toLowerCase().includes(q) ||
        suite.category.toLowerCase().includes(q) ||
        suite.includedSections.some(sec => sec.toLowerCase().includes(q))
      );
    });
  }, [availableSuites, categoryFilter, searchQuery]);

  const filterVaultList = (list: CorporateDocument[]) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter(item => {
      if (typeFilter !== 'All' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.referenceNo || '').toLowerCase().includes(q) ||
        (item.recipientName || '').toLowerCase().includes(q) ||
        (item.bodyContent || '').toLowerCase().includes(q)
      );
    });
  };

  const filteredApprovedDocs = useMemo(() => filterVaultList(approvedDocs), [approvedDocs, searchQuery, typeFilter]);
  const filteredDraftDocs = useMemo(() => filterVaultList(clientDraftDocs), [clientDraftDocs, searchQuery, typeFilter]);

  const showNotice = (msg: string) => {
    setError('');
    setNotice(msg);
  };

  const openSuiteModal = (suite: CuratedDocumentSuite) => {
    setError('');
    const initialAnswers: Record<string, string> = {};
    suite.intakeFields.forEach(field => {
      initialAnswers[field.key] = field.type === 'select' && field.options?.[0] ? field.options[0] : '';
    });
    setIntakeAnswers(initialAnswers);
    setLinkedReleaseId(releases[0]?.id || '');
    setSelectedAssetIds([]);
    setShowFormattedDraftPreview(false);
    setSelectedSuite(suite);
  };

  const buildStructuredBodyForSelectedSuite = () => {
    if (!selectedSuite) return '';
    const linkedRelease = releases.find(r => r.id === linkedReleaseId) || null;
    const selectedAssetsList = workspaceAssets
      .filter(a => selectedAssetIds.includes(a.id))
      .map(a => `${a.name} (${a.category})`);
    const enrichedAnswers: Record<string, string> = { ...intakeAnswers };
    if (linkedRelease) {
      enrichedAnswers['linkedRelease'] = `${linkedRelease.title} (${linkedRelease.type}${linkedRelease.releaseDate ? ` · ${linkedRelease.releaseDate}` : ''})`;
    }
    if (selectedAssetsList.length > 0) {
      enrichedAnswers['attachedWorkspaceAssets'] = selectedAssetsList.join(', ');
    }
    return assembleCuratedDocumentBody({
      suite: selectedSuite,
      workspaceName: workspace.name,
      answers: enrichedAnswers,
    });
  };

  const handleSaveDraftFromSuite = async () => {
    if (!selectedSuite) return;
    const validation = validateCuratedSuiteIntake(selectedSuite, intakeAnswers);
    if (!validation.valid) {
      setError(validation.error || `Please complete "${validation.missingFieldLabel || 'required fields'}" before saving draft.`);
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const now = new Date().toISOString();
      const bodyContent = buildStructuredBodyForSelectedSuite();
      const linkedRelease = releases.find(r => r.id === linkedReleaseId) || null;
      const wsPrefix = (workspace.name || 'ART').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'ART';
      const refNo = `${wsPrefix}-DRF-${now.slice(0, 4)}-${Math.floor(100 + Math.random() * 900)}`;
      const needsLegal = Boolean(selectedSuite.requiresLegalReview || requiresLegalDisclaimer(selectedSuite.docType));
      const disclaimer = selectedSuite.legalDisclaimer || (needsLegal ? STANDARD_LEGAL_DISCLAIMER : undefined);

      const docData: Omit<CorporateDocument, 'id'> = {
        workspaceId: workspace.id,
        library: 'artist',
        department: 'Artist',
        type: (isCommercialDocumentType(selectedSuite.docType) ? 'official_letter' : selectedSuite.docType) as DocumentType,
        title: `${selectedSuite.title}${linkedRelease ? ` — ${linkedRelease.title}` : ''}`.slice(0, 155),
        referenceNo: refNo,
        date: now.slice(0, 10),
        recipientName: workspace.name,
        recipientOrg: workspace.name,
        recipientEmail: clientProfile?.email || workspace.contactEmail || '',
        ...(linkedRelease ? { releaseId: linkedRelease.id } : {}),
        authorName: accountName,
        authorRole: 'Artist Workspace Owner',
        status: 'Draft',
        subject: selectedSuite.subtitle,
        bodyContent,
        templateId: selectedSuite.id,
        templateVersion: selectedSuite.version || 'v1.0',
        ...(disclaimer ? { disclaimer } : {}),
        createdAt: now,
        updatedAt: now,
      };
      const created = await addDoc(collection(db, 'workspaces', workspace.id, 'documents'), docData);
      setSelectedSuite(null);
      setSubTab('vault');
      setPreviewDoc({ ...docData, id: created.id });
      showNotice(`Saved structured draft "${docData.title}" to your Workspace Vault. Submit to Studio or await Admin approval for official PDF issuance.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitCuratedRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSuite) return;

    const validation = validateCuratedSuiteIntake(selectedSuite, intakeAnswers);
    if (!validation.valid) {
      setError(validation.error || `Please complete "${validation.missingFieldLabel || 'required fields'}" before submitting your document request.`);
      return;
    }

    const linkedRelease = releases.find(r => r.id === linkedReleaseId) || null;
    const attachedAssets = workspaceAssets.filter(a => selectedAssetIds.includes(a.id)).map(a => a.name);
    const prefill = buildDocumentRequestPrefill({
      suite: selectedSuite,
      workspaceName: workspace.name,
      answers: {
        ...intakeAnswers,
        ...(attachedAssets.length > 0 ? { selectedWorkspaceAssets: attachedAssets.join(', ') } : {}),
      },
      linkedRelease: linkedRelease ? { id: linkedRelease.id, title: linkedRelease.title } : null,
    });

    const requestedTitle = selectedSuite.title;
    setSelectedSuite(null);
    if (onRequestProduction) {
      onRequestProduction(prefill);
      showNotice(`Prepared curated brief for "${requestedTitle}". Complete submission in the Request Production form.`);
    } else {
      showNotice(`Curated brief prepared for "${requestedTitle}".`);
    }
  };

  const resetDocForm = () => {
    setEditingId('');
    setDocForm({
      type: 'epk',
      title: '',
      referenceNo: '',
      date: new Date().toISOString().slice(0, 10),
      recipientName: '',
      recipientOrg: '',
      recipientEmail: '',
      projectId: '',
      releaseId: '',
      subject: '',
      bodyContent: '',
      notes: '',
      status: 'Draft',
    });
  };

  const handleSaveVaultBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (isCommercialDocumentType(docForm.type)) {
        throw new Error('Commercial invoices and proposals are governed in Billing & Agreements.');
      }
      const cleanTitle = docForm.title.trim().slice(0, 160);
      if (!cleanTitle) throw new Error('Brief title is required.');

      const safeStatus: 'Draft' | 'Under Review' | 'Archived' = CLIENT_DOC_STATUSES.includes(docForm.status)
        ? docForm.status
        : 'Draft';
      const now = new Date().toISOString();
      const docData = {
        workspaceId: workspace.id,
        library: 'artist' as const,
        type: docForm.type,
        title: cleanTitle,
        referenceNo:
          docForm.referenceNo.trim() ||
          `ART-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        date: docForm.date || now.slice(0, 10),
        recipientName: docForm.recipientName.trim() || workspace.name,
        recipientOrg: docForm.recipientOrg?.trim() || workspace.name,
        recipientEmail: docForm.recipientEmail?.trim() || clientProfile?.email || '',
        ...(docForm.projectId ? { projectId: docForm.projectId } : {}),
        ...(docForm.releaseId ? { releaseId: docForm.releaseId } : {}),
        authorName: accountName,
        authorRole: 'Artist Workspace Owner',
        status: safeStatus,
        subject: docForm.subject?.trim() || cleanTitle,
        bodyContent: docForm.bodyContent.slice(0, 20000),
        ...(docForm.notes?.trim() ? { notes: docForm.notes.trim().slice(0, 1000) } : {}),
        updatedAt: now,
      };

      if (editingId) {
        const target = artistSafeDocs.find(d => d.id === editingId);
        if (target && isAdminApprovedDocument(target)) {
          throw new Error('Admin-approved official documents are locked and cannot be edited.');
        }
        await updateDoc(doc(db, 'workspaces', workspace.id, 'documents', editingId), docData);
        showNotice(`Updated brief "${cleanTitle}".`);
        resetDocForm();
      } else {
        await addDoc(collection(db, 'workspaces', workspace.id, 'documents'), {
          ...docData,
          createdAt: now,
        });
        showNotice(`Saved brief "${cleanTitle}" (${safeStatus}).`);
        resetDocForm();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDoc = async (docItem: CorporateDocument) => {
    if (isLegacyCommercialWorkspaceDoc(docItem) || isAdminApprovedDocument(docItem)) {
      setError('Admin-approved official documents cannot be deleted.');
      return;
    }
    setError('');
    try {
      await deleteDoc(doc(db, 'workspaces', workspace.id, 'documents', docItem.id));
      showNotice(`Removed brief "${docItem.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="rounded border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded border border-emerald-500/30 bg-emerald-950/20 p-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {/* Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E1E] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'catalog' as const, label: `Curated Artist Suites (${availableSuites.length})` },
            { id: 'vault' as const, label: `Approved Vault & Briefs (${artistSafeDocs.length})` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`rounded px-3 py-1.5 text-xs font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                subTab === tab.id
                  ? 'bg-white text-black font-semibold'
                  : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenCreativeHub && (
            <button
              type="button"
              onClick={onOpenCreativeHub}
              className="inline-flex items-center gap-1.5 rounded border border-[#2A2A2A] bg-[#121212] px-3 py-1.5 text-xs text-neutral-300 hover:border-[#FF1E1E] hover:text-white whitespace-nowrap shrink-0"
            >
              <Sparkles size={13} className="text-[#FF1E1E]" />
              <span>Press &amp; Release Packs</span>
            </button>
          )}
          {onOpenReleases && (
            <button
              type="button"
              onClick={onOpenReleases}
              className="inline-flex items-center gap-1.5 rounded border border-[#2A2A2A] bg-[#121212] px-3 py-1.5 text-xs text-neutral-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <Music2 size={13} />
              <span>Releases ({releases.length})</span>
            </button>
          )}
          {onOpenBilling && (
            <button
              type="button"
              onClick={onOpenBilling}
              className="inline-flex items-center gap-1.5 rounded border border-[#2A2A2A] bg-[#121212] px-3 py-1.5 text-xs text-neutral-300 hover:border-[#FF1E1E] hover:text-white whitespace-nowrap shrink-0"
            >
              <FileCheck2 size={13} />
              <span>Commercial Billing</span>
            </button>
          )}
        </div>
      </div>

      {/* Studio Governance Banner */}
      <div className="rounded-lg border border-[#262626] bg-[#0B0B0E] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldCheck size={18} className="text-[#FF1E1E] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-white">
              Curated Studio Document Desk — Admin-Typeset &amp; Quality-Approved
            </p>
            <p className="mt-0.5 text-xs text-neutral-400">
              Select a curated artist document suite below, complete the brief intake, and our studio prepares, typesets, and issues your final approved PDF deliverables in your Vault.
            </p>
          </div>
        </div>
        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-300 whitespace-nowrap shrink-0">
          {approvedDocs.length} Admin-Approved
        </span>
      </div>

      {legacyCommercialDocs.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-950/15 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-semibold text-amber-200">
              {legacyCommercialDocs.length} legacy commercial record(s) remain read-only in this workspace.
            </p>
            <p className="mt-0.5 text-amber-100/75">
              All active commercial invoices, receipts, and proposals issued by KeedoHub are managed under Billing &amp; Agreements.
            </p>
          </div>
          {onOpenBilling && (
            <button
              type="button"
              onClick={onOpenBilling}
              className="rounded border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-500/25 whitespace-nowrap shrink-0"
            >
              Open Invoices &amp; Proposals
            </button>
          )}
        </div>
      )}

      {/* SUBTAB 1: CURATED ARTIST DOCUMENT SUITES */}
      {subTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {suiteCategories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded px-2.5 py-1 text-[11px] font-mono whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[#FF1E1E] text-white font-semibold'
                      : 'border border-[#262626] bg-[#121212] text-neutral-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <label className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search artist suites…"
                className="w-52 rounded border border-[#2C2C2C] bg-[#141414] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredSuites.map(suite => {
              const spreadUrl = buildDocumentSpreadSvgDataUrl(suite, workspace.name, {
                primary: workspace.brand?.secondaryColor || '#0D0D10',
                accent: workspace.brand?.primaryColor || '#FF1E1E',
              });
              return (
                <article
                  key={suite.id}
                  className="flex flex-col overflow-hidden rounded-lg border border-[#242424] bg-[#0E0E10] hover:border-[#3A3A3A] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => openSuiteModal(suite)}
                    className="group relative aspect-[1200/820] w-full overflow-hidden border-b border-[#1E1E1E] bg-[#070709] text-left"
                  >
                    <img
                      src={spreadUrl}
                      alt={`${suite.title} editorial spread preview`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-2.5 top-2.5 rounded border border-white/15 bg-black/75 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-neutral-200">
                      {suite.pageCountLabel}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col p-4 space-y-3">
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#FF1E1E]">
                        {suite.category} · {suite.turnaroundHint}
                      </p>
                      <h4 className="mt-1 text-base font-bold text-white leading-snug">{suite.title}</h4>
                      <p className="mt-1 text-xs text-neutral-400 leading-relaxed">{suite.subtitle}</p>
                    </div>

                    <ul className="space-y-1 border-t border-[#1A1A1A] pt-2.5 text-[11px] text-neutral-300">
                      {suite.includedSections.slice(0, 3).map(sec => (
                        <li key={sec} className="flex items-start gap-1.5">
                          <CheckCircle2 size={12} className="text-emerald-400 shrink-0 mt-0.5" />
                          <span>{sec}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-[#1A1A1A]">
                      <span className="text-[10px] font-mono text-neutral-500">
                        {suite.formats.join(' · ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => openSuiteModal(suite)}
                        className="inline-flex items-center gap-1.5 rounded bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 whitespace-nowrap shrink-0"
                      >
                        <Eye size={13} />
                        <span>Inspect &amp; Request</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* SUBTAB 2: ADMIN-APPROVED VAULT & WORKING BRIEFS */}
      {subTab === 'vault' && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(310px,.75fr)]">
          <div className="space-y-5">
            {/* Approved Deliverables Section */}
            <section className={panelClass}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1A1A] pb-4 mb-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-400">
                    Admin-Approved &amp; Issued Releases Vault
                  </p>
                  <h3 className="mt-1 text-lg font-bold text-white">
                    Official Artist Documents ({filteredApprovedDocs.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Final studio-typeset EPKs, split sheets, liner credits, and touring riders approved by KeedoHub Admin.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter artist documents by type"
                    value={typeFilter}
                    onChange={e => setTypeFilter(e.target.value)}
                    className="rounded border border-[#2C2C2C] bg-[#141414] px-2.5 py-1.5 text-xs text-neutral-200"
                  >
                    <option value="All">All types</option>
                    {ARTIST_DOCUMENT_TYPE_OPTIONS.map(opt => (
                      <option key={opt.type} value={opt.type}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <label className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-500" />
                    <input
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Search vault…"
                      className="w-40 rounded border border-[#2C2C2C] bg-[#141414] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                    />
                  </label>
                </div>
              </div>

              {filteredApprovedDocs.length === 0 ? (
                <div className="rounded border border-dashed border-[#2C2C2C] p-6 text-center space-y-2.5">
                  <p className="text-sm text-neutral-400">
                    No Admin-approved artist documents issued yet. Request a curated document suite to begin production.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubTab('catalog')}
                    className="rounded bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    Browse Curated Artist Suites
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredApprovedDocs.map(item => (
                    <article
                      key={item.id}
                      className="rounded-lg border border-emerald-500/25 bg-[#0F1411] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-mono uppercase text-emerald-300">
                              <Lock size={10} />
                              {item.status}
                            </span>
                            <h4 className="font-semibold text-white truncate">{item.title}</h4>
                          </div>
                          <p className="mt-1 text-[11px] font-mono text-neutral-400 tabular-nums">
                            {item.type.replaceAll('_', ' ')} · {item.referenceNo} · {item.date}
                          </p>
                        </div>
                      </div>

                      <p className="line-clamp-3 whitespace-pre-wrap text-xs text-neutral-300 leading-relaxed">
                        {item.bodyContent}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-500/15">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(item)}
                          className="rounded border border-[#333] px-2.5 py-1 text-xs text-neutral-200 hover:text-white"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={() => generateCorporateDocumentPdf(item, workspace)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <ArrowDownToLine size={12} />
                          <span>Download Approved PDF</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Working Client Briefs Section */}
            <section className={panelClass}>
              <div className="border-b border-[#1A1A1A] pb-3 mb-4">
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-400">
                  Client Brief Notes &amp; Submissions
                </p>
                <h3 className="mt-1 text-base font-bold text-white">
                  Submitted Briefs &amp; Working Notes ({filteredDraftDocs.length})
                </h3>
                <p className="mt-0.5 text-xs text-neutral-400">
                  Draft copy, split details, and liner notes prepared for Admin review. Only Admin can issue Approved PDFs.
                </p>
              </div>

              {filteredDraftDocs.length === 0 ? (
                <p className="text-xs text-neutral-500 py-4 text-center">
                  No draft brief notes stored yet. Use the form on the right or submit a Curated Artist Suite request.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredDraftDocs.map(item => {
                    const safeVal = CLIENT_DOC_STATUSES.includes(
                      item.status as (typeof CLIENT_DOC_STATUSES)[number],
                    )
                      ? item.status
                      : 'Draft';
                    return (
                      <article key={item.id} className="rounded-lg border border-[#252525] bg-[#111] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="font-semibold text-white truncate">{item.title}</h4>
                            <p className="mt-1 text-[11px] font-mono text-neutral-500 tabular-nums">
                              {item.type.replaceAll('_', ' ')} · {item.referenceNo} · {item.date} · {safeVal}
                            </p>
                          </div>
                          <select
                            aria-label={`Brief status for ${item.title}`}
                            value={safeVal}
                            onChange={e =>
                              void updateDoc(doc(db, 'workspaces', workspace.id, 'documents', item.id), {
                                status: e.target.value,
                                updatedAt: new Date().toISOString(),
                              })
                            }
                            className="rounded border border-[#2E2E2E] bg-[#141414] px-2 py-1 text-xs text-neutral-300"
                          >
                            {CLIENT_DOC_STATUSES.map(st => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <p className="line-clamp-3 whitespace-pre-wrap text-xs text-neutral-300 leading-relaxed">
                          {item.bodyContent}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1D1D1D]">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(item)}
                            className="rounded border border-[#333] px-2.5 py-1 text-xs text-neutral-200 hover:text-white"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setDocForm({
                                type: item.type,
                                title: item.title,
                                referenceNo: item.referenceNo || '',
                                date: item.date || new Date().toISOString().slice(0, 10),
                                recipientName: item.recipientName || '',
                                recipientOrg: item.recipientOrg || '',
                                recipientEmail: item.recipientEmail || '',
                                projectId: item.projectId || '',
                                releaseId: item.releaseId || '',
                                subject: item.subject || '',
                                bodyContent: item.bodyContent || '',
                                notes: item.notes || '',
                                status: safeVal as 'Draft' | 'Under Review' | 'Archived',
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded border border-[#333] px-2.5 py-1 text-xs text-white"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </button>
                          {onRequestProduction && (
                            <button
                              type="button"
                              onClick={() =>
                                onRequestProduction({
                                  title: `${workspace.name} — Produce Document: ${item.title}`.slice(0, 160),
                                  category: 'Artist Promotional Graphics',
                                  description: `Produce studio-approved PDF from workspace brief "${item.title}" (${item.referenceNo}).\n\n${item.bodyContent.slice(0, 1400)}`,
                                  requirements: 'Admin-typeset, QA check, and issue final Approved PDF to Artist Vault.',
                                  intendedUse: item.subject || item.title,
                                  requiredDeliverables: [`Approved PDF: ${item.title}`],
                                  packagingSpec: 'PDF',
                                  ...(item.releaseId ? { linkedReleaseId: item.releaseId } : {}),
                                })
                              }
                              className="inline-flex items-center gap-1 rounded border border-[#FF1E1E]/40 bg-[#FF1E1E]/10 px-2.5 py-1 text-xs text-red-200 hover:bg-[#FF1E1E] hover:text-white"
                            >
                              <Send size={12} />
                              <span>Request Production</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteDoc(item)}
                            className="ml-auto inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-red-300"
                          >
                            <Trash2 size={12} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Client Working Brief Form */}
          <form onSubmit={handleSaveVaultBrief} className={`${panelClass} h-fit space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white">
                {editingId ? 'Edit Document Brief' : 'Save Working Document Brief'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetDocForm}
                  aria-label="Cancel editing"
                  className="text-neutral-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <label className="block">
              <span className={labelClass}>Document Type</span>
              <select
                value={docForm.type}
                onChange={e => setDocForm(prev => ({ ...prev, type: e.target.value as DocumentType }))}
                className={fieldClass}
              >
                {ARTIST_DOCUMENT_TYPE_OPTIONS.map(opt => (
                  <option key={opt.type} value={opt.type}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={labelClass}>Brief Title</span>
              <input
                required
                maxLength={160}
                value={docForm.title}
                onChange={e => setDocForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Midnight Echoes — Split Sheet Notes"
                className={fieldClass}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={labelClass}>Reference No</span>
                <input
                  value={docForm.referenceNo}
                  onChange={e => setDocForm(prev => ({ ...prev, referenceNo: e.target.value }))}
                  placeholder="ART-2026-001"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Date</span>
                <input
                  type="date"
                  value={docForm.date}
                  onChange={e => setDocForm(prev => ({ ...prev, date: e.target.value }))}
                  className={fieldClass}
                />
              </label>
            </div>

            {(releases.length > 0 || projects.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {releases.length > 0 && (
                  <label className="block">
                    <span className={labelClass}>Linked Release</span>
                    <select
                      value={docForm.releaseId}
                      onChange={e => setDocForm(prev => ({ ...prev, releaseId: e.target.value }))}
                      className={fieldClass}
                    >
                      <option value="">None</option>
                      {releases.map(rel => (
                        <option key={rel.id} value={rel.id}>
                          {rel.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {projects.length > 0 && (
                  <label className="block">
                    <span className={labelClass}>Linked Project</span>
                    <select
                      value={docForm.projectId}
                      onChange={e => setDocForm(prev => ({ ...prev, projectId: e.target.value }))}
                      className={fieldClass}
                    >
                      <option value="">None</option>
                      {projects.map(proj => (
                        <option key={proj.id} value={proj.id}>
                          {proj.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}

            <label className="block">
              <span className={labelClass}>Brief Content / Credits / Notes</span>
              <textarea
                required
                rows={7}
                value={docForm.bodyContent}
                onChange={e => setDocForm(prev => ({ ...prev, bodyContent: e.target.value }))}
                placeholder="Write split allocations, credits, bio copy, or touring rider details for Admin typesetting…"
                className={fieldClass}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Brief Workflow Status</span>
              <select
                value={docForm.status}
                onChange={e =>
                  setDocForm(prev => ({
                    ...prev,
                    status: e.target.value as (typeof CLIENT_DOC_STATUSES)[number],
                  }))
                }
                className={fieldClass}
              >
                {CLIENT_DOC_STATUSES.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-[#FF1E1E] px-3 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
            >
              <FilePlus2 size={15} />
              <span>{saving ? 'Saving…' : editingId ? 'Update Brief' : 'Save Document Brief'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Curated Document Spread & Request Intake Modal */}
      {selectedSuite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#2C2C2C] bg-[#0B0B0D] p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#1E1E1E] pb-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
                  {selectedSuite.audience} Document Suite · {selectedSuite.category}
                </p>
                <h3 className="mt-1 text-xl font-bold text-white">{selectedSuite.title}</h3>
                <p className="mt-1 text-xs text-neutral-400">{selectedSuite.purpose}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSuite(null)}
                aria-label="Close suite details"
                className="rounded border border-[#2E2E2E] p-1.5 text-neutral-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="space-y-4">
                <div className="overflow-hidden rounded-lg border border-[#252525] bg-[#060608]">
                  <img
                    src={buildDocumentSpreadSvgDataUrl(selectedSuite, workspace.name, {
                      primary: workspace.brand?.secondaryColor || '#0D0D10',
                      accent: workspace.brand?.primaryColor || '#FF1E1E',
                    })}
                    alt={`${selectedSuite.title} spread preview`}
                    className="w-full h-auto"
                  />
                </div>

                <div className="rounded-lg border border-[#222] bg-[#111114] p-4 space-y-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-400">
                    Included Editorial Architecture ({selectedSuite.pageCountLabel})
                  </p>
                  <ul className="space-y-1.5 text-xs text-neutral-200">
                    {selectedSuite.includedSections.map(section => (
                      <li key={section} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{section}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="pt-2 border-t border-[#1D1D22] text-[11px] font-mono text-neutral-400">
                    Turnaround: {selectedSuite.turnaroundHint} · Deliverables: {selectedSuite.formats.join(', ')}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmitCuratedRequest} className="space-y-3 rounded-lg border border-[#222] bg-[#101013] p-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-400">
                    Production Intake Brief
                  </p>
                  <h4 className="mt-1 text-sm font-bold text-white">
                    Customize Details for Studio Production
                  </h4>
                  <p className="mt-0.5 text-xs text-neutral-400">
                    Provide your raw copy and release context below. KeedoHub Studio will typeset, design, and deliver your approved document.
                  </p>
                </div>

                {error && (
                  <div role="alert" className="rounded border border-red-500/35 bg-red-950/35 p-2.5 text-xs text-red-200">
                    {error}
                  </div>
                )}

                {releases.length > 0 && (
                  <label className="block">
                    <span className={labelClass}>Link to Release (Optional)</span>
                    <select
                      value={linkedReleaseId}
                      onChange={e => setLinkedReleaseId(e.target.value)}
                      className={fieldClass}
                    >
                      <option value="">Workspace-wide / General Artist</option>
                      {releases.map(rel => (
                        <option key={rel.id} value={rel.id}>
                          {rel.title} ({rel.type})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {selectedSuite.intakeFields.map(field => (
                  <label key={field.key} className="block">
                    <span className={labelClass}>
                      {field.label} {field.required ? '*' : ''}
                    </span>
                    {field.type === 'select' ? (
                      <select
                        required={field.required}
                        value={intakeAnswers[field.key] || ''}
                        onChange={e =>
                          setIntakeAnswers(prev => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className={fieldClass}
                      >
                        {(field.options || []).map(opt => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        required={field.required}
                        rows={3}
                        value={intakeAnswers[field.key] || ''}
                        onChange={e =>
                          setIntakeAnswers(prev => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className={fieldClass}
                      />
                    ) : (
                      <input
                        required={field.required}
                        value={intakeAnswers[field.key] || ''}
                        onChange={e =>
                          setIntakeAnswers(prev => ({ ...prev, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className={fieldClass}
                      />
                    )}
                  </label>
                ))}

                {workspaceAssets.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className={labelClass}>Attach Workspace Assets (Optional)</span>
                    <div className="max-h-28 overflow-y-auto rounded border border-[#242429] bg-[#141418] p-2 space-y-1">
                      {workspaceAssets.slice(0, 12).map(asset => {
                        const checked = selectedAssetIds.includes(asset.id);
                        return (
                          <label key={asset.id} className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedAssetIds(prev =>
                                  prev.includes(asset.id)
                                    ? prev.filter(id => id !== asset.id)
                                    : [...prev, asset.id],
                                )
                              }
                            />
                            <span className="truncate">{asset.name}</span>
                            <span className="ml-auto text-[10px] font-mono text-neutral-500">{asset.category}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(selectedSuite.requiresLegalReview || requiresLegalDisclaimer(selectedSuite.docType) || selectedSuite.legalDisclaimer) && (
                  <div className="rounded border border-amber-500/35 bg-amber-950/20 p-3 text-[11px] text-amber-200 flex items-start gap-2">
                    <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-[10px] text-amber-300">
                        Legal Review Disclaimer
                      </p>
                      <p className="mt-0.5 leading-relaxed text-amber-100/90">
                        {selectedSuite.legalDisclaimer || STANDARD_LEGAL_DISCLAIMER}
                      </p>
                    </div>
                  </div>
                )}

                {showFormattedDraftPreview && (
                  <div className="rounded border border-[#2C2C34] bg-[#0B0B0E] p-3 text-xs text-neutral-200 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed font-mono">
                    {buildStructuredBodyForSelectedSuite()}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap justify-between gap-2 border-t border-[#1E1E1E]">
                  <button
                    type="button"
                    onClick={() => setShowFormattedDraftPreview(v => !v)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#333] px-3 py-2 text-xs text-neutral-200 hover:text-white"
                  >
                    <Eye size={13} />
                    <span>{showFormattedDraftPreview ? 'Hide Brief Preview' : 'Preview Structured Brief'}</span>
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveDraftFromSuite()}
                      className="inline-flex items-center gap-1.5 rounded border border-[#3B3B44] bg-[#16161B] px-3 py-2 text-xs font-semibold text-white hover:border-[#FF1E1E] disabled:opacity-50"
                    >
                      <FilePlus2 size={13} />
                      <span>{saving ? 'Saving…' : 'Save Draft to Vault'}</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded bg-[#FF1E1E] px-4 py-2 text-xs font-semibold text-white hover:bg-red-600"
                    >
                      <Send size={13} />
                      <span>Submit to Studio</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Vault Record Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-[#2E2E2E] bg-[#0C0C0C] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-[#1E1E1E] pb-4">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                  {previewDoc.type.replaceAll('_', ' ')} · {previewDoc.referenceNo} · {previewDoc.status}
                  {previewDoc.templateVersion ? ` · ${previewDoc.templateVersion}` : ''}
                </p>
                <h3 className="mt-1 text-lg font-bold text-white">{previewDoc.title}</h3>
                <p className="mt-1 text-xs text-neutral-400">
                  {workspace.name} · {previewDoc.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                aria-label="Close document preview"
                className="rounded border border-[#2E2E2E] p-1.5 text-neutral-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            <div className="rounded border border-[#1E1E1E] bg-[#111] p-4 text-sm text-neutral-300 whitespace-pre-wrap leading-relaxed">
              {previewDoc.bodyContent}
            </div>
            {(previewDoc.disclaimer || requiresLegalDisclaimer(previewDoc.type)) && (
              <div className="rounded border border-amber-500/35 bg-amber-950/20 p-3 text-xs text-amber-200 leading-relaxed">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-amber-300 mb-1">
                  Legal Review Notice
                </span>
                {previewDoc.disclaimer || STANDARD_LEGAL_DISCLAIMER}
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#1E1E1E]">
              {isAdminApprovedDocument(previewDoc) ? (
                <button
                  type="button"
                  onClick={() => generateCorporateDocumentPdf(previewDoc, workspace)}
                  className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <ArrowDownToLine size={13} />
                  <span>Download Approved PDF</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded border border-[#2A2A2A] bg-[#141414] px-3 py-2 text-xs text-neutral-400">
                  <Lock size={12} />
                  <span>PDF downloads unlock once Admin approves &amp; issues this document</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded border border-[#333] bg-[#141414] px-4 py-2 text-xs text-neutral-200 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
