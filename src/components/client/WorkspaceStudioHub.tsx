import React, { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  Music2,
  Package,
  Palette,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import type {
  ClientProfile,
  ClientProject,
  CreativeProduct,
  ProductionDeliverable,
  Workspace,
} from '../../types';
import {
  ARTIST_CREATIVE_SERVICES,
  BRAND_BUSINESS_CREATIVE_SERVICES,
  buildBrandProductionPrefill,
  buildPackCustomizationPrefill,
  type ClientExperienceConfig,
  type ClientTab,
  type ProductionRequestPrefill,
} from '../../lib/clientOS';
import {
  getApprovedDownloadableFiles,
  getProductDownloadStatusSummary,
  isClientEligibleForProductDownload,
  resolveClientAudienceBucket,
} from '../../lib/creativeProductAccess';
import { downloadProductStorageFile } from '../../lib/creativeProducts';
import { recordResourceHistoryEntry, verifyResourceDownloadAccess } from '../../lib/creativeEcosystem';
import {
  generateStructuredDocumentPdfBlob,
  packageProductDeliverablesZip,
} from '../../lib/productPackager';
import type {
  CreativeProductionItem,
  StudioToolDefinition,
} from '../../types/creativeProduction';
import { getToolsForAudience } from '../../lib/creativeStudioEngine';
import type { StudioAsset, StudioContentItem, StudioDocument, StudioRelease } from './ClientStudio';

export interface WorkspaceStudioHubProps {
  workspace: Workspace;
  clientProfile: ClientProfile | null;
  experience: ClientExperienceConfig;
  products: CreativeProduct[];
  activeServicePackageIds?: ReadonlySet<string>;
  projects?: ClientProject[];
  deliverables?: ProductionDeliverable[];
  releases?: StudioRelease[];
  contentItems?: StudioContentItem[];
  assets?: StudioAsset[];
  documents?: StudioDocument[];
  embedded?: boolean;
  onNavigateSection: (tab: ClientTab) => void;
  onRequestProduction: (prefill?: Partial<ProductionRequestPrefill>) => void;
}

export const WorkspaceStudioHub: React.FC<WorkspaceStudioHubProps> = ({
  workspace,
  clientProfile,
  experience,
  products,
  activeServicePackageIds,
  projects = [],
  deliverables = [],
  releases = [],
  embedded = false,
  onNavigateSection,
  onRequestProduction,
}) => {
  const isArtist = experience.isArtist;
  const audience = isArtist ? 'Artist' : 'Brand';
  const clientBucket = useMemo(
    () => resolveClientAudienceBucket(clientProfile?.accountType, workspace.type),
    [clientProfile?.accountType, workspace.type],
  );

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [toolSearchQuery, setToolSearchQuery] = useState('');
  const [studioProductions, setStudioProductions] = useState<CreativeProductionItem[]>([]);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Read-only listener to Admin-managed studioProductions in this workspace
  useEffect(() => {
    if (!workspace?.id) {
      setStudioProductions([]);
      return;
    }
    const studioRef = collection(db, 'workspaces', workspace.id, 'studioProductions');
    const unsub = onSnapshot(
      studioRef,
      snapshot => {
        const items = snapshot.docs
          .map(d => d.data() as CreativeProductionItem)
          .filter(p => {
            const aud = p.audience as string;
            return isArtist
              ? aud === 'Artist'
              : aud === 'Brand' || aud === 'Business' || aud === 'Brand & Business';
          })
          .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        setStudioProductions(items);
      },
      () => {
        setStudioProductions([]);
      },
    );
    return () => unsub();
  }, [workspace?.id, audience]);

  const studioWorkflows = useMemo(() => {
    const list = getToolsForAudience(audience, categoryFilter);
    if (!toolSearchQuery.trim()) return list;
    const q = toolSearchQuery.toLowerCase();
    return list.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.headline.toLowerCase().includes(q) ||
        t.formats.some(f => f.toLowerCase().includes(q)),
    );
  }, [audience, categoryFilter, toolSearchQuery]);

  const workflowCategories = useMemo(() => {
    const allTools = getToolsForAudience(audience, 'All');
    const uniqueCats = Array.from(new Set(allTools.map(t => t.category)));
    return ['All', ...uniqueCats];
  }, [audience]);

  const approvedStudioDeliverables = useMemo(
    () => deliverables.filter(d => d.reviewStatus === 'Approved'),
    [deliverables],
  );

  const activeSubscription = useMemo(
    () =>
      workspace.activeSubscriptionStatus
        ? {
            status: workspace.activeSubscriptionStatus,
            expiresAt: workspace.subscriptionExpiresAt,
            planId: workspace.activeSubscriptionPlanId,
            entitledProductIds: workspace.subscriptionEntitledProductIds,
            entitledCategories: workspace.subscriptionEntitledCategories,
          }
        : null,
    [
      workspace.activeSubscriptionStatus,
      workspace.subscriptionExpiresAt,
      workspace.activeSubscriptionPlanId,
      workspace.subscriptionEntitledProductIds,
      workspace.subscriptionEntitledCategories,
    ],
  );

  const unlockedPacks = useMemo(
    () =>
      products
        .filter(product =>
          isClientEligibleForProductDownload({
            product,
            clientBucket,
            workspaceId: workspace.id,
            workspaceStatus: workspace.status,
            contractedPackageIds: workspace.contractedPackageIds,
            activePackageIds: workspace.activePackageIds,
            activeServicePackageIds,
            packageEntitlements: workspace.packageEntitlements,
            purchasedProductIds: workspace.purchasedProductIds,
            activeSubscription,
          }),
        )
        .slice(0, 6),
    [products, clientBucket, workspace, activeServicePackageIds, activeSubscription],
  );

  const studioServices = useMemo(
    () => (isArtist ? ARTIST_CREATIVE_SERVICES : BRAND_BUSINESS_CREATIVE_SERVICES),
    [isArtist],
  );

  const triggerBlobDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleCommissionWorkflow = (tool: StudioToolDefinition) => {
    const activeRelease = isArtist ? releases[0] : undefined;
    const category =
      tool.category === 'Brand & Identity'
        ? isArtist
          ? 'Artist Promotional Graphics'
          : 'Brand Identity'
        : tool.category === 'Motion & DSPs'
          ? 'Streaming Pack'
          : tool.category === 'Music & Releases'
            ? 'Music Cover Artwork'
            : tool.category === 'Documents & Legal'
              ? 'Other Creative Work'
              : 'Social Media Designs';

    onRequestProduction({
      title: `${workspace.name} — ${tool.name}`.slice(0, 160),
      category,
      description: [
        `Managed Studio Production Request: ${tool.name}`,
        tool.description,
        activeRelease ? `Linked release: ${activeRelease.title} (${activeRelease.type})` : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
      requirements: `Requested output formats: ${tool.formats.join(', ')}\nReference artboard specs: ${tool.headline}`,
      intendedUse: `${tool.category} — ${tool.name}`,
      targetPlatforms: tool.formats,
      requiredDeliverables: [`Admin-Crafted ${tool.name} (${tool.formats.join(' / ')})`],
      packagingSpec: tool.formats.join(', '),
      ...(activeRelease ? { linkedReleaseId: activeRelease.id, linkedReleaseTitle: activeRelease.title } : {}),
    });
  };

  const handleApprovedPackDownload = async (
    product: CreativeProduct,
    format: 'PDF' | 'ZIP',
  ) => {
    setBusyId(`${product.id}:${format}`);
    setError('');
    setNotice('');
    try {
      const verified = await verifyResourceDownloadAccess({
        productId: product.id,
        workspaceId: workspace.id,
        accessType: product.accessType,
        unlockedByDefault: product.unlockedByDefault,
      });
      if (!verified.allowed) {
        throw new Error(verified.reason || 'Your current workspace entitlement does not authorize this download.');
      }

      const safeTitle = product.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pack';
      const approvedFiles = getApprovedDownloadableFiles(product.files);

      if (format === 'PDF') {
        const blob = generateStructuredDocumentPdfBlob(product, workspace.name);
        triggerBlobDownload(blob, `${safeTitle}-approved-spec-guide.pdf`);
      } else if (approvedFiles.length === 1) {
        await downloadProductStorageFile(approvedFiles[0]);
      } else {
        const zipBlob = await packageProductDeliverablesZip({
          product,
          includeDocumentPdf: true,
          workspaceLabel: workspace.name,
        });
        triggerBlobDownload(zipBlob, `${safeTitle}-approved-pack.zip`);
      }

      if (clientProfile?.uid) {
        await recordResourceHistoryEntry({
          uid: clientProfile.uid,
          workspaceId: workspace.id,
          product,
          action: 'download',
          format,
        });
      }
      setNotice(`Downloaded Admin-approved "${product.title}" (${format}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <section className="rounded-[2px] border border-[#222222] bg-[#0B0B0B] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
                {isArtist ? 'Artist Creative Department · Studio Services' : 'Brand Creative Department · Studio Services'}
              </span>
              <span className="text-[10px] font-mono text-neutral-400">
                · Directed Production &amp; QA
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {isArtist ? 'Artist Studio Workflows & Services' : 'Brand Studio Workflows & Services'}
            </h2>
            <p className="text-sm text-neutral-400 max-w-2xl leading-relaxed">
              {isArtist
                ? 'Commission bespoke cover artwork, DSP motion visualizers, press kits, and rollout packages crafted by KeedoHub Studio.'
                : 'Commission bespoke brand identity systems, pitch decks, product campaigns, and executive collateral crafted by KeedoHub Studio.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateSection('creative-hub')}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#2E2E2E] bg-[#141414] px-3.5 py-2 text-xs font-medium text-white hover:border-white whitespace-nowrap shrink-0 transition-colors"
            >
              <Package size={13} />
              <span>Browse Resources</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onRequestProduction(
                  isArtist
                    ? {
                        title: `${workspace.name} — Custom Artist Studio Commission`,
                        category: 'Music Cover Artwork',
                        description: `Submitting a custom creative brief for ${workspace.name}.`,
                      }
                    : buildBrandProductionPrefill(workspace, workspace.brandProfile, {
                        category: 'Brand Identity',
                        titleSuffix: 'Custom Brand Studio Commission',
                      }),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-[2px] bg-[#FF1E1E] px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-white hover:bg-red-600 whitespace-nowrap shrink-0 transition-colors"
            >
              <Send size={13} />
              <span>Submit Studio Brief</span>
            </button>
          </div>
        </section>
      )}

      {error && (
        <div role="alert" className="border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="border border-emerald-500/30 bg-emerald-950/20 p-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      {!embedded && (
        <div className="border border-[#1E1E1E] border-l-2 border-l-[#FF1E1E] bg-[#0B0B0D] px-4 py-3 flex items-start gap-3 text-xs text-neutral-300">
          <ShieldCheck size={16} className="text-[#FF1E1E] shrink-0 mt-0.5" />
          <p>
            <span className="font-semibold text-white">Studio Quality Governance:</span> Every master artboard, template layout, and client deliverable is crafted and quality-checked by KeedoHub Studio Directors. Submit briefs below or review approved deliverables inside My Work.
          </p>
        </div>
      )}

      {/* Live Tracked Studio Productions (Admin-Managed, Client Read-Only) & Approved Finals */}
      {(studioProductions.length > 0 || approvedStudioDeliverables.length > 0 || projects.length > 0) && (
        <section className="border border-[#222222] bg-[#0B0B0B] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#FF1E1E]">
                Live Studio Pipeline
              </p>
              <h3 className="text-base font-bold text-white">
                Tracked Studio Productions &amp; Approved Deliverables
              </h3>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigateSection('projects')}
                className="text-neutral-300 hover:text-white font-mono"
              >
                Projects ({projects.length})
              </button>
              <span className="text-neutral-700">·</span>
              <button
                type="button"
                onClick={() => onNavigateSection('deliverables')}
                className="text-emerald-400 hover:text-white font-mono"
              >
                Approved Deliverables ({approvedStudioDeliverables.length})
              </button>
            </div>
          </div>

          {studioProductions.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {studioProductions.slice(0, 6).map(prod => (
                <div
                  key={prod.id}
                  className="border border-[#222] bg-[#101010] p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 hover:border-[#333] transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-xs text-white line-clamp-1">
                        {prod.title}
                      </span>
                      <span
                        className={`font-mono text-[9px] uppercase px-1.5 py-0.5 border shrink-0 ${
                          prod.status === 'Completed' || prod.status === 'Approved'
                            ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-400'
                            : 'border-amber-500/30 bg-amber-950/30 text-amber-400'
                        }`}
                      >
                        {prod.status}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-neutral-500 truncate">
                      {prod.dimensions?.label || prod.currentFormat} · {prod.toolId}
                    </p>
                    {prod.designState?.headline && (
                      <p className="text-xs text-neutral-400 line-clamp-2 hidden sm:block">
                        {prod.designState.headline} — {prod.designState.subtitle}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 border-t border-[#1C1C1C] pt-2 text-[10px] font-mono text-neutral-500">
                    <span className="tabular-nums">{new Date(prod.updatedAt).toLocaleDateString()}</span>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('deliverables')}
                      className="text-[#FF1E1E] hover:text-white"
                    >
                      Deliverables →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {approvedStudioDeliverables.slice(0, 3).map(del => (
                <div
                  key={del.id}
                  className="border border-emerald-900/40 bg-[#0B120E] p-3 sm:p-3.5 flex flex-col justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase text-emerald-400 truncate">
                        Approved Final
                      </span>
                      <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                    </div>
                    <p className="mt-1 text-xs font-bold text-white line-clamp-1">{del.title}</p>
                    <p className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                      {del.description || del.fileName || 'Deliverable ready in Deliverables vault.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('deliverables')}
                    className="text-left text-[11px] font-mono text-emerald-300 hover:text-white pt-1"
                  >
                    Open →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* MANAGED STUDIO WORKFLOW CATALOG */}
      <section className="border border-[#222222] bg-[#0B0B0B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1A1A] pb-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#FF1E1E]">
              Managed Studio Catalog
            </p>
            <h3 className="text-base font-bold text-white">
              Commission Creative Formats &amp; Production Workflows
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={13} className="absolute left-2.5 top-2.5 text-neutral-500" />
            <input
              type="text"
              placeholder="Search workflows or formats…"
              value={toolSearchQuery}
              onChange={e => setToolSearchQuery(e.target.value)}
              className="w-full border border-[#262626] bg-[#121212] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {workflowCategories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-mono transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#181818] text-white border border-[#FF1E1E] font-bold'
                  : 'border border-[#222] bg-[#0E0E0E] text-neutral-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {studioWorkflows.map(tool => (
            <article
              key={tool.id}
              className="min-w-0 rounded-[2px] border border-[#222] bg-[#101010] p-3 sm:p-4 flex flex-col justify-between gap-3 hover:border-[#3A3A3A] transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[9px] uppercase tracking-wider text-neutral-500 truncate">
                    {tool.category}
                  </span>
                  <span className="font-mono text-[9px] uppercase text-[#FF1E1E] shrink-0">
                    {tool.badge}
                  </span>
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">{tool.name}</h4>
                <p className="text-[10px] sm:text-[11px] font-mono text-neutral-400 leading-snug line-clamp-1">
                  {tool.headline}
                </p>
                <p className="text-[11px] sm:text-xs text-neutral-400 line-clamp-2 sm:line-clamp-3 leading-relaxed">
                  {tool.description}
                </p>
                <p className="pt-0.5 font-mono text-[10px] text-neutral-500 truncate">
                  {tool.formats.join(' · ')}
                </p>
              </div>

              <div className="border-t border-[#1C1C1C] pt-2.5">
                <button
                  type="button"
                  onClick={() => handleCommissionWorkflow(tool)}
                  className="w-full inline-flex items-center justify-between border border-[#2E2E2E] bg-[#141414] px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Send size={11} className="text-[#FF1E1E] shrink-0" />
                    <span className="truncate">Request Production</span>
                  </span>
                  <ArrowRight size={12} className="shrink-0" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CURATED DOCUMENT SUITES SHORTCUTS */}
      <section className="border border-[#222222] bg-[#0B0B0B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              Curated Document Suites
            </p>
            <h3 className="text-base font-bold text-white">
              {isArtist ? 'Artist Press, EPK & Rights Documents' : 'Brand Guidelines, Profiles & Stationery'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('documents')}
            className="text-xs font-medium text-neutral-300 hover:text-white"
          >
            Open {isArtist ? 'Artist Documents' : 'Brand & Business Docs'} →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {isArtist ? (
            <>
              <div className="rounded-[2px] border border-[#222] bg-[#101010] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <Music2 size={18} className="text-amber-400" />
                  <h4 className="text-sm font-bold text-white">Official Artist EPK Dossier</h4>
                  <p className="text-xs text-neutral-400">
                    Inspect curated multi-page EPK spreads and request a tailored PDF typeset around your latest release.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('documents')}
                  className="inline-flex items-center justify-between border border-[#2E2E2E] bg-[#161616] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span>Inspect EPK Suites</span>
                  <ArrowRight size={13} />
                </button>
              </div>
              <div className="border border-[#222] bg-[#101010] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <FileText size={18} className="text-[#FF1E1E]" />
                  <h4 className="text-sm font-bold text-white">Split Sheets &amp; Liner Credits</h4>
                  <p className="text-xs text-neutral-400">
                    Submit track contributor percentages and ISRC metadata for studio-prepared legal &amp; print PDFs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('documents')}
                  className="inline-flex items-center justify-between border border-[#2E2E2E] bg-[#161616] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span>Open Rights &amp; Credits Catalog</span>
                  <ArrowRight size={13} />
                </button>
              </div>
              <div className="border border-[#222] bg-[#101010] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <Layers size={18} className="text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">Release Rollout &amp; Content Engine</h4>
                  <p className="text-xs text-neutral-400">
                    Organize release campaign talking points, lyrics, and scheduled rollout copy tied to your catalog.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('content')}
                  className="inline-flex items-center justify-between border border-[#2E2E2E] bg-[#161616] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span>Open Content Engine</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="border border-[#222] border-t-2 border-t-[#FF1E1E] bg-[#101010] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <Palette size={18} className="text-blue-400" />
                  <h4 className="text-sm font-bold text-white">Complete Brand Guidelines Book</h4>
                  <p className="text-xs text-neutral-400">
                    Commission a formal multi-page Brand Manual locking your workspace colors, typography, and clear-space rules.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onRequestProduction(
                      buildBrandProductionPrefill(workspace, workspace.brandProfile, {
                        category: 'Brand Identity',
                        titleSuffix: 'Complete Brand Guidelines Book',
                      }),
                    )
                  }
                  className="inline-flex items-center justify-between border border-[#2E2E2E] bg-[#161616] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span>Request Brand Guidelines Book</span>
                  <Send size={13} />
                </button>
              </div>
              <div className="border border-[#222] bg-[#101010] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <FileText size={18} className="text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">Business Cards, IDs &amp; Profiles</h4>
                  <p className="text-xs text-neutral-400">
                    Inspect visual spreads for print stationery, staff accreditation, company profiles, and pitch decks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('documents')}
                  className="inline-flex items-center justify-between border border-[#2E2E2E] bg-[#161616] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span>Browse Brand Document Suites</span>
                  <ArrowRight size={13} />
                </button>
              </div>
              <div className="border border-[#222] bg-[#101010] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <Layers size={18} className="text-purple-400" />
                  <h4 className="text-sm font-bold text-white">Content Studio &amp; Copy</h4>
                  <p className="text-xs text-neutral-400">
                    Coordinate social campaigns, launch messaging, and editorial approvals with KeedoHub strategists.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSection('content')}
                  className="inline-flex items-center justify-between border border-[#2E2E2E] bg-[#161616] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E] transition-colors"
                >
                  <span>Open Content Studio</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ENTITLED PACKS & APPROVED DOWNLOADS */}
      <section className="border border-[#222222] bg-[#0B0B0B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
              Unlocked Resource Entitlements
            </p>
            <h3 className="text-base font-bold text-white">Approved Packs &amp; Custom Adaptation</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('creative-hub')}
            className="text-xs font-medium text-neutral-300 hover:text-white"
          >
            Inspect full Creative Department ({products.length})
          </button>
        </div>

        {unlockedPacks.length === 0 ? (
          <div className="border border-dashed border-[#2C2C2C] p-6 text-center space-y-2">
            <Sparkles size={20} className="mx-auto text-neutral-600" />
            <p className="text-xs text-neutral-400">
              No unlocked download packs yet. Inspect packs inside the Creative Department or submit a custom studio brief.
            </p>
            <button
              type="button"
              onClick={() => onNavigateSection('creative-hub')}
              className="border border-[#333] bg-[#141414] px-3 py-1.5 text-xs text-white hover:border-[#FF1E1E]"
            >
              Browse Creative Department
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {unlockedPacks.map(product => {
              const statusSummary = getProductDownloadStatusSummary({
                product,
                clientBucket,
                workspaceId: workspace.id,
                workspaceStatus: workspace.status,
                contractedPackageIds: workspace.contractedPackageIds,
                activePackageIds: workspace.activePackageIds,
                activeServicePackageIds,
                packageEntitlements: workspace.packageEntitlements,
                purchasedProductIds: workspace.purchasedProductIds,
                activeSubscription,
              });
              return (
                <article
                  key={product.id}
                  className="border border-[#222] bg-[#101010] p-3 sm:p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-start justify-between gap-1.5">
                      <h4 className="text-xs sm:text-sm font-bold text-white line-clamp-1">{product.title}</h4>
                      <BadgeCheck size={14} className="text-emerald-400 shrink-0" />
                    </div>
                    <p className="text-[10px] sm:text-[11px] font-mono text-neutral-500 truncate">
                      {product.category} · {statusSummary.badgeLabel}
                    </p>
                    <p className="text-[11px] sm:text-xs text-neutral-400 line-clamp-2">{product.description}</p>
                  </div>

                  <div className="flex flex-col gap-2 border-t border-[#1C1C1C] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onRequestProduction(
                          buildPackCustomizationPrefill({
                            product,
                            workspaceName: workspace.name,
                          }),
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 border border-[#FF1E1E]/60 bg-[#1B0C0C] hover:bg-[#FF1E1E] px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold text-white transition-colors"
                    >
                      <Send size={12} />
                      <span className="truncate">Custom Adaptation</span>
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === `${product.id}:PDF`}
                        onClick={() => void handleApprovedPackDownload(product, 'PDF')}
                        className="flex-1 inline-flex items-center justify-center gap-1 border border-[#2A2A2A] bg-[#161616] px-2 py-1 text-[10px] sm:text-[11px] font-mono text-neutral-300 hover:text-white disabled:opacity-50"
                      >
                        <Download size={11} />
                        <span>{busyId === `${product.id}:PDF` ? 'Loading…' : 'PDF'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `${product.id}:ZIP`}
                        onClick={() => void handleApprovedPackDownload(product, 'ZIP')}
                        className="flex-1 inline-flex items-center justify-center gap-1 border border-[#2A2A2A] bg-[#161616] px-2 py-1 text-[10px] sm:text-[11px] font-mono text-neutral-300 hover:text-white disabled:opacity-50"
                      >
                        <Download size={11} />
                        <span>{busyId === `${product.id}:ZIP` ? 'Zipping…' : 'ZIP'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* BESPOKE SERVICE COMMISSION DIRECTORY */}
      <section className="border border-[#222222] bg-[#0B0B0B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#FF1E1E]">Bespoke Production</p>
            <h3 className="text-base font-bold text-white">
              {isArtist ? 'Artist Creative Production Services' : 'Brand Identity & Media Production'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('requests')}
            className="text-xs font-medium text-neutral-300 hover:text-white"
          >
            View all Creative Requests
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {studioServices.map(svc => (
            <div
              key={svc.id}
              className="border border-[#222] bg-[#101010] p-3 sm:p-4 flex flex-col justify-between gap-3 hover:border-[#FF1E1E]/60 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1">
                  <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">{svc.title}</h4>
                  <span className="text-[9px] sm:text-[10px] font-mono uppercase text-neutral-500 shrink-0">
                    {svc.turnaroundHint}
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-neutral-400 line-clamp-2">{svc.subtitle}</p>
                <ul className="hidden sm:block space-y-1 text-[11px] text-neutral-400">
                  {svc.deliverables.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="flex items-center gap-1.5 truncate">
                      <span className="text-[#FF1E1E] shrink-0">·</span>
                      <span className="truncate">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRequestProduction({
                    title: `${workspace.name} — ${svc.title}`,
                    category: svc.category,
                    description: `Creative request for ${svc.title}. ${svc.subtitle}`,
                    requiredDeliverables: svc.deliverables,
                    packagingSpec: svc.defaultFormats.join(', '),
                  })
                }
                className="w-full border border-[#2E2E2E] bg-[#161616] px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-white hover:border-[#FF1E1E] transition-colors text-center truncate"
              >
                Submit Brief
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WorkspaceStudioHub;
