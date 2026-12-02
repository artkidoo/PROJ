import React, { useEffect, useMemo, useState } from 'react';
import { collection, doc, setDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  Layers,
  Lock,
  MessageSquarePlus,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import type {
  ClientExperienceConfig,
  ClientTab,
  ProductionRequestPrefill,
} from '../../lib/clientOS';
import { getRequestCategoriesForExperience } from '../../lib/clientOS';
import { getWorkspaceSpecializationSummary } from '../../lib/industryTaxonomy';
import {
  createBriefDraftFromPlanItem,
  DEFAULT_CONCIERGE_SETTINGS,
  fetchConciergeBootstrap,
  getConciergeStarterPrompts,
  mapPlanItemToStudioContentItem,
  runCreativeConciergeTurn,
  saveConciergePlanOrBriefAction,
  submitConciergeBriefToProductionAction,
  validateConciergeBriefDraft,
} from '../../lib/concierge';
import {
  computeCreativeDepartmentUsageSummary,
  estimateProductionRequestCreditCost,
} from '../../lib/subscriptions';
import type {
  ClientProfile,
  ConciergeBriefDraft,
  ConciergeClientBootstrap,
  ConciergeCreativePlan,
  ConciergeCreativePlanItem,
  ConciergeThread,
  CreativeProduct,
  Workspace,
} from '../../types';
import type { StudioRelease } from './ClientStudio';

export interface CreativeConciergeProps {
  workspace: Workspace;
  clientProfile: ClientProfile | null;
  experience: ClientExperienceConfig;
  releases: StudioRelease[];
  publishedProducts: CreativeProduct[];
  onNavigateSection: (tab: ClientTab) => void;
  onOpenCreativeHubProduct: (productId: string) => void;
  onOpenRequestModal: (prefill?: Partial<ProductionRequestPrefill>) => void;
}

type InspectorTab = 'plan' | 'brief' | 'membership';

function errorMessageOf(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message: unknown }).message).replace(/^Firebase:\s*/i, '');
  }
  return String(err || 'Operation failed.');
}

function createEmptyBriefDraft(workspace: Workspace, isArtist: boolean): ConciergeBriefDraft {
  const categories = getRequestCategoriesForExperience(isArtist);
  const category = categories[0];
  const usage = computeCreativeDepartmentUsageSummary(null, workspace);
  return {
    id: `brief_${Date.now()}`,
    title: `${workspace.name} — Creative Production Brief`.slice(0, 160),
    category,
    objective: '',
    context: '',
    deliverableType: '',
    targetAudience: isArtist ? 'Listeners & playlist editors' : 'Target customers & brand prospects',
    targetPlatforms: isArtist ? ['Spotify', 'Instagram / TikTok'] : ['Instagram', 'Web & Print'],
    dimensionsAndFormat: 'PNG, PDF, and editable source files',
    creativeDirection: '',
    styleReferences: '',
    brandIdentityNotes: workspace.brand?.primaryColor
      ? `Primary palette ${workspace.brand.primaryColor}`
      : '',
    requiredCopy: '',
    dueDate: '',
    deliverableCount: 1,
    estimatedCredits: estimateProductionRequestCreditCost(category, 1),
    coverageMode: usage.canSubmitUnderMembership
      ? 'membership'
      : usage.canSubmitViaPaidAddon
        ? 'paid_addon'
        : 'needs_upgrade_or_addon',
    confirmedByUser: false,
    updatedAt: new Date().toISOString(),
  };
}

export const CreativeConcierge: React.FC<CreativeConciergeProps> = ({
  workspace,
  clientProfile,
  experience,
  releases,
  publishedProducts,
  onNavigateSection,
  onOpenCreativeHubProduct,
  onOpenRequestModal,
}) => {
  const isArtist = experience.isArtist;
  const allowedCategories = useMemo(() => getRequestCategoriesForExperience(isArtist), [isArtist]);
  const specialization = useMemo(
    () => getWorkspaceSpecializationSummary({ isArtist, workspace }),
    [isArtist, workspace],
  );

  const [bootstrap, setBootstrap] = useState<ConciergeClientBootstrap | null>(null);
  const [threads, setThreads] = useState<ConciergeThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('plan');

  const [promptInput, setPromptInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingArtifacts, setSavingArtifacts] = useState(false);
  const [syncingItemId, setSyncingItemId] = useState('');
  const [submittingBrief, setSubmittingBrief] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Editable Plan & Brief working state synced from selected thread
  const [planDraft, setPlanDraft] = useState<ConciergeCreativePlan | null>(null);
  const [briefDraft, setBriefDraft] = useState<ConciergeBriefDraft | null>(null);
  const [briefConfirmed, setBriefConfirmed] = useState(false);
  const [submittedProjectBanner, setSubmittedProjectBanner] = useState<{
    projectId: string;
    billingSource: string;
    creditsCharged: number;
  } | null>(null);

  const loadBootstrap = async (preserveSelectedThread = true) => {
    if (!workspace.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchConciergeBootstrap(workspace.id);
      setBootstrap(data);
      setThreads(data.threads || []);
      if (data.threads && data.threads.length > 0) {
        const keep = preserveSelectedThread && activeThreadId && data.threads.some(t => t.id === activeThreadId);
        const nextId = keep ? activeThreadId : data.threads[0].id;
        setActiveThreadId(nextId);
      } else {
        setActiveThreadId('');
      }
    } catch (err) {
      setError(errorMessageOf(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBootstrap(false);
  }, [workspace.id, experience.osMode]);

  const activeThread = useMemo(
    () => threads.find(t => t.id === activeThreadId) || null,
    [threads, activeThreadId],
  );

  useEffect(() => {
    setPlanDraft(activeThread?.activePlan || null);
    setBriefDraft(activeThread?.activeBrief || null);
    setBriefConfirmed(Boolean(activeThread?.activeBrief?.confirmedByUser));
    if (activeThread?.activeBrief && !activeThread?.activePlan) {
      setInspectorTab('brief');
    } else if (activeThread?.activePlan) {
      setInspectorTab('plan');
    }
  }, [activeThread?.id, activeThread?.updatedAt]);

  const settings = bootstrap?.settings || DEFAULT_CONCIERGE_SETTINGS;
  const aiConfigured = bootstrap?.aiConfigured ?? true;
  const dailyRequestsUsed = bootstrap?.dailyRequestsUsed ?? 0;
  const dailyRequestCap = bootstrap?.dailyRequestCap ?? settings.dailyRequestCapPerWorkspace;

  const audienceEnabled = isArtist ? settings.allowedAudiences.artist : settings.allowedAudiences.brand;
  const membershipBlocked =
    settings.requireEntitledMembership && !(bootstrap?.membershipGuidance?.hasEntitledMembership);
  const canSendTurns = settings.enabled && audienceEnabled && !membershipBlocked && aiConfigured;

  const starterPrompts = useMemo(
    () =>
      getConciergeStarterPrompts({
        isArtist,
        industryOrGenre: specialization.primaryLabel || bootstrap?.industryOrGenre,
        role: specialization.roleOrTypeLabel,
        secondarySpecializations: specialization.secondaryLabels,
      }),
    [
      isArtist,
      specialization.primaryLabel,
      specialization.roleOrTypeLabel,
      specialization.secondaryLabels,
      bootstrap?.industryOrGenre,
    ],
  );

  const productLookup = useMemo(() => {
    const map = new Map<string, CreativeProduct>();
    for (const p of publishedProducts) map.set(p.id, p);
    return map;
  }, [publishedProducts]);

  const handleSendMessage = async (overrideMessage?: string) => {
    const cleanMsg = (overrideMessage ?? promptInput).trim();
    if (!cleanMsg || sending) return;
    if (!canSendTurns) {
      setError('AI Creative Concierge cannot process requests under current settings or membership state.');
      return;
    }

    setSending(true);
    setError('');
    setNotice('');
    setSubmittedProjectBanner(null);

    try {
      const res = await runCreativeConciergeTurn({
        workspaceId: workspace.id,
        threadId: activeThreadId || undefined,
        message: cleanMsg,
      });

      if (!overrideMessage) setPromptInput('');
      setBootstrap(prev =>
        prev
          ? {
              ...prev,
              aiConfigured: res.aiConfigured,
              dailyRequestsUsed: res.dailyRequestsUsed,
              dailyRequestCap: res.dailyRequestCap,
            }
          : prev,
      );
      setThreads(prev => {
        const filtered = prev.filter(t => t.id !== res.thread.id);
        return [res.thread, ...filtered];
      });
      setActiveThreadId(res.thread.id);
      if (res.thread.activePlan) setPlanDraft(res.thread.activePlan);
      if (res.thread.activeBrief) {
        setBriefDraft(res.thread.activeBrief);
        setBriefConfirmed(Boolean(res.thread.activeBrief.confirmedByUser));
      }
      if (res.thread.lastIntent === 'brief' && res.thread.activeBrief) {
        setInspectorTab('brief');
      } else if (res.thread.activePlan) {
        setInspectorTab('plan');
      }
    } catch (err) {
      setError(errorMessageOf(err));
    } finally {
      setSending(false);
    }
  };

  const handleStartNewSession = () => {
    setActiveThreadId('');
    setPlanDraft(null);
    setBriefDraft(null);
    setBriefConfirmed(false);
    setSubmittedProjectBanner(null);
    setError('');
    setNotice('');
  };

  const handleSaveArtifacts = async (
    nextPlan: ConciergeCreativePlan | null = planDraft,
    nextBrief: ConciergeBriefDraft | null = briefDraft,
    successNote = 'Saved changes to your Concierge session.',
  ) => {
    if (!activeThread) {
      setError('Start a Concierge session first before saving a plan or brief.');
      return;
    }
    setSavingArtifacts(true);
    setError('');
    try {
      const res = await saveConciergePlanOrBriefAction({
        workspaceId: workspace.id,
        threadId: activeThread.id,
        activePlan: nextPlan,
        activeBrief: nextBrief,
      });
      setThreads(prev => prev.map(t => (t.id === res.thread.id ? res.thread : t)));
      setNotice(successNote);
    } catch (err) {
      setError(errorMessageOf(err));
    } finally {
      setSavingArtifacts(false);
    }
  };

  const handleSyncPlanItemToContent = async (item: ConciergeCreativePlanItem) => {
    if (!workspace.id || syncingItemId) return;
    setSyncingItemId(item.id);
    setError('');
    try {
      const contentRef = doc(collection(db, 'workspaces', workspace.id, 'contentItems'));
      const nowIso = new Date().toISOString();
      const mapped = mapPlanItemToStudioContentItem({
        item,
        isArtist,
        linkedReleaseId: isArtist ? releases[0]?.id || '' : '',
      });
      await setDoc(contentRef, {
        id: contentRef.id,
        workspaceId: workspace.id,
        ...mapped,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      if (planDraft && activeThread) {
        const updatedPlan: ConciergeCreativePlan = {
          ...planDraft,
          status: 'Synced',
          items: planDraft.items.map(i => (i.id === item.id ? { ...i, linkedContentItemId: contentRef.id } : i)),
          updatedAt: nowIso,
        };
        setPlanDraft(updatedPlan);
        await saveConciergePlanOrBriefAction({
          workspaceId: workspace.id,
          threadId: activeThread.id,
          activePlan: updatedPlan,
        });
      }
      setNotice(`Added "${item.title}" to your Monthly Creative Plan (${isArtist ? 'Content Engine' : 'Content Studio'}).`);
    } catch (err) {
      setError(errorMessageOf(err));
    } finally {
      setSyncingItemId('');
    }
  };

  const handleBuildBriefFromPlanItem = (item: ConciergeCreativePlanItem) => {
    const prod = item.recommendedProductId ? productLookup.get(item.recommendedProductId) : undefined;
    const draft = createBriefDraftFromPlanItem({
      item,
      workspace,
      isArtist,
      linkedProductTitle: prod?.title,
      targetDate: planDraft?.targetDate,
    });
    setBriefDraft(draft);
    setBriefConfirmed(false);
    setSubmittedProjectBanner(null);
    setInspectorTab('brief');
  };

  const handleOpenManualBrief = () => {
    const draft = briefDraft || createEmptyBriefDraft(workspace, isArtist);
    setBriefDraft(draft);
    setBriefConfirmed(Boolean(draft.confirmedByUser));
    setInspectorTab('brief');
  };

  const handleAddPlanItem = () => {
    if (!planDraft) return;
    const nextItem: ConciergeCreativePlanItem = {
      id: `plan_item_${Date.now()}`,
      title: isArtist ? 'New Release Rollout Deliverable' : 'New Brand Campaign Deliverable',
      phase: isArtist ? 'Pre-Release' : 'Launch',
      category: allowedCategories[0],
      deliverableSummary: 'Describe what needs to be produced or customized for this milestone.',
      recommendedDimensions: 'PNG / PDF',
      targetPlatform: isArtist ? 'Spotify / Instagram' : 'Instagram / Web',
      timelineWindow: 'This week',
      priority: 'Recommended',
      estimatedCredits: estimateProductionRequestCreditCost(allowedCategories[0], 1),
      includedInMembership: Boolean(bootstrap?.membershipGuidance?.hasEntitledMembership),
      completed: false,
    };
    setPlanDraft({
      ...planDraft,
      items: [...planDraft.items, nextItem],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSubmitConfirmedBrief = async () => {
    if (!briefDraft || !activeThread) {
      setError('Start a Concierge conversation and review a brief draft before submitting.');
      return;
    }
    if (!briefConfirmed) {
      setError('Confirm that you have reviewed the structured creative brief before submitting to production.');
      return;
    }
    const validation = validateConciergeBriefDraft({ brief: briefDraft, isArtist });
    if (!validation.valid) {
      setError(validation.errors[0]);
      return;
    }

    setSubmittingBrief(true);
    setError('');
    setNotice('');
    try {
      const payloadBrief: ConciergeBriefDraft = {
        ...briefDraft,
        category: validation.sanitizedCategory,
        confirmedByUser: true,
        updatedAt: new Date().toISOString(),
      };
      const res = await submitConciergeBriefToProductionAction({
        workspaceId: workspace.id,
        threadId: activeThread.id,
        brief: payloadBrief,
        confirmedByUser: true,
        isArtist,
      });
      setThreads(prev => prev.map(t => (t.id === res.thread.id ? res.thread : t)));
      setBriefDraft(res.thread.activeBrief || payloadBrief);
      setSubmittedProjectBanner({
        projectId: res.projectId,
        billingSource: res.billingSource,
        creditsCharged: res.creditsCharged,
      });
      setNotice(`Creative brief submitted to production (${res.creditsCharged} credits allocated).`);
      void loadBootstrap(true);
    } catch (err) {
      setError(errorMessageOf(err));
    } finally {
      setSubmittingBrief(false);
    }
  };

  const handleOpenInRequestDrawer = () => {
    if (!briefDraft) return;
    onOpenRequestModal({
      title: briefDraft.title,
      category: briefDraft.category,
      description: [briefDraft.objective, briefDraft.context, briefDraft.creativeDirection]
        .filter(Boolean)
        .join('\n\n'),
      requirements: [
        `Deliverable: ${briefDraft.deliverableType}`,
        briefDraft.dimensionsAndFormat ? `Specs: ${briefDraft.dimensionsAndFormat}` : '',
        briefDraft.brandIdentityNotes ? `Identity: ${briefDraft.brandIdentityNotes}` : '',
        briefDraft.requiredCopy ? `Copy: ${briefDraft.requiredCopy}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      references: briefDraft.styleReferences,
      dueDate: briefDraft.dueDate,
      intendedUse: briefDraft.objective,
      targetPlatforms: briefDraft.targetPlatforms,
      requiredDeliverables: briefDraft.deliverableType
        ? briefDraft.deliverableType.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
        : undefined,
      packagingSpec: briefDraft.dimensionsAndFormat,
      linkedProductId: briefDraft.linkedProductId,
      linkedProductTitle: briefDraft.linkedProductTitle,
      linkedReleaseId: briefDraft.linkedReleaseId,
      linkedReleaseTitle: briefDraft.linkedReleaseTitle,
    });
  };

  const briefCreditEstimate = briefDraft
    ? estimateProductionRequestCreditCost(briefDraft.category, briefDraft.deliverableCount || 1)
    : 1;

  const membership = bootstrap?.membershipGuidance;

  return (
    <div className="space-y-5">
      {/* Top Operational Bar */}
      <section className="border border-[#222] border-t-2 border-t-[#FF1E1E] bg-[#0B0B0B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#FF1E1E]">
              {isArtist ? 'Artist Creative Concierge' : 'Brand Creative Concierge'} · {workspace.name}
            </p>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
              Intelligent Creative Department
            </h2>
            <p className="text-xs text-neutral-400 max-w-2xl">
              {isArtist
                ? 'Release rollout strategy, asset discovery, Creative Department resource matching, and production-ready creative briefs grounded in your artist profile.'
                : 'Brand-aware campaign guidance, industry creative planning, eligible Creative Department resource matching, and production brief drafting.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleStartNewSession}
              className="inline-flex items-center gap-1.5 border border-[#FF1E1E] bg-[#180A0A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#FF1E1E] transition-colors"
            >
              <MessageSquarePlus size={14} />
              <span>New Session</span>
            </button>
            <button
              type="button"
              onClick={() => void loadBootstrap(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 border border-[#2B2B2B] bg-[#141414] px-3 py-2 text-xs font-medium text-neutral-300 hover:text-white disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Context & Quota Telemetry Strip */}
        <div className="border-t border-[#1A1A1A] pt-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-300">
            <span>
              Focus:{' '}
              <strong className="text-white">
                {specialization.primaryLabel || bootstrap?.industryOrGenre || (isArtist ? 'Music / Release' : 'Brand & Business')}
                {specialization.roleOrTypeLabel ? ` · ${specialization.roleOrTypeLabel}` : ''}
              </strong>
            </span>
            <span>
              Daily AI Turns: <strong className="text-white">{dailyRequestsUsed}/{dailyRequestCap}</strong>
            </span>
            {membership && (
              <span>
                Credits Left:{' '}
                <strong className="text-white">
                  {membership.creditsRemaining === null
                    ? 'Unlimited'
                    : membership.creditsRemaining + membership.extraCreditsRemaining}
                </strong>
              </span>
            )}
            {membership && (
              <span className="text-neutral-400">
                Membership: <strong className="text-white">{membership.statusLabel}</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            {threads.length > 0 && (
              <label className="inline-flex items-center gap-2 text-neutral-400">
                <span>Session:</span>
                <select
                  value={activeThreadId}
                  onChange={e => setActiveThreadId(e.target.value)}
                  className="border border-[#2A2A2A] bg-[#121212] px-2 py-1 text-[11px] text-white outline-none focus:border-[#FF1E1E] max-w-[210px]"
                >
                  <option value="">New conversation</option>
                  {threads.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.messages.length} msgs)
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              onClick={() => onNavigateSection('billing')}
              className="text-[#FF1E1E] hover:text-white underline-offset-2 hover:underline"
            >
              Membership &amp; Credits
            </button>
          </div>
        </div>
      </section>

      {/* Honest Server Configuration / Policy Notices */}
      {!loading && (!settings.enabled || !audienceEnabled) && (
        <div role="alert" className="border border-amber-700/60 bg-amber-950/25 px-4 py-3 text-xs text-amber-200 flex items-center gap-3">
          <Lock size={15} className="shrink-0 text-amber-400" />
          <span>
            {!settings.enabled
              ? 'AI Creative Concierge is currently paused by KeedoHub administrators. Existing plans and Creative Department resources remain accessible.'
              : `AI Creative Concierge is currently paused for ${isArtist ? 'Artist' : 'Brand'} workspaces.`}
          </span>
        </div>
      )}

      {!loading && settings.enabled && audienceEnabled && !aiConfigured && (
        <div role="alert" className="border border-red-800/60 bg-red-950/30 px-4 py-3 text-xs text-red-200 flex items-start gap-3">
          <AlertTriangle size={15} className="shrink-0 text-[#FF1E1E] mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-white">AI inference service is not configured on this server.</p>
            <p className="text-red-200/80">
              GEMINI_API_KEY is missing in the Cloud Functions runtime environment. Live AI responses remain disabled until configured, while manual brief editing and Creative Department remain available.
            </p>
          </div>
        </div>
      )}

      {!loading && membershipBlocked && (
        <div className="border border-amber-700/60 bg-amber-950/20 px-4 py-3 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-400 shrink-0" />
            An active Creative Department membership is currently required to use AI Creative Concierge.
          </span>
          <button
            type="button"
            onClick={() => onNavigateSection('billing')}
            className="border border-[#FF1E1E] bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
          >
            View Membership Plans
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="border border-red-800/70 bg-red-950/35 px-4 py-3 text-xs text-red-200 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="underline shrink-0">Dismiss</button>
        </div>
      )}

      {notice && (
        <div role="status" className="border border-emerald-800/70 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span>{notice}</span>
          </span>
          <button type="button" onClick={() => setNotice('')} className="underline shrink-0">Dismiss</button>
        </div>
      )}

      {submittedProjectBanner && (
        <div className="border border-emerald-700/70 bg-[#0D1611] px-4 py-3 text-xs text-emerald-100 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="font-semibold text-white">Production request created from Concierge brief</p>
            <p className="font-mono text-[11px] text-emerald-300 tabular-nums">
              Project ID: {submittedProjectBanner.projectId} · Source: {submittedProjectBanner.billingSource} · {submittedProjectBanner.creditsCharged} credits allocated
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSection('requests')}
              className="border border-emerald-500/50 bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900/50"
            >
              View Creative Requests
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('projects')}
              className="border border-[#2A2A2A] bg-[#141414] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:text-white"
            >
              Active Projects
            </button>
          </div>
        </div>
      )}

      {/* Main Split Concierge Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.15fr)_minmax(380px,0.95fr)] gap-5 items-start">
        {/* LEFT COLUMN: Conversation & Discovery */}
        <section className="border border-[#222] bg-[#0C0C0C] flex flex-col min-h-[540px]">
          <div className="border-b border-[#1A1A1A] px-4 py-3 flex items-center justify-between gap-3 bg-[#101010]">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles size={14} className="text-[#FF1E1E] shrink-0" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-white truncate">
                {activeThread ? activeThread.title : 'Creative Discovery & Planning Desk'}
              </h3>
            </div>
            {activeThread && (
              <span className="font-mono text-[10px] text-neutral-500 tabular-nums shrink-0">
                {activeThread.messages.length}/{settings.maxMessagesPerThread} turns
              </span>
            )}
          </div>

          <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[620px]">
            {loading ? (
              <div className="py-12 text-center text-xs text-neutral-500">Loading your Creative Concierge workspace…</div>
            ) : !activeThread || activeThread.messages.length === 0 ? (
              <div className="space-y-4 py-2">
                <div className="border border-[#1E1E1E] bg-[#111] p-4 space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E1E]">
                    Context Loaded · {workspace.name}
                  </p>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    {isArtist
                      ? 'Your Concierge sees your artist profile, upcoming releases, planned content, Creative Department eligibility, and remaining production credits. Tell me what you are releasing or pick a goal below.'
                      : 'Your Concierge sees your brand identity tokens, business category, active projects, eligible Creative Department packs, and membership allowance. Tell me what you need to launch or pick a scenario below.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                    Guided Discovery Starters
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {starterPrompts.map(sp => (
                      <button
                        key={sp.id}
                        type="button"
                        disabled={!canSendTurns || sending}
                        onClick={() => void handleSendMessage(sp.prompt)}
                        className="border border-[#242424] bg-[#121212] p-2.5 sm:p-3 text-left hover:border-[#FF1E1E] transition-colors disabled:opacity-50"
                      >
                        <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-[#FF1E1E] truncate">
                          {sp.intentHint}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-white line-clamp-2">{sp.label}</p>
                        <p className="mt-1 hidden sm:line-clamp-2 text-[11px] text-neutral-400">{sp.prompt}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              activeThread.messages.map(msg => (
                <div
                  key={msg.id}
                  className={`border p-3.5 space-y-3 ${
                    msg.role === 'user'
                      ? 'border-[#2D1616] bg-[#140B0B] ml-4 sm:ml-8'
                      : 'border-[#202020] bg-[#111111] mr-2 sm:mr-6'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider">
                    <span className={msg.role === 'user' ? 'text-neutral-300' : 'text-[#FF1E1E]'}>
                      {msg.role === 'user' ? clientProfile?.displayName || 'Workspace' : 'KeedoHub Creative Concierge'}
                    </span>
                    <span className="text-neutral-500 tabular-nums">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-xs sm:text-[13px] text-neutral-200 whitespace-pre-line leading-relaxed">
                    {msg.content}
                  </p>

                  {/* Recommended Eligible Creative Department Resources */}
                  {msg.recommendedResources && msg.recommendedResources.length > 0 && (
                    <div className="border-t border-[#1E1E1E] pt-3 space-y-2">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                        Verified Creative Department Matches
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {msg.recommendedResources.map(res => {
                          const realProduct = productLookup.get(res.productId);
                          const thumbUrl = res.previewImageUrl || realProduct?.previewImageUrl;
                          return (
                            <div
                              key={res.productId}
                              className="border border-[#242424] bg-[#0B0B0B] p-2.5 flex gap-2.5 items-start"
                            >
                              {thumbUrl ? (
                                <img
                                  src={thumbUrl}
                                  alt={res.title}
                                  className="h-12 w-12 object-cover border border-[#222] shrink-0"
                                />
                              ) : (
                                <div className="h-12 w-12 border border-[#222] bg-[#141414] flex items-center justify-center shrink-0">
                                  <Package size={16} className="text-neutral-500" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="text-xs font-semibold text-white truncate">{res.title}</p>
                                <p className="font-mono text-[10px] text-neutral-400 truncate">
                                  {res.category} · {res.accessLabel}
                                </p>
                                <p className="text-[11px] text-neutral-300 line-clamp-2">{res.reason}</p>
                                <button
                                  type="button"
                                  onClick={() => onOpenCreativeHubProduct(res.productId)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF1E1E] hover:text-white pt-0.5"
                                >
                                  <span>Open in Creative Department</span>
                                  <ExternalLink size={11} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Interactive Follow-Up Discovery Prompts */}
                  {msg.followUpQuestions && msg.followUpQuestions.length > 0 && (
                    <div className="border-t border-[#1E1E1E] pt-2.5 space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                        Quick Follow-Up
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.followUpQuestions.map((q, idx) => (
                          <button
                            key={idx}
                            type="button"
                            disabled={!canSendTurns || sending}
                            onClick={() => void handleSendMessage(q)}
                            className="border border-[#2A2A2A] bg-[#161616] px-2.5 py-1 text-[11px] text-neutral-200 hover:border-[#FF1E1E] hover:text-white text-left disabled:opacity-50"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Prompt Composer */}
          <form
            onSubmit={e => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="border-t border-[#1A1A1A] bg-[#090909] p-3.5 space-y-2"
          >
            <textarea
              value={promptInput}
              onChange={e => setPromptInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSendMessage();
                }
              }}
              rows={3}
              maxLength={4000}
              disabled={!canSendTurns || sending}
              placeholder={
                isArtist
                  ? 'Describe your upcoming single/EP/album, goal, deadline, or ask what visual assets you are missing…'
                  : 'Describe your product launch, menu/catalogue refresh, seasonal promo, or ask what brand creative you need…'
              }
              className="w-full border border-[#262626] bg-[#111] px-3 py-2.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-[#FF1E1E] resize-none disabled:opacity-50"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono text-neutral-500 tabular-nums">
                {promptInput.length}/4000 · Enter to send, Shift+Enter for new line
              </span>
              <div className="flex items-center gap-2">
                {!briefDraft && (
                  <button
                    type="button"
                    onClick={handleOpenManualBrief}
                    className="border border-[#282828] bg-[#141414] px-2.5 py-1.5 text-[11px] text-neutral-300 hover:text-white"
                  >
                    Draft Brief Manually
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!canSendTurns || sending || !promptInput.trim()}
                  className="inline-flex items-center gap-1.5 bg-[#FF1E1E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-45"
                >
                  <Send size={13} />
                  <span>{sending ? 'Thinking…' : 'Ask Concierge'}</span>
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* RIGHT COLUMN: Editable Plan, Structured Brief Builder & Membership Intelligence */}
        <aside className="border border-[#222] border-t-2 border-t-[#FF1E1E] bg-[#0B0B0B] flex flex-col">
          <div className="border-b border-[#1A1A1A] bg-[#101010] px-2 pt-2 flex items-center gap-1" role="tablist">
            {(
              [
                { id: 'plan' as const, label: `Creative Plan${planDraft ? ` (${planDraft.items.length})` : ''}`, icon: ClipboardList },
                { id: 'brief' as const, label: 'Brief Builder', icon: FileText },
                { id: 'membership' as const, label: 'Credits & Gaps', icon: CreditCard },
              ]
            ).map(tab => {
              const Icon = tab.icon;
              const isActive = inspectorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setInspectorTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#FF1E1E] bg-[#161616] text-white'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  <Icon size={13} className={isActive ? 'text-[#FF1E1E]' : 'text-neutral-500'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-4">
            {/* TAB 1: EDITABLE CREATIVE PLAN */}
            {inspectorTab === 'plan' && (
              <>
                {!planDraft ? (
                  <div className="border border-dashed border-[#2A2A2A] p-6 text-center space-y-2.5">
                    <ClipboardList size={22} className="mx-auto text-neutral-600" />
                    <p className="text-xs font-semibold text-white">No Creative Plan Generated Yet</p>
                    <p className="text-xs text-neutral-400">
                      Ask the Concierge to plan a release, launch, or campaign to generate an editable checklist of deliverables, timelines, and Creative Department matches.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2 border-b border-[#1A1A1A] pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <input
                          type="text"
                          value={planDraft.title}
                          onChange={e => setPlanDraft({ ...planDraft, title: e.target.value })}
                          className="w-full border border-transparent bg-transparent text-sm font-bold text-white focus:border-[#2C2C2C] focus:bg-[#121212] px-1.5 py-1 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveArtifacts(planDraft, briefDraft, 'Creative plan saved.')}
                          disabled={savingArtifacts || !activeThread}
                          className="border border-[#2C2C2C] bg-[#141414] px-2.5 py-1 text-[11px] font-semibold text-white hover:border-[#FF1E1E] shrink-0 disabled:opacity-50"
                        >
                          {savingArtifacts ? 'Saving…' : 'Save Plan'}
                        </button>
                      </div>
                      <p className="text-xs text-neutral-400 px-1.5">{planDraft.summary}</p>
                      <div className="flex flex-wrap items-center gap-3 px-1.5 pt-1 text-[11px] font-mono text-neutral-400">
                        <label className="inline-flex items-center gap-1.5">
                          <Calendar size={12} />
                          <span>Target Date:</span>
                          <input
                            type="date"
                            value={planDraft.targetDate || ''}
                            onChange={e => setPlanDraft({ ...planDraft, targetDate: e.target.value })}
                            className="border border-[#262626] bg-[#121212] px-2 py-0.5 text-[11px] text-white"
                          />
                        </label>
                        <span>Status: <strong className="text-white">{planDraft.status}</strong></span>
                      </div>
                    </div>

                    {planDraft.missingGaps.length > 0 && (
                      <div className="border border-amber-800/50 bg-amber-950/15 p-3 space-y-1.5">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                          Detected Workspace Gaps
                        </p>
                        <ul className="space-y-1 text-xs text-amber-100/90">
                          {planDraft.missingGaps.map((gap, i) => (
                            <li key={i}>· {gap}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                          Deliverable Roadmap ({planDraft.items.length})
                        </p>
                        <button
                          type="button"
                          onClick={handleAddPlanItem}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FF1E1E] hover:text-white"
                        >
                          <Plus size={12} />
                          Add Item
                        </button>
                      </div>

                      <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                        {planDraft.items.map((item, idx) => {
                          const linkedProd = item.recommendedProductId
                            ? productLookup.get(item.recommendedProductId)
                            : undefined;
                          return (
                            <div key={item.id} className="border border-[#222] bg-[#111] p-3 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0 flex-1">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(item.completed)}
                                    onChange={e => {
                                      const next = [...planDraft.items];
                                      next[idx] = { ...item, completed: e.target.checked };
                                      setPlanDraft({ ...planDraft, items: next });
                                    }}
                                    className="mt-1 accent-[#FF1E1E]"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <input
                                      type="text"
                                      value={item.title}
                                      onChange={e => {
                                        const next = [...planDraft.items];
                                        next[idx] = { ...item, title: e.target.value };
                                        setPlanDraft({ ...planDraft, items: next });
                                      }}
                                      className={`w-full bg-transparent text-xs font-bold outline-none ${
                                        item.completed ? 'line-through text-neutral-500' : 'text-white'
                                      }`}
                                    />
                                    <p className="font-mono text-[10px] text-neutral-400 tabular-nums mt-0.5">
                                      {item.phase} · {item.timelineWindow} · {item.priority} · {item.estimatedCredits} credits
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPlanDraft({
                                      ...planDraft,
                                      items: planDraft.items.filter(p => p.id !== item.id),
                                    });
                                  }}
                                  className="text-neutral-500 hover:text-red-400 p-1"
                                  aria-label={`Remove ${item.title}`}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>

                              <textarea
                                value={item.deliverableSummary}
                                onChange={e => {
                                  const next = [...planDraft.items];
                                  next[idx] = { ...item, deliverableSummary: e.target.value };
                                  setPlanDraft({ ...planDraft, items: next });
                                }}
                                rows={2}
                                className="w-full border border-[#1E1E1E] bg-[#0B0B0B] px-2 py-1.5 text-[11px] text-neutral-300 outline-none focus:border-[#FF1E1E]"
                              />

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleBuildBriefFromPlanItem(item)}
                                    className="border border-[#FF1E1E]/60 bg-[#1B0C0C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#FF1E1E]"
                                  >
                                    Generate Brief
                                  </button>
                                  <button
                                    type="button"
                                    disabled={syncingItemId === item.id || Boolean(item.linkedContentItemId)}
                                    onClick={() => void handleSyncPlanItemToContent(item)}
                                    className="border border-[#2A2A2A] bg-[#161616] px-2.5 py-1 text-[11px] text-neutral-200 hover:border-white disabled:opacity-60 inline-flex items-center gap-1"
                                  >
                                    <Layers size={11} />
                                    <span>
                                      {item.linkedContentItemId
                                        ? 'Added to Monthly Plan'
                                        : syncingItemId === item.id
                                          ? 'Adding…'
                                          : 'Add to Monthly Plan'}
                                    </span>
                                  </button>
                                </div>

                                {linkedProd && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenCreativeHubProduct(linkedProd.id)}
                                    className="text-[11px] text-red-300 hover:text-white inline-flex items-center gap-1"
                                  >
                                    <Package size={11} />
                                    <span>{linkedProd.title}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: EDITABLE CREATIVE BRIEF + EXPLICIT CONFIRMATION */}
            {inspectorTab === 'brief' && (
              <>
                {!briefDraft ? (
                  <div className="border border-dashed border-[#2A2A2A] p-6 text-center space-y-3">
                    <FileText size={22} className="mx-auto text-neutral-600" />
                    <p className="text-xs font-semibold text-white">Structured Creative Brief Builder</p>
                    <p className="text-xs text-neutral-400">
                      Ask the Concierge to draft a brief for you, click “Generate Brief” on any plan item, or start an editable template directly.
                    </p>
                    <button
                      type="button"
                      onClick={handleOpenManualBrief}
                      className="border border-[#2C2C2C] bg-[#141414] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#FF1E1E]"
                    >
                      Create Editable Brief Draft
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 border-b border-[#1A1A1A] pb-2.5">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E1E]">
                          Review &amp; Confirm Before Submission
                        </p>
                        <p className="text-xs text-neutral-400">
                          Nothing is submitted or billed until you tick confirmation below.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!activeThread || savingArtifacts}
                        onClick={() => void handleSaveArtifacts(planDraft, briefDraft, 'Brief draft saved.')}
                        className="border border-[#2B2B2B] bg-[#141414] px-2.5 py-1 text-[11px] text-neutral-200 hover:text-white disabled:opacity-50 shrink-0"
                      >
                        Save Draft
                      </button>
                    </div>

                    <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1 text-xs">
                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] uppercase text-neutral-400">Project Title</span>
                        <input
                          type="text"
                          value={briefDraft.title}
                          onChange={e => setBriefDraft({ ...briefDraft, title: e.target.value })}
                          className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                        />
                      </label>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase text-neutral-400">Production Category</span>
                          <select
                            value={allowedCategories.includes(briefDraft.category) ? briefDraft.category : allowedCategories[0]}
                            onChange={e => setBriefDraft({ ...briefDraft, category: e.target.value })}
                            className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                          >
                            {allowedCategories.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase text-neutral-400">Target Delivery Date</span>
                          <input
                            type="date"
                            value={briefDraft.dueDate}
                            onChange={e => setBriefDraft({ ...briefDraft, dueDate: e.target.value })}
                            className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase text-neutral-400">Deliverable Type</span>
                          <input
                            type="text"
                            value={briefDraft.deliverableType}
                            onChange={e => setBriefDraft({ ...briefDraft, deliverableType: e.target.value })}
                            className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase text-neutral-400">Deliverable Count (1–10)</span>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={briefDraft.deliverableCount}
                            onChange={e =>
                              setBriefDraft({
                                ...briefDraft,
                                deliverableCount: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                              })
                            }
                            className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white font-mono tabular-nums outline-none focus:border-[#FF1E1E]"
                          />
                        </label>
                      </div>

                      {isArtist && releases.length > 0 && (
                        <label className="block space-y-1">
                          <span className="font-mono text-[10px] uppercase text-neutral-400">Link to Release</span>
                          <select
                            value={briefDraft.linkedReleaseId || ''}
                            onChange={e => {
                              const rel = releases.find(r => r.id === e.target.value);
                              setBriefDraft({
                                ...briefDraft,
                                linkedReleaseId: rel?.id || '',
                                linkedReleaseTitle: rel?.title || '',
                              });
                            }}
                            className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                          >
                            <option value="">General artist request</option>
                            {releases.map(r => (
                              <option key={r.id} value={r.id}>
                                {r.title} ({r.type})
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] uppercase text-neutral-400">Objective / Goal</span>
                        <textarea
                          rows={2}
                          value={briefDraft.objective}
                          onChange={e => setBriefDraft({ ...briefDraft, objective: e.target.value })}
                          className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] uppercase text-neutral-400">Creative Direction</span>
                        <textarea
                          rows={2}
                          value={briefDraft.creativeDirection}
                          onChange={e => setBriefDraft({ ...briefDraft, creativeDirection: e.target.value })}
                          className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] uppercase text-neutral-400">Formats, Dimensions &amp; Channels</span>
                        <input
                          type="text"
                          value={briefDraft.dimensionsAndFormat}
                          onChange={e => setBriefDraft({ ...briefDraft, dimensionsAndFormat: e.target.value })}
                          className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] uppercase text-neutral-400">Required Copy / Text</span>
                        <textarea
                          rows={2}
                          value={briefDraft.requiredCopy}
                          onChange={e => setBriefDraft({ ...briefDraft, requiredCopy: e.target.value })}
                          placeholder="Exact headline, artist credits, dates, prices, or call-to-action text…"
                          className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-[#FF1E1E]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="font-mono text-[10px] uppercase text-neutral-400">Brand Identity Notes &amp; References</span>
                        <textarea
                          rows={2}
                          value={briefDraft.brandIdentityNotes}
                          onChange={e => setBriefDraft({ ...briefDraft, brandIdentityNotes: e.target.value })}
                          className="w-full border border-[#262626] bg-[#111] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#FF1E1E]"
                        />
                      </label>
                    </div>

                    {/* Allowance & Credit Check Box */}
                    <div className="border border-[#242424] bg-[#111] p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between font-mono tabular-nums">
                        <span className="text-neutral-400">Estimated Production Allocation:</span>
                        <strong className="text-white">{briefCreditEstimate} credits</strong>
                      </div>
                      <p className="text-[11px] text-neutral-300">
                        {membership?.guidanceSummary || 'Checking workspace allowance…'}
                      </p>
                      {membership?.recommendedAction === 'buy_extra_request' ||
                      membership?.recommendedAction === 'subscribe_or_upgrade' ? (
                        <button
                          type="button"
                          onClick={() => onNavigateSection('billing')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF1E1E] hover:text-white pt-0.5"
                        >
                          <span>
                            {membership.extraRequestPriceFormatted
                              ? `Add Extra Request (${membership.extraRequestPriceFormatted}) or Upgrade Plan`
                              : 'Manage Membership & Extra Credits'}
                          </span>
                          <ArrowRight size={12} />
                        </button>
                      ) : null}
                    </div>

                    {/* Explicit User Confirmation Gate */}
                    <label className="flex items-start gap-2.5 border border-[#2A2A2A] bg-[#121212] p-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={briefConfirmed}
                        onChange={e => setBriefConfirmed(e.target.checked)}
                        className="mt-0.5 accent-[#FF1E1E]"
                      />
                      <span className="text-xs text-neutral-200 leading-snug">
                        I have reviewed and confirmed all brief details above and authorize submitting this request into KeedoHub Production Review.
                      </span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!briefConfirmed || submittingBrief || !activeThread}
                        onClick={() => void handleSubmitConfirmedBrief()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#FF1E1E] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-45"
                      >
                        <ShieldCheck size={14} />
                        <span>
                          {submittingBrief
                            ? 'Submitting to Production…'
                            : 'Confirm & Submit Creative Request'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenInRequestDrawer}
                        className="border border-[#2C2C2C] bg-[#141414] px-3 py-2.5 text-xs font-medium text-neutral-200 hover:border-white"
                      >
                        Attach Files / Drawer
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 3: MEMBERSHIP OPTIMIZATION & ALLOWANCES */}
            {inspectorTab === 'membership' && (
              <div className="space-y-4 text-xs">
                <div className="border border-[#242424] bg-[#111] p-4 space-y-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#FF1E1E]">
                    Creative Department Standing
                  </p>
                  <p className="text-sm font-bold text-white">
                    {membership?.statusLabel || workspace.activeSubscriptionStatus || 'Standard Quote'}
                  </p>
                  <p className="text-neutral-300 leading-relaxed">
                    {membership?.guidanceSummary ||
                      'Review your Creative Department membership allowance and production credits.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 pt-2 font-mono tabular-nums">
                    <div className="border border-[#1E1E1E] bg-[#0B0B0B] p-2.5">
                      <p className="text-[10px] uppercase text-neutral-500">Monthly Requests</p>
                      <p className="mt-1 text-sm font-bold text-white">
                        {membership?.requestsRemaining === null
                          ? 'Unlimited'
                          : `${(membership?.requestsRemaining ?? 0) + (membership?.extraRequestsRemaining ?? 0)} left`}
                      </p>
                    </div>
                    <div className="border border-[#1E1E1E] bg-[#0B0B0B] p-2.5">
                      <p className="text-[10px] uppercase text-neutral-500">Production Credits</p>
                      <p className="mt-1 text-sm font-bold text-white">
                        {membership?.creditsRemaining === null
                          ? 'Unlimited'
                          : `${(membership?.creditsRemaining ?? 0) + (membership?.extraCreditsRemaining ?? 0)} left`}
                      </p>
                    </div>
                  </div>
                </div>

                {planDraft && planDraft.nextSteps.length > 0 && (
                  <div className="border border-[#222] bg-[#111] p-4 space-y-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                      Recommended Next Moves
                    </p>
                    <ul className="space-y-1.5 text-neutral-300">
                      {planDraft.nextSteps.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check size={12} className="text-[#FF1E1E] mt-0.5 shrink-0" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateSection('billing')}
                    className="flex-1 bg-[#FF1E1E] px-3 py-2 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    Manage Membership &amp; Add-Ons
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('creative-hub')}
                    className="border border-[#2B2B2B] bg-[#141414] px-3 py-2 text-xs font-medium text-white hover:border-[#FF1E1E]"
                  >
                    Browse Creative Department
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CreativeConcierge;
