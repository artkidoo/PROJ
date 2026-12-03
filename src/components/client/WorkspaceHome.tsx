import React, { useEffect, useMemo, useState } from 'react';
import { getBlob, ref } from 'firebase/storage';
import { storage } from '../../lib/firebase';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  FolderKanban,
  Music2,
  Package,
  Palette,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  ClientProfile,
  ClientProject,
  CreativeProduct,
  CreativeResourceDrop,
  InvoiceRecord,
  ProductionActivity,
  ProductionDeliverable,
  ProductionRevisionRequest,
  ProposalRecord,
  ResourceAccessHistoryItem,
  Workspace,
} from '../../types';
import {
  buildUnifiedWorkspaceActivity,
  type ClientExperienceConfig,
  type ClientTab,
  computeArtistProfileCompleteness,
  computeBrandProfileCompleteness,
  evaluateReleaseReadiness,
  type ProductionRequestPrefill,
} from '../../lib/clientOS';
import {
  getProductDownloadStatusSummary,
  matchesProductAudience,
  resolveClientAudienceBucket,
} from '../../lib/creativeProductAccess';
import { resolvePackDesignsForProduct } from '../../lib/creativeResourcePreviews';
import { CreativeArtboardPreview } from '../creative/CreativeArtboardPreview';
import { CanvasDesignPreview } from '../creative/CanvasDesignPreview';
import { deriveClientInvoiceStatus, formatMoney } from '../../lib/financeDocuments';
import { computeCreativeDepartmentUsageSummary } from '../../lib/subscriptions';
import {
  getWorkspaceSpecializationSummary,
  scoreProductForWorkspaceProfile,
} from '../../lib/industryTaxonomy';
import type { StudioAsset, StudioContentItem, StudioDocument, StudioRelease } from './ClientStudio';

export interface WorkspaceHomeProps {
  workspace: Workspace;
  clientProfile: ClientProfile | null;
  accountName: string;
  experience: ClientExperienceConfig;
  projects: ClientProject[];
  deliverables: ProductionDeliverable[];
  revisions: ProductionRevisionRequest[];
  activities: ProductionActivity[];
  releases: StudioRelease[];
  contentItems: StudioContentItem[];
  assets: StudioAsset[];
  documents: StudioDocument[];
  invoices: InvoiceRecord[];
  proposals: ProposalRecord[];
  recommendedProducts: CreativeProduct[];
  activeDrops: CreativeResourceDrop[];
  resourceHistory: ResourceAccessHistoryItem[];
  activeServicePackageIds?: ReadonlySet<string>;
  loading: boolean;
  onSelectTab: (tab: ClientTab) => void;
  onOpenProductInHub?: (productId: string) => void;
  onOpenRequestModal: (prefill?: Partial<ProductionRequestPrefill>) => void;
  onSelectProject?: (project: ClientProject) => void;
}

interface PriorityFocus {
  eyebrow: string;
  title: string;
  detail: string;
  ctaLabel: string;
  accentClass: string;
  onAction: () => void;
}

export const WorkspaceHome: React.FC<WorkspaceHomeProps> = ({
  workspace,
  clientProfile,
  accountName,
  experience,
  projects,
  deliverables,
  revisions,
  activities,
  releases,
  contentItems,
  assets,
  invoices,
  proposals,
  recommendedProducts,
  activeDrops,
  resourceHistory,
  activeServicePackageIds,
  loading,
  onSelectTab,
  onOpenProductInHub,
  onOpenRequestModal,
  onSelectProject,
}) => {
  const isArtist = experience.isArtist;
  const clientBucket = useMemo(
    () => resolveClientAudienceBucket(clientProfile?.accountType, workspace.type),
    [clientProfile?.accountType, workspace.type],
  );

  const activeProjects = useMemo(
    () => projects.filter(p => p.stage !== 'Delivered' && p.requestStatus !== 'Rejected'),
    [projects],
  );
  const awaitingDeliverables = useMemo(
    () =>
      deliverables.filter(
        d => d.reviewStatus === 'Awaiting Review' || d.reviewStatus === 'Revised - Awaiting Review',
      ),
    [deliverables],
  );
  const clarificationRequests = useMemo(
    () => projects.filter(p => p.requestStatus === 'Clarification Requested'),
    [projects],
  );
  const unpaidInvoices = useMemo(
    () =>
      invoices.filter(
        inv => deriveClientInvoiceStatus(inv) !== 'Paid' && inv.status !== 'Void' && (inv.balanceDue ?? 0) > 0,
      ),
    [invoices],
  );
  const pendingProposals = useMemo(
    () => proposals.filter(prop => ['Issued', 'Sent', 'Under Review'].includes(prop.status)),
    [proposals],
  );
  const approvedAssets = useMemo(() => assets.filter(a => a.status === 'Approved'), [assets]);

  const completeness = useMemo(
    () => (isArtist ? computeArtistProfileCompleteness(workspace) : computeBrandProfileCompleteness(workspace)),
    [isArtist, workspace],
  );

  const upcomingReleases = useMemo(
    () =>
      [...releases]
        .filter(r => r.status !== 'Archived')
        .sort((a, b) => (a.releaseDate || '9999-99-99').localeCompare(b.releaseDate || '9999-99-99')),
    [releases],
  );

  const unifiedActivity = useMemo(
    () =>
      buildUnifiedWorkspaceActivity({
        isArtist,
        activities,
        revisions,
        releases,
        contentItems,
        assets,
        invoices,
        proposals,
        limit: 5,
      }),
    [isArtist, activities, revisions, releases, contentItems, assets, invoices, proposals],
  );

  const [resolvedCoverUrl, setResolvedCoverUrl] = useState('');
  const [resolvedIdentityLogoUrl, setResolvedIdentityLogoUrl] = useState('');

  useEffect(() => {
    const storedCoverPath = isArtist
      ? workspace.artistProfile?.coverImagePath
      : workspace.brandProfile?.coverImagePath;
    const externalCoverUrl = isArtist
      ? workspace.artistProfile?.coverImageUrl
      : workspace.brandProfile?.coverImageUrl;

    let active = true;
    let objectUrl = '';

    if (!storedCoverPath) {
      setResolvedCoverUrl(externalCoverUrl || '');
      return () => {
        active = false;
      };
    }

    void getBlob(ref(storage, storedCoverPath))
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedCoverUrl(objectUrl);
      })
      .catch(() => {
        if (active) setResolvedCoverUrl(externalCoverUrl || '');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [
    isArtist,
    workspace.artistProfile?.coverImagePath,
    workspace.artistProfile?.coverImageUrl,
    workspace.brandProfile?.coverImagePath,
    workspace.brandProfile?.coverImageUrl,
  ]);

  useEffect(() => {
    const storedLogoPath = isArtist
      ? workspace.artistProfile?.profileImagePath
      : workspace.brandProfile?.logoPath;
    const externalLogoUrl = isArtist
      ? workspace.artistProfile?.profileImageUrl
      : workspace.brandProfile?.logoUrl || workspace.brand?.logoUrl;

    let active = true;
    let objectUrl = '';

    if (!storedLogoPath) {
      setResolvedIdentityLogoUrl(externalLogoUrl || '');
      return () => {
        active = false;
      };
    }

    void getBlob(ref(storage, storedLogoPath))
      .then(blob => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedIdentityLogoUrl(objectUrl);
      })
      .catch(() => {
        if (active) setResolvedIdentityLogoUrl(externalLogoUrl || '');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [
    isArtist,
    workspace.artistProfile?.profileImagePath,
    workspace.artistProfile?.profileImageUrl,
    workspace.brandProfile?.logoPath,
    workspace.brandProfile?.logoUrl,
    workspace.brand?.logoUrl,
  ]);

  const coverBannerUrl =
    resolvedCoverUrl || (isArtist ? workspace.artistProfile?.coverImageUrl : workspace.brandProfile?.coverImageUrl);

  const deptUsage = useMemo(() => computeCreativeDepartmentUsageSummary(null, workspace), [workspace]);
  const specialization = useMemo(
    () => getWorkspaceSpecializationSummary({ isArtist, workspace }),
    [isArtist, workspace],
  );

  const recentHistoryIds = useMemo(() => new Set(resourceHistory.map(h => h.productId)), [resourceHistory]);
  const highlightedResources = useMemo(() => {
    const bucketMatched = recommendedProducts.filter(p => matchesProductAudience(p.audience, clientBucket));
    const scoreOf = (p: CreativeProduct) =>
      scoreProductForWorkspaceProfile({
        product: p,
        isArtist,
        primarySpecialization: specialization.primaryLabel,
        secondarySpecializations: specialization.secondaryLabels,
        roles: specialization.roleOrTypeLabel ? [specialization.roleOrTypeLabel] : [],
        platforms: specialization.platforms,
      });
    const used = bucketMatched.filter(p => recentHistoryIds.has(p.id));
    const others = [...bucketMatched.filter(p => !recentHistoryIds.has(p.id))].sort((a, b) => scoreOf(b) - scoreOf(a));
    return [...used, ...others].slice(0, 4);
  }, [recommendedProducts, clientBucket, recentHistoryIds, isArtist, specialization]);

  const attentionCount =
    clarificationRequests.length +
    awaitingDeliverables.length +
    pendingProposals.length +
    unpaidInvoices.length;

  const currentPriority: PriorityFocus = useMemo(() => {
    if (clarificationRequests.length > 0) {
      const target = clarificationRequests[0];
      return {
        eyebrow: 'Action Needed · Production Brief',
        title: `Reply to clarification on "${target.title}"`,
        detail: target.adminMessage || 'Your creative team asked for brief clarification before moving into production.',
        ctaLabel: 'Reply Now',
        accentClass: 'border-amber-500/45 bg-amber-950/15',
        onAction: () => onSelectTab('requests'),
      };
    }
    if (awaitingDeliverables.length > 0) {
      const target = awaitingDeliverables[0];
      return {
        eyebrow: `Ready for Review · ${awaitingDeliverables.length} File${awaitingDeliverables.length === 1 ? '' : 's'}`,
        title: `Review "${target.title}"`,
        detail: 'Approve the final output or submit clear revision notes directly to your production team.',
        ctaLabel: 'Review Deliverable',
        accentClass: 'border-[#FF1E1E]/45 bg-red-950/15',
        onAction: () => onSelectTab('deliverables'),
      };
    }
    if (pendingProposals.length > 0) {
      const target = pendingProposals[0];
      return {
        eyebrow: 'Pending Scope Approval',
        title: `Review proposal "${target.title}" (${target.referenceNo})`,
        detail: 'Inspect deliverables, pricing, and timeline to approve production scope.',
        ctaLabel: 'Review Proposal',
        accentClass: 'border-purple-500/40 bg-purple-950/15',
        onAction: () => onSelectTab('proposals'),
      };
    }
    if (unpaidInvoices.length > 0) {
      const target = unpaidInvoices[0];
      return {
        eyebrow: 'Open Invoice',
        title: `${target.referenceNo} · ${formatMoney(target.balanceDue ?? target.totalAmount, target.currency)} due`,
        detail: target.title || 'Settle your open invoice or view payment details inside Documents.',
        ctaLabel: 'View Invoice',
        accentClass: 'border-blue-500/40 bg-blue-950/15',
        onAction: () => onSelectTab('invoices'),
      };
    }
    if (activeProjects.length > 0) {
      const target = activeProjects[0];
      return {
        eyebrow: `In Progress · ${target.stage || target.status}`,
        title: target.title,
        detail: `${target.category} · ${target.progress || 0}% complete · Target delivery: ${target.expectedDeliveryDate || 'To be confirmed'}`,
        ctaLabel: 'Inspect Project',
        accentClass: 'border-[#2B2B2B] bg-[#0F0F0F]',
        onAction: () => (onSelectProject ? onSelectProject(target) : onSelectTab('projects')),
      };
    }
    if (isArtist && upcomingReleases.length > 0) {
      const target = upcomingReleases[0];
      const readiness = evaluateReleaseReadiness(target);
      return {
        eyebrow: `Release Readiness · ${target.type}`,
        title: `${target.title} (${readiness.completed}/${readiness.total} checklist items ready)`,
        detail: target.releaseDate
          ? `Scheduled for ${target.releaseDate}. Review rollout readiness or request artwork & visualizers.`
          : 'Confirm your release date, cover art, and rollout checklist inside Releases & Content.',
        ctaLabel: 'Open Releases',
        accentClass: 'border-[#2B2B2B] bg-[#0F0F0F]',
        onAction: () => onSelectTab('releases'),
      };
    }
    return {
      eyebrow: `${experience.departmentLabel} Creative Department`,
      title: isArtist
        ? 'Start your next release visual or creative brief'
        : 'Kick off your next brand asset or creative brief',
      detail:
        'Submit a custom creative brief, consult your AI Creative Concierge, or download ready-to-use packs from Creative Department.',
      ctaLabel: 'New Creative Request',
      accentClass: 'border-[#2B2B2B] bg-[#0F0F0F]',
      onAction: () => onOpenRequestModal(),
    };
  }, [
    clarificationRequests,
    awaitingDeliverables,
    pendingProposals,
    unpaidInvoices,
    activeProjects,
    isArtist,
    upcomingReleases,
    experience.departmentLabel,
    onSelectTab,
    onSelectProject,
    onOpenRequestModal,
  ]);

  const secondaryAttentionLinks = useMemo(() => {
    const items: Array<{ label: string; tab: ClientTab }> = [];
    if (clarificationRequests.length > 0 && currentPriority.ctaLabel !== 'Reply Now') {
      items.push({ label: `${clarificationRequests.length} clarification`, tab: 'requests' });
    }
    if (awaitingDeliverables.length > 0 && currentPriority.ctaLabel !== 'Review Deliverable') {
      items.push({ label: `${awaitingDeliverables.length} deliverable review`, tab: 'deliverables' });
    }
    if (pendingProposals.length > 0 && currentPriority.ctaLabel !== 'Review Proposal') {
      items.push({ label: `${pendingProposals.length} pending quote`, tab: 'proposals' });
    }
    if (unpaidInvoices.length > 0 && currentPriority.ctaLabel !== 'View Invoice') {
      items.push({ label: `${unpaidInvoices.length} open invoice`, tab: 'invoices' });
    }
    return items;
  }, [
    clarificationRequests.length,
    awaitingDeliverables.length,
    pendingProposals.length,
    unpaidInvoices.length,
    currentPriority.ctaLabel,
  ]);

  const creativeWorkPreview = useMemo(() => {
    const rows: Array<{
      id: string;
      title: string;
      meta: string;
      status: string;
      accent?: 'amber' | 'red' | 'default';
      onOpen: () => void;
    }> = [];

    for (const del of awaitingDeliverables.slice(0, 2)) {
      rows.push({
        id: `del-${del.id}`,
        title: del.title,
        meta: `Deliverable · v${del.currentVersion || 1}`,
        status: 'Needs Review',
        accent: 'red',
        onOpen: () => onSelectTab('deliverables'),
      });
    }

    for (const proj of activeProjects) {
      if (rows.length >= 4) break;
      rows.push({
        id: `proj-${proj.id}`,
        title: proj.title,
        meta: `${proj.category} · ${proj.progress || 0}%`,
        status: proj.stage || proj.status,
        accent: proj.requestStatus === 'Clarification Requested' ? 'amber' : 'default',
        onOpen: () => (onSelectProject ? onSelectProject(proj) : onSelectTab('projects')),
      });
    }

    if (rows.length === 0 && isArtist) {
      for (const rel of upcomingReleases.slice(0, 2)) {
        const readiness = evaluateReleaseReadiness(rel);
        rows.push({
          id: `rel-${rel.id}`,
          title: rel.title,
          meta: `${rel.type} · ${rel.releaseDate || 'Date TBC'}`,
          status: `${readiness.completed}/${readiness.total} ready`,
          onOpen: () => onSelectTab('releases'),
        });
      }
    }

    return rows;
  }, [awaitingDeliverables, activeProjects, isArtist, upcomingReleases, onSelectTab, onSelectProject]);

  const quickActions = useMemo(
    () =>
      isArtist
        ? [
            {
              id: 'concierge',
              label: 'Plan with AI Concierge',
              detail: 'Turn a release idea into tasks, rollout dates, or a brief.',
              icon: Bot,
              onClick: () => onSelectTab('concierge'),
            },
            {
              id: 'releases',
              label: 'Releases & Content Engine',
              detail: `${upcomingReleases.length} release(s) · ${contentItems.length} rollout item(s)`,
              icon: Music2,
              onClick: () => onSelectTab('releases'),
            },
            {
              id: 'services',
              label: 'Browse Services & Studio',
              detail: 'Cover art, lyric videos, motion visualizers & artist packs.',
              icon: Wand2,
              onClick: () => onSelectTab('studio'),
            },
          ]
        : [
            {
              id: 'concierge',
              label: 'Consult AI Creative Concierge',
              detail: 'Scope campaign visuals, content calendars, or creative briefs.',
              icon: Bot,
              onClick: () => onSelectTab('concierge'),
            },
            {
              id: 'services',
              label: 'Explore Brand Services',
              detail: 'Logos, decks, social campaigns, stationery & collateral.',
              icon: Wand2,
              onClick: () => onSelectTab('studio'),
            },
            {
              id: 'documents',
              label: 'Documents & Proposals',
              detail: `${pendingProposals.length} pending quote(s) · ${unpaidInvoices.length} open invoice(s)`,
              icon: FileText,
              onClick: () => onSelectTab('documents'),
            },
          ],
    [
      isArtist,
      upcomingReleases.length,
      contentItems.length,
      pendingProposals.length,
      unpaidInvoices.length,
      onSelectTab,
    ],
  );

  return (
    <div className="space-y-6">
      {/* 1. Client-first Welcome & Identity Header */}
      <section className="overflow-hidden rounded-[2px] border border-[#222222] bg-[#0B0B0B]">
        {coverBannerUrl && (
          <div className="h-24 sm:h-28 w-full overflow-hidden border-b border-[#1A1A1A] bg-[#090909]">
            <img
              src={coverBannerUrl}
              alt={`${workspace.name} cover`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-55"
            />
          </div>
        )}

        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="h-14 w-14 rounded-[2px] border border-[#2A2A2A] bg-[#141414] overflow-hidden flex items-center justify-center shrink-0">
              {resolvedIdentityLogoUrl ? (
                <img
                  src={resolvedIdentityLogoUrl}
                  alt={workspace.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : isArtist ? (
                <Music2 size={22} className="text-[#FF1E1E]" />
              ) : (
                <Palette size={22} className="text-[#FF1E1E]" />
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
                {experience.osTitle} · {workspace.name}
              </p>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Welcome back, {accountName}.
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl">
                {specialization.primaryLabel}
                {specialization.roleOrTypeLabel ? ` · ${specialization.roleOrTypeLabel}` : ''}
                {specialization.secondaryLabels.length > 0
                  ? ` · ${specialization.secondaryLabels.slice(0, 2).join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenRequestModal()}
              className="inline-flex items-center gap-2 rounded-[2px] bg-[#FF1E1E] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-white hover:bg-red-600 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus size={14} />
              <span>New Creative Request</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('creative-department')}
              className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#2B2B2B] bg-[#131313] px-3.5 py-2.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white whitespace-nowrap shrink-0 transition-colors"
            >
              <span>Creative Department</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        {/* Max 3 meaningful numeric indicators */}
        <div className="border-t border-[#1A1A1A] bg-[#0F0F0F] px-5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono tabular-nums">
            <button
              type="button"
              onClick={() => onSelectTab('projects')}
              className="text-neutral-400 hover:text-white transition-colors"
            >
              Active Projects <strong className="ml-1 text-white">{activeProjects.length}</strong>
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectTab(
                  clarificationRequests.length > 0
                    ? 'requests'
                    : awaitingDeliverables.length > 0
                      ? 'deliverables'
                      : pendingProposals.length > 0
                        ? 'proposals'
                        : unpaidInvoices.length > 0
                          ? 'invoices'
                          : 'my-work',
                )
              }
              className="text-neutral-400 hover:text-white transition-colors"
            >
              Needs Attention{' '}
              <strong className={`ml-1 ${attentionCount > 0 ? 'text-[#FF1E1E]' : 'text-white'}`}>
                {attentionCount}
              </strong>
            </button>
            {deptUsage.hasSubscription ? (
              <button
                type="button"
                onClick={() => onSelectTab('membership')}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                Requests Left{' '}
                <strong className="ml-1 text-white">
                  {deptUsage.isUnlimitedRequests
                    ? 'Unlimited'
                    : (deptUsage.requestsRemaining ?? 0) + deptUsage.extraRequestsRemaining}
                </strong>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectTab(isArtist ? 'releases' : 'assets')}
                className="text-neutral-400 hover:text-white transition-colors"
              >
                {isArtist ? 'Releases' : 'Approved Assets'}{' '}
                <strong className="ml-1 text-white">
                  {isArtist ? releases.length : approvedAssets.length}
                </strong>
              </button>
            )}
          </div>

          {completeness.score < 100 ? (
            <button
              type="button"
              onClick={() => onSelectTab(isArtist ? 'artist-profile' : 'brand')}
              className="text-[11px] font-mono text-amber-300 hover:text-white whitespace-nowrap shrink-0"
            >
              Complete {isArtist ? 'Artist Profile' : 'Brand Identity'} ({completeness.score}%) →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab(isArtist ? 'artist-profile' : 'brand')}
              className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 hover:text-white whitespace-nowrap shrink-0"
            >
              <CheckCircle2 size={12} />
              <span>{isArtist ? 'Artist Profile' : 'Brand Identity'} complete</span>
            </button>
          )}
        </div>
      </section>

      {/* 2. Current Priority (Single Honest Focus) */}
      <section className={`rounded-[2px] border border-l-2 border-l-[#FF1E1E] p-5 ${currentPriority.accentClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-300">
              {currentPriority.eyebrow}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-white">{currentPriority.title}</h3>
            <p className="text-xs sm:text-sm text-neutral-300 max-w-2xl">{currentPriority.detail}</p>
            {secondaryAttentionLinks.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-400">
                <span>Also queued:</span>
                {secondaryAttentionLinks.map(item => (
                  <button
                    key={item.tab}
                    type="button"
                    onClick={() => onSelectTab(item.tab)}
                    className="text-neutral-200 underline underline-offset-2 hover:text-white whitespace-nowrap"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={currentPriority.onAction}
            className="inline-flex items-center gap-2 rounded-[2px] bg-[#FF1E1E] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-white hover:bg-red-600 whitespace-nowrap shrink-0 self-start sm:self-center transition-colors"
          >
            <span>{currentPriority.ctaLabel}</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </section>

      {/* 3. My Creative Work + Relevant Quick Actions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(290px,.75fr)] min-w-0">
        <section className="min-w-0 rounded-[2px] border border-[#222222] bg-[#0B0B0B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderKanban size={15} className="text-[#FF1E1E] shrink-0" />
                <span>My Creative Work</span>
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Live requests, production deliverables, and active milestones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('my-work')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-300 hover:text-white whitespace-nowrap shrink-0"
            >
              <span>Open My Work</span>
              <ArrowRight size={12} />
            </button>
          </div>

          {loading ? (
            <p className="py-6 text-sm text-neutral-500">Loading your workspace items…</p>
          ) : creativeWorkPreview.length === 0 ? (
            <div className="border border-dashed border-[#2A2A2A] p-6 text-center space-y-3">
              <FileCheck2 size={22} className="mx-auto text-neutral-600" />
              <p className="text-sm text-neutral-400">
                No active production work in flight right now.
              </p>
              <button
                type="button"
                onClick={() => onOpenRequestModal()}
                className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-600 whitespace-nowrap"
              >
                <Plus size={13} />
                <span>Start a Request</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#1A1A1A]">
              {creativeWorkPreview.map(row => (
                <button
                  key={row.id}
                  type="button"
                  onClick={row.onOpen}
                  className="w-full py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 text-left group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white group-hover:text-red-300 truncate transition-colors">
                      {row.title}
                    </p>
                    <p className="text-xs font-mono text-neutral-500 truncate mt-0.5">{row.meta}</p>
                  </div>
                  <span
                    className={`font-mono text-[11px] shrink-0 ${
                      row.accent === 'red'
                        ? 'text-[#FF1E1E] font-semibold'
                        : row.accent === 'amber'
                          ? 'text-amber-300'
                          : 'text-neutral-400'
                    }`}
                  >
                    {row.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Max 3 Relevant Quick Actions */}
        <section className="min-w-0 rounded-[2px] border border-[#222222] bg-[#0B0B0B] p-5 space-y-3">
          <div className="border-b border-[#1A1A1A] pb-3">
            <h3 className="text-sm font-bold text-white">Next Steps</h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Direct shortcuts for your {experience.departmentLabel.toLowerCase()} workflow.
            </p>
          </div>
          <div className="space-y-2.5">
            {quickActions.map(action => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className="w-full rounded-[2px] flex items-center justify-between gap-3 border border-[#222222] bg-[#101010] px-3.5 py-3 text-left hover:border-[#3A3A3A] transition-colors"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Icon size={15} className="text-[#FF1E1E] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{action.label}</p>
                      <p className="text-[11px] text-neutral-400 truncate mt-0.5">{action.detail}</p>
                    </div>
                  </div>
                  <ArrowRight size={13} className="text-neutral-500 shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* 4. Creative Department Discovery & Real Activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(290px,.75fr)] min-w-0">
        <section className="min-w-0 rounded-[2px] border border-[#222222] bg-[#0B0B0B] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1A1A] pb-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-[#FF1E1E]">
                Creative Department Discovery
              </p>
              <h3 className="text-sm font-bold text-white mt-0.5">
                {recentHistoryIds.size > 0
                  ? 'Recently Used & Recommended Resources'
                  : `Curated ${isArtist ? 'Artist' : 'Brand'} Packs & Templates`}
              </h3>
            </div>
            <div className="flex items-center gap-3 text-xs">
              {activeDrops.length > 0 && (
                <span className="font-mono text-[11px] text-amber-300">
                  {activeDrops.length} active drop{activeDrops.length === 1 ? '' : 's'}
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelectTab('creative-hub')}
                className="inline-flex items-center gap-1 text-neutral-300 hover:text-white font-medium whitespace-nowrap shrink-0"
              >
                <span>Open Catalog</span>
                <ArrowRight size={12} />
              </button>
            </div>
          </div>

          {highlightedResources.length === 0 ? (
            <div className="border border-dashed border-[#2C2C2C] p-6 text-center space-y-2.5">
              <Sparkles size={20} className="mx-auto text-neutral-600" />
              <p className="text-xs text-neutral-400">
                Browse curated {isArtist ? 'artist' : 'brand'} kits, services, and monthly drops in Creative Department.
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('creative-hub')}
                className="border border-[#333] bg-[#141414] px-3 py-1.5 text-xs text-white hover:border-[#FF1E1E] whitespace-nowrap"
              >
                Explore Creative Department
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {highlightedResources.map(product => {
                const accessSummary = getProductDownloadStatusSummary({
                  product,
                  clientBucket,
                  workspaceId: workspace.id,
                  workspaceStatus: workspace.status,
                  contractedPackageIds: workspace.contractedPackageIds,
                  activePackageIds: workspace.activePackageIds,
                  activeServicePackageIds,
                  packageEntitlements: workspace.packageEntitlements,
                  purchasedProductIds: workspace.purchasedProductIds,
                  activeSubscription: workspace.activeSubscriptionStatus
                    ? {
                        status: workspace.activeSubscriptionStatus,
                        expiresAt: workspace.subscriptionExpiresAt,
                        planId: workspace.activeSubscriptionPlanId,
                        entitledProductIds: workspace.subscriptionEntitledProductIds,
                        entitledCategories: workspace.subscriptionEntitledCategories,
                      }
                    : null,
                });
                const usedRecently = recentHistoryIds.has(product.id);
                const leadSlide = resolvePackDesignsForProduct(product)[0];
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() =>
                      onOpenProductInHub ? onOpenProductInHub(product.id) : onSelectTab('creative-hub')
                    }
                    className="group min-w-0 rounded-[2px] border border-[#1E1E1E] bg-[#101010] overflow-hidden text-left hover:border-[#3A3A3A] transition-colors flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full border-b border-[#1A1A1A] bg-[#08080A] overflow-hidden flex items-center justify-center shrink-0">
                      {leadSlide?.artworkId ? (
                        <CreativeArtboardPreview
                          artworkId={leadSlide.artworkId}
                          mode="card"
                          className="h-full w-full"
                        />
                      ) : product.previewImageUrl ? (
                        <img
                          src={product.previewImageUrl}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : leadSlide?.canvasDesign ? (
                        <CanvasDesignPreview
                          design={leadSlide.canvasDesign}
                          mode="card"
                          className="h-full w-full"
                        />
                      ) : (
                        <Package size={18} className="text-neutral-500" />
                      )}
                    </div>
                    <div className="p-2.5 sm:p-3.5 min-w-0 w-full flex-1 flex flex-col justify-between gap-1.5">
                      <div>
                        <p className="text-[11px] sm:text-xs font-bold text-white line-clamp-2 leading-snug group-hover:text-[#FF1E1E] transition-colors">
                          {product.title}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-neutral-400 truncate mt-1">
                          {product.category}
                        </p>
                      </div>
                      <p className="text-[9px] sm:text-[10px] font-mono text-neutral-500 truncate pt-1 border-t border-[#181818]">
                        {usedRecently ? 'Recent · ' : ''}
                        {accessSummary.badgeLabel}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Chronological Workspace Activity */}
        <section className="min-w-0 rounded-[2px] border border-[#222222] bg-[#0B0B0B] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#1A1A1A] pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Bell size={14} className="text-[#FF1E1E]" />
              <span>Recent Updates</span>
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('updates')}
              className="text-xs text-neutral-400 hover:text-white whitespace-nowrap shrink-0"
            >
              View all →
            </button>
          </div>
          {unifiedActivity.length === 0 ? (
            <div className="border border-dashed border-[#2A2A2A] p-6 text-center text-xs text-neutral-500">
              <Activity size={18} className="mx-auto mb-2 text-neutral-600" />
              Production milestones, content updates, and document changes appear here.
            </div>
          ) : (
            <div className="divide-y divide-[#181818]">
              {unifiedActivity.map(entry => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onSelectTab(entry.targetTab)}
                  className="w-full py-2.5 first:pt-1 last:pb-1 text-left hover:text-white transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{entry.title}</span>
                    <span className="text-[10px] font-mono text-neutral-500 tabular-nums shrink-0">
                      {new Date(entry.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-neutral-400 line-clamp-1">{entry.detail}</p>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
export default WorkspaceHome;
