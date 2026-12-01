/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — AI-Powered Creative Concierge Client Library & Pure Helpers
 */

import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import { formatDynamicRequestBrief, getRequestCategoriesForExperience } from './clientOS';
import {
  getWorkspaceSpecializationSummary,
  isGospelOrWorshipArtist,
  normalizeBrandIndustryVertical,
} from './industryTaxonomy';
import { isValidCalendarDate } from './productionCategories';
import {
  computeCreativeDepartmentUsageSummary,
  estimateProductionRequestCreditCost,
} from './subscriptions';
import type {
  ConciergeBriefDraft,
  ConciergeClientBootstrap,
  ConciergeCreativePlan,
  ConciergeCreativePlanItem,
  ConciergeSettings,
  ConciergeTelemetryOverview,
  ConciergeThread,
  Workspace,
} from '../types';

export interface ConciergeStarterPrompt {
  id: string;
  label: string;
  prompt: string;
  intentHint: string;
}

export const DEFAULT_CONCIERGE_SETTINGS: ConciergeSettings = {
  enabled: true,
  capabilities: {
    creativeDiscovery: true,
    campaignPlanning: true,
    briefGeneration: true,
    resourceRecommendations: true,
    membershipGuidance: true,
  },
  rateLimitPerMinute: 6,
  dailyRequestCapPerWorkspace: 40,
  maxMessagesPerThread: 60,
  allowedAudiences: {
    artist: true,
    brand: true,
  },
  requireEntitledMembership: false,
};

export function getConciergeStarterPrompts(params: {
  isArtist: boolean;
  industryOrGenre?: string;
  role?: string;
  secondarySpecializations?: string[];
}): ConciergeStarterPrompt[] {
  const rawSpec = (params.industryOrGenre || '').trim();
  const roleText = (params.role || '').trim();

  if (params.isArtist) {
    const isGospel = isGospelOrWorshipArtist({
      genre: rawSpec,
      secondaryGenres: params.secondarySpecializations,
      primaryRole: roleText,
    });

    if (isGospel) {
      return [
        {
          id: 'artist-gospel-single',
          label: 'Plan a worship single or live recording',
          intentHint: 'Gospel / Worship Rollout',
          prompt:
            'I am preparing a Gospel / Worship release or live ministration session. Review what visual assets are missing in my workspace, recommend eligible Creative Department resources, and map a pre-release to post-release plan.',
        },
        {
          id: 'artist-gospel-night',
          label: 'Promote a worship night or ministry tour',
          intentHint: 'Event & Flyer Suite',
          prompt:
            'Help me plan flyers, 16:9 sanctuary screen projection visuals, countdown cards, and social reels for an upcoming worship night or ministry gathering.',
        },
        {
          id: 'artist-gospel-cover',
          label: 'Draft a worship cover & lyric card brief',
          intentHint: 'Structured Brief',
          prompt:
            'Draft a production-ready creative brief for 3000x3000 worship cover artwork, YouTube thumbnail, and scripture/lyric social cards aligned with my ministry visual identity.',
        },
        {
          id: 'artist-gaps-check',
          label: 'Audit what my artist workspace is missing',
          intentHint: 'Creative Audit',
          prompt:
            'Review my artist profile, existing releases, planned content, and active Creative Department credits, and tell me what creative work I should prioritize next.',
        },
      ];
    }

    const genreLabel = rawSpec || 'music';
    return [
      {
        id: 'artist-single-2w',
        label: 'Releasing a song in 2 weeks',
        intentHint: 'Release Timeline & Assets',
        prompt: `I am releasing a new ${genreLabel} single in two weeks. Tell me what creative assets are missing in my workspace, recommend eligible Creative Department resources, and build a pre-release to post-release plan.`,
      },
      {
        id: 'artist-ep-rollout',
        label: 'Plan an EP or album rollout',
        intentHint: 'Campaign Planning',
        prompt: `Help me plan a complete visual rollout for my upcoming ${genreLabel} project—covering cover art, Spotify Canvas, lyric cards, countdowns, and press kit deliverables.`,
      },
      {
        id: 'artist-brief-cover',
        label: 'Generate a cover art & DSP brief',
        intentHint: 'Structured Brief',
        prompt:
          'Draft a production-ready creative brief for my next release cover artwork and streaming platform headers using my artist identity and remaining membership credits.',
      },
      {
        id: 'artist-gaps-check',
        label: 'Audit what my artist workspace is missing',
        intentHint: 'Creative Audit',
        prompt:
          'Review my artist profile, existing releases, projects, and active Creative Department credits, and tell me what creative work I should prioritize next.',
      },
    ];
  }

  const normalizedVertical = rawSpec ? normalizeBrandIndustryVertical(rawSpec) : 'Other';

  const verticalLaunchPromptMap: Record<
    string,
    { label: string; hint: string; prompt: string; secondaryLabel: string; secondaryPrompt: string }
  > = {
    'Churches & Ministries': {
      label: 'Plan Sunday sermon series & church flyers',
      hint: 'Church & Ministry Kit',
      prompt:
        'We are a church / ministry organization. Recommend what sermon series artwork, 16:9 sanctuary screen graphics, Sunday service flyers, and livestream thumbnails we need, and match eligible Creative Department packs.',
      secondaryLabel: 'Promote a revival, conference, or outreach',
      secondaryPrompt:
        'Build a creative rollout plan for an upcoming church conference, revival, or community outreach—including main flyers, guest minister cards, countdowns, and digital banners.',
    },
    'Food & Restaurants': {
      label: 'Refresh our dining menu & promo flyers',
      hint: 'Hospitality & Menus',
      prompt:
        'We run a food & restaurant brand. What dine-in/QR menus, chef special posters, takeaway packaging, and weekend social visuals should we prioritize, and which Creative Department packs fit us?',
      secondaryLabel: 'Plan a seasonal menu or branch promo',
      secondaryPrompt:
        'Plan a promotional campaign for a new menu launch or seasonal dining offer mapped against our Creative Department membership allowance.',
    },
    Fashion: {
      label: 'Launch a seasonal fashion collection',
      hint: 'Lookbook & Drop Kit',
      prompt:
        'Help me plan a creative rollout for a fashion collection drop—covering lookbook visuals, garment hangtag/packaging specs, 4:5 editorial carousels, and launch countdowns.',
      secondaryLabel: 'Plan a capsule drop or pop-up showcase',
      secondaryPrompt:
        'Plan our upcoming collection teaser sequence, retail pop-up flyers, and brand identity refresh aligned with our remaining production credits.',
    },
    Beauty: {
      label: 'Upgrade treatment menus & product packaging',
      hint: 'Beauty & Skincare',
      prompt:
        'Help us plan cohesive beauty brand collateral—covering skincare packaging, salon treatment price lists, booking cards, and social testimonial frames.',
      secondaryLabel: 'Promote a skincare drop or salon offer',
      secondaryPrompt:
        'Plan a high-converting beauty campaign this month with launch reels, rate cards, and promotional flyers.',
    },
    'Real Estate': {
      label: 'Promote a new property or development',
      hint: 'Property Marketing',
      prompt:
        'We want to market real estate listings professionally. Build a creative plan covering property brochures, Just Listed / Open House kits, floorplan sheets, and investor decks.',
      secondaryLabel: 'Upgrade developer pitch deck & site signage',
      secondaryPrompt:
        'Recommend Creative Department packs and custom production briefs for architectural pitch decks, neighborhood guides, and site banners.',
    },
    'Retail & E-commerce': {
      label: 'Launch a product catalogue & flash sale',
      hint: 'Retail & E-Commerce',
      prompt:
        'We want to refresh our retail product catalogue, unboxing inserts, storefront banners, and paid social ad creatives. Which Creative Department resources and requests should we prioritize?',
      secondaryLabel: 'Plan a seasonal sale or bundle campaign',
      secondaryPrompt:
        'Build a multi-channel seasonal promo kit with Instagram story frames, web banners, and discount flyers using our membership credits.',
    },
    Entertainment: {
      label: 'Promote a show, festival, or media launch',
      hint: 'Entertainment Campaign',
      prompt:
        'Help us build key art posters, lineup reveal graphics, ticket tier stories, and stage screens for an upcoming entertainment event or media release.',
      secondaryLabel: 'Plan a multi-week event rollout',
      secondaryPrompt:
        'Create a week-by-week promotional schedule covering teaser posters, artist/host spotlights, and venue visuals.',
    },
    'Events & Hospitality': {
      label: 'Brand a conference, gala, or hospitality venue',
      hint: 'Events & Hospitality',
      prompt:
        'We need cohesive creative for an event or hospitality brand—including VIP invites, speaker announcement cards, stage backdrops, and welcome dossiers.',
      secondaryLabel: 'Plan guest comms & venue collateral',
      secondaryPrompt:
        'Map out digital schedules, sponsor recognition slides, and directional print collateral for our upcoming event.',
    },
    'Corporate & Professional Services': {
      label: 'Upgrade company profile & client proposals',
      hint: 'Corporate Collateral',
      prompt:
        'Assess our brand identity guidelines, company profile, commercial proposal templates, business cards, and presentation decks to recommend our highest-impact creative priorities.',
      secondaryLabel: 'Draft an executive capability deck brief',
      secondaryPrompt:
        'Help me build a production-ready brief for an executive pitch deck, letterhead system, and client-facing brochure.',
    },
    'Technology & Startups': {
      label: 'Build an investor pitch deck & product launch kit',
      hint: 'Startup & SaaS',
      prompt:
        'We are a technology / startup brand. Recommend what seed/Series pitch decks, SaaS launch carousels, dark UI showcase cards, and identity assets we should build next.',
      secondaryLabel: 'Plan a feature release or Product Hunt push',
      secondaryPrompt:
        'Plan launch visuals, LinkedIn announcement decks, and social explainer cards mapped against our production credits.',
    },
    Education: {
      label: 'Plan an admissions campaign & prospectus',
      hint: 'Education & Academy',
      prompt:
        'We run an educational institution / academy. What enrollment flyers, academic prospectuses, course curriculum PDFs, and student certificates should we prioritize?',
      secondaryLabel: 'Promote a new cohort or workshop series',
      secondaryPrompt:
        'Create a creative campaign plan for upcoming cohort admissions, open days, and faculty spotlight visuals.',
    },
    'Wellness & Lifestyle': {
      label: 'Refresh studio timetables & retreat collateral',
      hint: 'Wellness & Lifestyle',
      prompt:
        'Help us plan calm, cohesive wellness brand visuals—including weekly class schedules, membership passes, retreat flyers, and packaging.',
      secondaryLabel: 'Plan a seasonal wellness challenge or workshop',
      secondaryPrompt:
        'Outline social templates, studio posters, and welcome kits for our next wellness program.',
    },
    'NGOs & Community': {
      label: 'Create an impact report & donor pitch deck',
      hint: 'NGO & Impact',
      prompt:
        'We are a nonprofit / community organization. Recommend what annual impact reports, donor pitch decks, outreach flyers, and campaign storytelling kits we should prioritize.',
      secondaryLabel: 'Plan a community outreach or fundraising drive',
      secondaryPrompt:
        'Build a multi-phase campaign plan for donor awareness, volunteer recruitment flyers, and social impact carousels.',
    },
  };

  const verticalCfg = verticalLaunchPromptMap[normalizedVertical];

  return [
    {
      id: 'brand-new-launch',
      label: verticalCfg?.label || 'Launch a new product or business',
      intentHint: verticalCfg?.hint || 'Needs Discovery',
      prompt:
        verticalCfg?.prompt ||
        'Tell me what core creative identity assets, business documents, and promotional visuals our brand should prioritize next based on our current workspace.',
    },
    {
      id: 'brand-promo-campaign',
      label: verticalCfg?.secondaryLabel || 'Plan a promotional sale or campaign',
      intentHint: 'Campaign Plan',
      prompt:
        verticalCfg?.secondaryPrompt ||
        'We want to run a high-converting promotional campaign this month. Recommend what social ads, flyers, and campaign assets to create and map them against our membership allowance.',
    },
    {
      id: 'brand-brief-draft',
      label: 'Draft a structured creative brief',
      intentHint: 'Brief Builder',
      prompt:
        'Help me turn our next brand deliverable into a complete production-ready creative brief with dimensions, target channels, brand palette notes, and turnaround alignment.',
    },
    {
      id: 'brand-corporate-docs',
      label: 'Audit workspace assets & Creative Department fits',
      intentHint: 'Creative Audit',
      prompt:
        'Review our brand profile, existing assets, projects, and active Creative Department credits, and recommend the highest-impact Creative Department packs or custom production requests.',
    },
  ];
}

export function validateConciergeBriefDraft(params: {
  brief: ConciergeBriefDraft;
  isArtist: boolean;
}): { valid: boolean; errors: string[]; sanitizedCategory: string } {
  const { brief, isArtist } = params;
  const errors: string[] = [];

  if (!brief.title || !brief.title.trim()) {
    errors.push('Brief title is required.');
  } else if (brief.title.trim().length > 160) {
    errors.push('Brief title must be 160 characters or fewer.');
  }

  if (!brief.objective || !brief.objective.trim()) {
    errors.push('Creative objective is required.');
  }

  if (!brief.deliverableType || !brief.deliverableType.trim()) {
    errors.push('Specify at least one deliverable type.');
  }

  if (brief.dueDate && !isValidCalendarDate(brief.dueDate)) {
    errors.push('Target delivery date must use YYYY-MM-DD format.');
  }

  const allowedCategories = getRequestCategoriesForExperience(isArtist);
  const sanitizedCategory = allowedCategories.includes(brief.category)
    ? brief.category
    : allowedCategories[0];

  if (!Number.isFinite(brief.deliverableCount) || brief.deliverableCount < 1 || brief.deliverableCount > 10) {
    errors.push('Deliverable count must be between 1 and 10.');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitizedCategory,
  };
}

export function formatConciergeBriefToProjectPayload(params: {
  brief: ConciergeBriefDraft;
  workspace: Pick<Workspace, 'id' | 'name' | 'type' | 'clientCategory'>;
  isArtist: boolean;
}): {
  workspaceId: string;
  title: string;
  category: string;
  dueDate: string;
  priority: 'Normal';
  deliverableCount: number;
  description: string;
} {
  const { brief, workspace, isArtist } = params;
  const validation = validateConciergeBriefDraft({ brief, isArtist });
  if (!validation.valid) {
    throw new Error(validation.errors[0]);
  }

  const bodyLines = [
    `Objective: ${brief.objective.trim()}`,
    brief.context?.trim() ? `Background & Context: ${brief.context.trim()}` : '',
    brief.targetAudience?.trim() ? `Target Audience: ${brief.targetAudience.trim()}` : '',
    brief.creativeDirection?.trim() ? `Creative Direction: ${brief.creativeDirection.trim()}` : '',
    brief.requiredCopy?.trim() ? `Required Copy / Messaging:\n${brief.requiredCopy.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const requirementsLines = [
    `Primary Deliverable Type: ${brief.deliverableType.trim()}`,
    brief.dimensionsAndFormat?.trim() ? `Dimensions & Output Formats: ${brief.dimensionsAndFormat.trim()}` : '',
    brief.brandIdentityNotes?.trim() ? `Brand Identity Application: ${brief.brandIdentityNotes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const formattedBrief = formatDynamicRequestBrief({
    workspaceName: workspace.name,
    workspaceType: isArtist ? 'Artist' : 'Brand',
    category: validation.sanitizedCategory,
    description: bodyLines,
    requirements: requirementsLines,
    references: brief.styleReferences,
    intendedUse: brief.objective,
    targetPlatforms: brief.targetPlatforms,
    requiredDeliverables: brief.deliverableType
      .split(/[,;\n]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 8),
    packagingSpec: brief.dimensionsAndFormat,
    linkedProductTitle: brief.linkedProductTitle,
    linkedReleaseTitle: brief.linkedReleaseTitle,
  });

  return {
    workspaceId: workspace.id,
    title: brief.title.trim().slice(0, 160),
    category: validation.sanitizedCategory,
    dueDate: brief.dueDate?.trim() || '',
    priority: 'Normal',
    deliverableCount: Math.max(1, Math.min(10, Math.floor(brief.deliverableCount || 1))),
    description: formattedBrief,
  };
}

export function createBriefDraftFromPlanItem(params: {
  item: ConciergeCreativePlanItem;
  workspace: Workspace;
  isArtist: boolean;
  linkedProductTitle?: string;
  targetDate?: string;
}): ConciergeBriefDraft {
  const { item, workspace, isArtist, linkedProductTitle, targetDate } = params;
  const allowedCategories = getRequestCategoriesForExperience(isArtist);
  const category = allowedCategories.includes(item.category) ? item.category : allowedCategories[0];
  const usage = computeCreativeDepartmentUsageSummary(null, workspace);
  const estimatedCredits = estimateProductionRequestCreditCost(category, 1);

  const coverageMode: ConciergeBriefDraft['coverageMode'] = usage.canSubmitUnderMembership
    ? 'membership'
    : usage.canSubmitViaPaidAddon
      ? 'paid_addon'
      : 'needs_upgrade_or_addon';

  const spec = getWorkspaceSpecializationSummary({ isArtist, workspace });

  const brandIdentityNotes = isArtist
    ? [
        `Artist: ${workspace.name}`,
        spec.primaryLabel ? `Genre: ${spec.primaryLabel}` : '',
        spec.secondaryLabels.length > 0 ? `Secondary: ${spec.secondaryLabels.join(', ')}` : '',
        spec.roleOrTypeLabel ? `Role: ${spec.roleOrTypeLabel}` : '',
        workspace.artistProfile?.ministryAffiliation ? `Ministry: ${workspace.artistProfile.ministryAffiliation}` : '',
        workspace.brand?.primaryColor ? `Palette: ${workspace.brand.primaryColor}` : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : [
        `Brand: ${workspace.name}`,
        spec.primaryLabel ? `Industry: ${spec.primaryLabel}` : '',
        spec.secondaryLabels.length > 0 ? `Secondary: ${spec.secondaryLabels.join(', ')}` : '',
        spec.roleOrTypeLabel ? `Type: ${spec.roleOrTypeLabel}` : '',
        workspace.brand?.primaryColor ? `Primary: ${workspace.brand.primaryColor}` : '',
        workspace.brand?.typography?.displayFont ? `Display Font: ${workspace.brand.typography.displayFont}` : '',
      ]
        .filter(Boolean)
        .join(' · ');

  const defaultPlatforms =
    spec.platforms.length > 0
      ? spec.platforms.slice(0, 4)
      : isArtist
        ? ['Spotify', 'Instagram / TikTok']
        : ['Instagram', 'Web / Print'];

  return {
    id: `brief_${Date.now()}`,
    title: `${workspace.name} — ${item.title}`.slice(0, 160),
    category,
    objective: item.deliverableSummary,
    context: `Generated from AI Creative Plan (${item.phase} · ${item.timelineWindow}${spec.primaryLabel ? ` · ${spec.primaryLabel}` : ''}).`,
    deliverableType: item.title,
    targetAudience: isArtist
      ? spec.isGospelArtist
        ? 'Worshippers, gospel streaming listeners, church media audiences, and ministry followers'
        : 'Streaming listeners, editorial playlists, and social followers'
      : spec.isChurchBrand
        ? 'Congregation members, first-time guests, livestream viewers, and community attendees'
        : 'Target customers and campaign prospects',
    targetPlatforms: item.targetPlatform ? [item.targetPlatform] : defaultPlatforms,
    dimensionsAndFormat: item.recommendedDimensions || 'PNG, PDF, and editable source deliverables',
    creativeDirection: isArtist
      ? `Cohesive ${spec.primaryLabel || 'artist'} visual world matching current release branding and typography.`
      : `Clean commercial art direction tailored for ${spec.primaryLabel || 'brand'} with legible hierarchy.`,
    styleReferences: '',
    brandIdentityNotes,
    requiredCopy: '',
    dueDate: targetDate && isValidCalendarDate(targetDate) ? targetDate : '',
    deliverableCount: 1,
    ...(item.recommendedProductId ? { linkedProductId: item.recommendedProductId } : {}),
    ...(linkedProductTitle ? { linkedProductTitle } : {}),
    estimatedCredits,
    coverageMode,
    confirmedByUser: false,
    updatedAt: new Date().toISOString(),
  };
}

export function mapPlanItemToStudioContentItem(params: {
  item: ConciergeCreativePlanItem;
  isArtist: boolean;
  linkedReleaseId?: string;
}): {
  title: string;
  kind: string;
  phase: 'Pre-release' | 'Release day' | 'Post-release' | 'Ongoing';
  status: 'Draft';
  releaseId: string;
  scheduledDate: string;
  body: string;
} {
  const { item, isArtist, linkedReleaseId = '' } = params;
  const phase: 'Pre-release' | 'Release day' | 'Post-release' | 'Ongoing' =
    item.phase === 'Pre-Release'
      ? 'Pre-release'
      : item.phase === 'Release Day'
        ? 'Release day'
        : item.phase === 'Post-Release'
          ? 'Post-release'
          : 'Ongoing';

  return {
    title: item.title.slice(0, 140),
    kind: isArtist ? 'Promotional copy' : 'Marketing material',
    phase,
    status: 'Draft',
    releaseId: linkedReleaseId,
    scheduledDate: '',
    body: [
      `Planned via AI Creative Concierge (${item.timelineWindow} · ${item.priority})`,
      `Category: ${item.category}`,
      item.targetPlatform ? `Target Platform: ${item.targetPlatform}` : '',
      item.recommendedDimensions ? `Specs: ${item.recommendedDimensions}` : '',
      '',
      item.deliverableSummary,
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

// ============================================================================
// Cloud Function Callables
// ============================================================================

export async function fetchConciergeBootstrap(workspaceId: string): Promise<ConciergeClientBootstrap> {
  const fn = httpsCallable<{ workspaceId: string }, ConciergeClientBootstrap>(
    functions,
    'getConciergeConfigAndThreads',
  );
  const res = await fn({ workspaceId });
  return res.data;
}

export async function runCreativeConciergeTurn(payload: {
  workspaceId: string;
  threadId?: string;
  message: string;
  osModeOverride?: 'artist' | 'brand';
}): Promise<{
  thread: ConciergeThread;
  aiConfigured: boolean;
  dailyRequestsUsed: number;
  dailyRequestCap: number;
}> {
  const fn = httpsCallable<
    typeof payload,
    {
      thread: ConciergeThread;
      aiConfigured: boolean;
      dailyRequestsUsed: number;
      dailyRequestCap: number;
    }
  >(functions, 'runCreativeConcierge');
  const res = await fn(payload);
  return res.data;
}

export async function saveConciergePlanOrBriefAction(payload: {
  workspaceId: string;
  threadId: string;
  activePlan?: ConciergeCreativePlan | null;
  activeBrief?: ConciergeBriefDraft | null;
  status?: 'Active' | 'Archived';
}): Promise<{ success: boolean; thread: ConciergeThread }> {
  const fn = httpsCallable<typeof payload, { success: boolean; thread: ConciergeThread }>(
    functions,
    'updateConciergeThreadArtifacts',
  );
  const res = await fn(payload);
  return res.data;
}

export async function submitConciergeBriefToProductionAction(payload: {
  workspaceId: string;
  threadId: string;
  brief: ConciergeBriefDraft;
  confirmedByUser: boolean;
  isArtist?: boolean;
}): Promise<{
  success: boolean;
  projectId: string;
  billingSource: string;
  creditsCharged: number;
  priority: string;
  thread: ConciergeThread;
}> {
  const fn = httpsCallable<
    typeof payload,
    {
      success: boolean;
      projectId: string;
      billingSource: string;
      creditsCharged: number;
      priority: string;
      thread: ConciergeThread;
    }
  >(functions, 'submitConciergeBriefToProduction');
  const res = await fn(payload);
  return res.data;
}

export async function adminUpdateConciergeSettingsAction(
  payload: Partial<ConciergeSettings>,
): Promise<{ success: boolean; settings: ConciergeSettings; message: string }> {
  const fn = httpsCallable<
    typeof payload,
    { success: boolean; settings: ConciergeSettings; message: string }
  >(functions, 'adminUpdateConciergeSettings');
  const res = await fn(payload);
  return res.data;
}

export async function adminGetConciergeTelemetryAction(): Promise<{
  settings: ConciergeSettings;
  aiConfigured: boolean;
  overview: ConciergeTelemetryOverview;
}> {
  const fn = httpsCallable<
    Record<string, never>,
    {
      settings: ConciergeSettings;
      aiConfigured: boolean;
      overview: ConciergeTelemetryOverview;
    }
  >(functions, 'adminGetConciergeTelemetry');
  const res = await fn({});
  return res.data;
}
