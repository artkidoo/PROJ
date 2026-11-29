import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { cleanText, FinanceValidationError } from './financeValidation';
import {
  DEFAULT_PAYMENT_SETTINGS,
  ENTITLED_SUBSCRIPTION_STATUSES,
  estimateProductionRequestCreditCostServer,
  evaluateProductionRequestQuota,
  PaymentSettingsData,
  resolveExtraProductionRequestPrice,
  SubscriptionStatus,
} from './subscriptionEngine';
import {
  getVerticalCoachingHintBackend,
  isGospelArtistBackend,
  normalizeBrandVerticalBackend,
  scoreCatalogProductForConcierge,
} from './industryTaxonomy';

export const CONCIERGE_GEMINI_MODEL = 'gemini-4-hydrogen';

export class ConciergeServiceError extends Error {
  readonly code: 'unavailable' | 'internal' | 'failed-precondition';
  constructor(code: 'unavailable' | 'internal' | 'failed-precondition', message: string) {
    super(message);
    this.code = code;
    this.name = 'ConciergeServiceError';
  }
}

export interface ConciergeCapabilitiesServer {
  creativeDiscovery: boolean;
  campaignPlanning: boolean;
  briefGeneration: boolean;
  resourceRecommendations: boolean;
  membershipGuidance: boolean;
}

export interface ConciergeSettingsServer {
  enabled: boolean;
  capabilities: ConciergeCapabilitiesServer;
  rateLimitPerMinute: number;
  dailyRequestCapPerWorkspace: number;
  maxMessagesPerThread: number;
  allowedAudiences: {
    artist: boolean;
    brand: boolean;
  };
  requireEntitledMembership: boolean;
  updatedAt?: string;
  updatedByUid?: string;
}

export const DEFAULT_CONCIERGE_SETTINGS_SERVER: ConciergeSettingsServer = {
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

export interface EligibleCatalogProductContext {
  id: string;
  title: string;
  audience: string;
  category: string;
  subcategory: string;
  resourceType: string;
  industryTag: string;
  summary: string;
  accessType: string;
  accessLabel: string;
  isUnlockedForWorkspace: boolean;
  previewImageUrl: string;
  linkedServiceCategory: string;
  supportedFormats: string[];
  deliverablesSummary: string[];
  purchaseLabel?: string;
}

export interface WorkspaceMembershipSnapshot {
  statusLabel: string;
  hasEntitledMembership: boolean;
  requestsRemaining: number | null;
  creditsRemaining: number | null;
  extraRequestsRemaining: number;
  extraCreditsRemaining: number;
  extraRequestPriceFormatted: string;
  currency: string;
  guidanceSummary: string;
  recommendedAction: 'use_membership' | 'use_addon' | 'buy_extra_request' | 'subscribe_or_upgrade' | 'none';
}

export interface WorkspaceConciergeContext {
  workspaceId: string;
  workspaceName: string;
  department: 'Artist' | 'Brand';
  industryOrGenre: string;
  secondarySpecializations?: string[];
  roles?: string[];
  stage?: string;
  platforms?: string[];
  goals?: string[];
  isGospelArtist?: boolean;
  tagline: string;
  description: string;
  brandColors: { primary: string; secondary: string; accent: string };
  typography: { displayFont: string; bodyFont: string };
  profileSummary: Record<string, unknown>;
  releases: Array<{ id: string; title: string; type: string; status: string; releaseDate: string }>;
  campaigns: Array<{ id: string; title: string; type: string; status: string; launchDate: string }>;
  recentContentItems: Array<{ id: string; title: string; kind: string; phase: string; status: string }>;
  approvedAssetsSummary: Array<{ id: string; name: string; category: string; fileType: string }>;
  recentProjects: Array<{ id: string; title: string; category: string; stage: string; requestStatus: string }>;
  membership: WorkspaceMembershipSnapshot;
  eligibleProducts: EligibleCatalogProductContext[];
}

export interface ConciergeRateLimitCheckResult {
  allowed: boolean;
  reason?: string;
  nextState: {
    minuteWindowStartMs: number;
    minuteCount: number;
    dayKey: string;
    dayCount: number;
    updatedAt: string;
  };
}

export function sanitizeConciergeSettingsInput(
  raw: Record<string, unknown>,
  existing: ConciergeSettingsServer = DEFAULT_CONCIERGE_SETTINGS_SERVER,
): ConciergeSettingsServer {
  const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : existing.enabled;

  const rawCaps =
    raw.capabilities && typeof raw.capabilities === 'object' && !Array.isArray(raw.capabilities)
      ? (raw.capabilities as Record<string, unknown>)
      : {};
  const capabilities: ConciergeCapabilitiesServer = {
    creativeDiscovery:
      typeof rawCaps.creativeDiscovery === 'boolean'
        ? rawCaps.creativeDiscovery
        : existing.capabilities.creativeDiscovery,
    campaignPlanning:
      typeof rawCaps.campaignPlanning === 'boolean'
        ? rawCaps.campaignPlanning
        : existing.capabilities.campaignPlanning,
    briefGeneration:
      typeof rawCaps.briefGeneration === 'boolean'
        ? rawCaps.briefGeneration
        : existing.capabilities.briefGeneration,
    resourceRecommendations:
      typeof rawCaps.resourceRecommendations === 'boolean'
        ? rawCaps.resourceRecommendations
        : existing.capabilities.resourceRecommendations,
    membershipGuidance:
      typeof rawCaps.membershipGuidance === 'boolean'
        ? rawCaps.membershipGuidance
        : existing.capabilities.membershipGuidance,
  };

  const rawAud =
    raw.allowedAudiences && typeof raw.allowedAudiences === 'object' && !Array.isArray(raw.allowedAudiences)
      ? (raw.allowedAudiences as Record<string, unknown>)
      : {};
  const allowedAudiences = {
    artist: typeof rawAud.artist === 'boolean' ? rawAud.artist : existing.allowedAudiences.artist,
    brand: typeof rawAud.brand === 'boolean' ? rawAud.brand : existing.allowedAudiences.brand,
  };

  const rateLimitPerMinuteRaw =
    raw.rateLimitPerMinute === undefined ? existing.rateLimitPerMinute : Number(raw.rateLimitPerMinute);
  if (!Number.isFinite(rateLimitPerMinuteRaw) || rateLimitPerMinuteRaw < 1 || rateLimitPerMinuteRaw > 60) {
    throw new FinanceValidationError('invalid-argument', 'Rate limit per minute must be between 1 and 60.');
  }

  const dailyCapRaw =
    raw.dailyRequestCapPerWorkspace === undefined
      ? existing.dailyRequestCapPerWorkspace
      : Number(raw.dailyRequestCapPerWorkspace);
  if (!Number.isFinite(dailyCapRaw) || dailyCapRaw < 1 || dailyCapRaw > 1000) {
    throw new FinanceValidationError('invalid-argument', 'Daily request cap per workspace must be between 1 and 1000.');
  }

  const maxMsgsRaw =
    raw.maxMessagesPerThread === undefined ? existing.maxMessagesPerThread : Number(raw.maxMessagesPerThread);
  if (!Number.isFinite(maxMsgsRaw) || maxMsgsRaw < 4 || maxMsgsRaw > 200) {
    throw new FinanceValidationError('invalid-argument', 'Max messages per thread must be between 4 and 200.');
  }

  const requireEntitledMembership =
    typeof raw.requireEntitledMembership === 'boolean'
      ? raw.requireEntitledMembership
      : existing.requireEntitledMembership;

  return {
    enabled,
    capabilities,
    rateLimitPerMinute: Math.floor(rateLimitPerMinuteRaw),
    dailyRequestCapPerWorkspace: Math.floor(dailyCapRaw),
    maxMessagesPerThread: Math.floor(maxMsgsRaw),
    allowedAudiences,
    requireEntitledMembership,
  };
}

export function evaluateWorkspaceConciergeRateLimit(params: {
  existingState?: Record<string, unknown> | null;
  settings: ConciergeSettingsServer;
  nowMs?: number;
}): ConciergeRateLimitCheckResult {
  const { existingState, settings, nowMs = Date.now() } = params;
  const nowIso = new Date(nowMs).toISOString();
  const todayKey = nowIso.slice(0, 10);

  const prevMinStart = Number(existingState?.minuteWindowStartMs || 0);
  const prevMinCount = Math.max(0, Math.floor(Number(existingState?.minuteCount || 0)));
  const sameMinute = prevMinStart > 0 && nowMs - prevMinStart < 60_000;
  const activeMinStart = sameMinute ? prevMinStart : nowMs;
  const activeMinCount = sameMinute ? prevMinCount : 0;

  const prevDayKey = typeof existingState?.dayKey === 'string' ? existingState.dayKey : '';
  const prevDayCount = Math.max(0, Math.floor(Number(existingState?.dayCount || 0)));
  const activeDayCount = prevDayKey === todayKey ? prevDayCount : 0;

  if (activeMinCount >= settings.rateLimitPerMinute) {
    return {
      allowed: false,
      reason: `Rate limit reached (${settings.rateLimitPerMinute} requests per minute). Wait a moment before sending another prompt.`,
      nextState: {
        minuteWindowStartMs: activeMinStart,
        minuteCount: activeMinCount,
        dayKey: todayKey,
        dayCount: activeDayCount,
        updatedAt: nowIso,
      },
    };
  }

  if (activeDayCount >= settings.dailyRequestCapPerWorkspace) {
    return {
      allowed: false,
      reason: `Daily AI Concierge allowance (${settings.dailyRequestCapPerWorkspace}/day) reached for this workspace. Resets tomorrow UTC.`,
      nextState: {
        minuteWindowStartMs: activeMinStart,
        minuteCount: activeMinCount,
        dayKey: todayKey,
        dayCount: activeDayCount,
        updatedAt: nowIso,
      },
    };
  }

  return {
    allowed: true,
    nextState: {
      minuteWindowStartMs: activeMinStart,
      minuteCount: activeMinCount + 1,
      dayKey: todayKey,
      dayCount: activeDayCount + 1,
      updatedAt: nowIso,
    },
  };
}

export function isServerProductEligibleForWorkspace(params: {
  product: Record<string, unknown>;
  workspace: Record<string, unknown>;
  subscription?: Record<string, unknown> | null;
  department: 'Artist' | 'Brand';
  paymentSettings: PaymentSettingsData;
  nowIso?: string;
}): {
  visible: boolean;
  isUnlocked: boolean;
  accessLabel: string;
  purchaseLabel?: string;
} {
  const { product, workspace, subscription, department, paymentSettings, nowIso = new Date().toISOString() } = params;
  if (product.status !== 'Published') {
    return { visible: false, isUnlocked: false, accessLabel: 'Unavailable' };
  }
  const audience = String(product.audience || '');
  const matchesAud =
    audience === 'Shared' ||
    (department === 'Artist' && audience === 'Artist') ||
    (department === 'Brand' && ['Brand', 'Business', 'Brand & Business'].includes(audience));
  if (!matchesAud) {
    return { visible: false, isUnlocked: false, accessLabel: 'Other Department' };
  }

  const productId = String(product.id || '');
  const workspaceId = String(workspace.id || '');
  const accessType = String(product.accessType || 'Free');
  const assignedWs = Array.isArray(product.assignedWorkspaceIds) ? product.assignedWorkspaceIds : [];
  const purchasedIds = Array.isArray(workspace.purchasedProductIds) ? workspace.purchasedProductIds : [];
  const includedPkgs = Array.isArray(product.includedPackageIds) ? product.includedPackageIds : [];
  const wsActivePkgs = Array.isArray(workspace.activePackageIds) ? workspace.activePackageIds : [];

  const subStatus = String(subscription?.status || workspace.activeSubscriptionStatus || '');
  const subExpiry = String(subscription?.currentPeriodEnd || workspace.subscriptionExpiresAt || '');
  const subNotExpired = !subExpiry || Date.parse(subExpiry) > Date.parse(nowIso);
  const subActive = Boolean(subStatus && ENTITLED_SUBSCRIPTION_STATUSES.has(subStatus as SubscriptionStatus) && subNotExpired);
  const subProductIds = Array.isArray(subscription?.includedProductIds)
    ? subscription!.includedProductIds
    : Array.isArray(workspace.subscriptionEntitledProductIds)
      ? workspace.subscriptionEntitledProductIds
      : [];
  const subCategories = Array.isArray(subscription?.includedCategories)
    ? subscription!.includedCategories
    : Array.isArray(workspace.subscriptionEntitledCategories)
      ? workspace.subscriptionEntitledCategories
      : [];
  const prodCat = String(product.category || '').trim().toLowerCase();
  const isSubEntitled =
    subActive &&
    (subProductIds.includes(productId) ||
      subCategories.some(c => typeof c === 'string' && c.trim().toLowerCase() === prodCat));

  const isAssigned = workspaceId.length > 0 && assignedWs.includes(workspaceId);
  const isPurchased = productId.length > 0 && purchasedIds.includes(productId);
  const isPackageMatched =
    accessType === 'IncludedInPackage' && includedPkgs.some(p => typeof p === 'string' && wsActivePkgs.includes(p));
  const isFree = accessType === 'Free' || product.unlockedByDefault === true;
  const isPurchasable = product.isPurchasable === true && (Number(product.purchasePrice || 0) > 0 || Number(product.priceUsd || 0) > 0);

  const visible =
    isFree ||
    accessType === 'RequestRequired' ||
    isPurchasable ||
    isPurchased ||
    isSubEntitled ||
    isAssigned ||
    isPackageMatched;

  if (!visible) {
    return { visible: false, isUnlocked: false, accessLabel: 'Restricted' };
  }

  const isUnlocked = isFree || isPurchased || isSubEntitled || isAssigned || isPackageMatched;
  const accessLabel = isPurchased
    ? 'Purchased'
    : isSubEntitled
      ? 'Included in Membership'
      : isAssigned
        ? 'Assigned to Workspace'
        : isPackageMatched
          ? 'Included in Package'
          : isFree
            ? 'Free Resource'
            : isPurchasable
              ? 'One-Time Purchase'
              : 'Custom Request Required';

  let purchaseLabel: string | undefined;
  if (isPurchasable && !isUnlocked) {
    const cur = String(product.purchaseCurrency || paymentSettings.defaultCurrency || 'NGN');
    const amt = Number(product.purchasePrice || product.priceUsd || 0);
    if (amt > 0) {
      purchaseLabel = `${cur} ${amt.toLocaleString()}`;
    }
  }

  return { visible: true, isUnlocked, accessLabel, purchaseLabel };
}

export function buildWorkspaceMembershipSnapshot(params: {
  workspace: Record<string, unknown>;
  subscription?: Record<string, unknown> | null;
  plan?: Record<string, unknown> | null;
  paymentSettings?: PaymentSettingsData;
  nowIso?: string;
}): WorkspaceMembershipSnapshot {
  const { workspace, subscription, plan, paymentSettings = DEFAULT_PAYMENT_SETTINGS, nowIso = new Date().toISOString() } = params;
  const status = String(subscription?.status || workspace.activeSubscriptionStatus || '').trim();
  const expiresAt = String(subscription?.currentPeriodEnd || workspace.subscriptionExpiresAt || '');
  const notExpired = !expiresAt || Date.parse(expiresAt) > Date.parse(nowIso);
  const hasEntitledMembership = Boolean(status && ENTITLED_SUBSCRIPTION_STATUSES.has(status as SubscriptionStatus) && notExpired);

  const reqAllowance = Number(subscription?.requestAllowancePerPeriod ?? workspace.subscriptionRequestAllowance ?? 0);
  const reqUsed = Math.max(0, Number(subscription?.requestsUsedThisPeriod ?? workspace.subscriptionRequestsUsed ?? 0));
  const credTotal = Number(subscription?.productionCreditsPerPeriod ?? workspace.subscriptionCreditsTotal ?? 0);
  const credUsed = Math.max(0, Number(subscription?.creditsUsedThisPeriod ?? workspace.subscriptionCreditsUsed ?? 0));

  const requestsRemaining = !hasEntitledMembership ? 0 : reqAllowance < 0 ? null : Math.max(0, reqAllowance - reqUsed);
  const creditsRemaining = !hasEntitledMembership ? 0 : credTotal < 0 ? null : Math.max(0, credTotal - credUsed);
  const extraRequestsRemaining = Math.max(0, Number(workspace.extraProductionRequestsRemaining ?? 0));
  const extraCreditsRemaining = Math.max(0, Number(workspace.extraProductionCreditsRemaining ?? 0));

  const offer = resolveExtraProductionRequestPrice({
    planData: plan || null,
    paymentSettings,
    preferredCurrency: String(subscription?.currency || paymentSettings.defaultCurrency || 'NGN'),
    quantity: 1,
  });

  const extraRequestPriceFormatted = `${offer.currency} ${offer.unitPrice.toLocaleString()}`;

  let recommendedAction: WorkspaceMembershipSnapshot['recommendedAction'] = 'none';
  let guidanceSummary = '';

  if (hasEntitledMembership && (requestsRemaining === null || requestsRemaining > 0) && (creditsRemaining === null || creditsRemaining >= 10)) {
    recommendedAction = 'use_membership';
    guidanceSummary = `Active ${status} membership with ${requestsRemaining === null ? 'unlimited' : requestsRemaining} production request slot(s) and ${creditsRemaining === null ? 'unlimited' : creditsRemaining} credit(s) available this cycle.`;
  } else if (extraRequestsRemaining > 0) {
    recommendedAction = 'use_addon';
    guidanceSummary = `${extraRequestsRemaining} additional paid production request(s) (${extraCreditsRemaining} credits) ready for immediate submission.`;
  } else if (hasEntitledMembership) {
    recommendedAction = 'buy_extra_request';
    guidanceSummary = `Monthly membership slots/credits are low or exhausted. You can add an extra production request (${extraRequestPriceFormatted} · ${offer.creditsPerRequest} credits) or upgrade in Membership & Billing.`;
  } else {
    recommendedAction = 'subscribe_or_upgrade';
    guidanceSummary = `No active recurring Creative Department membership (${status || 'Standard Quote'}). Subscribe to a plan or purchase an on-demand extra request (${extraRequestPriceFormatted}) before submitting custom production.`;
  }

  return {
    statusLabel: status || 'No Active Plan',
    hasEntitledMembership,
    requestsRemaining,
    creditsRemaining,
    extraRequestsRemaining,
    extraCreditsRemaining,
    extraRequestPriceFormatted,
    currency: offer.currency,
    guidanceSummary,
    recommendedAction,
  };
}

export function buildConciergeContextSnapshot(params: {
  workspace: Record<string, unknown>;
  department: 'Artist' | 'Brand';
  releases: Array<Record<string, unknown>>;
  campaigns: Array<Record<string, unknown>>;
  contentItems: Array<Record<string, unknown>>;
  brandAssets: Array<Record<string, unknown>>;
  projects: Array<Record<string, unknown>>;
  products: Array<Record<string, unknown>>;
  subscription?: Record<string, unknown> | null;
  plan?: Record<string, unknown> | null;
  paymentSettings?: PaymentSettingsData;
}): WorkspaceConciergeContext {
  const {
    workspace,
    department,
    releases,
    campaigns,
    contentItems,
    brandAssets,
    projects,
    products,
    subscription,
    plan,
    paymentSettings = DEFAULT_PAYMENT_SETTINGS,
  } = params;

  const brand = (workspace.brand && typeof workspace.brand === 'object' ? workspace.brand : {}) as Record<string, unknown>;
  const typography = (brand.typography && typeof brand.typography === 'object'
    ? brand.typography
    : {}) as Record<string, unknown>;
  const artistProfile = (workspace.artistProfile && typeof workspace.artistProfile === 'object'
    ? workspace.artistProfile
    : {}) as Record<string, unknown>;
  const brandProfile = (workspace.brandProfile && typeof workspace.brandProfile === 'object'
    ? workspace.brandProfile
    : {}) as Record<string, unknown>;

  const rawIndustryOrGenre =
    department === 'Artist'
      ? String(artistProfile.genre || 'Music / Recording Artist')
      : String(brandProfile.businessCategory || brandProfile.industry || 'Commercial Brand / Business');

  const industryOrGenre =
    department === 'Brand' ? normalizeBrandVerticalBackend(rawIndustryOrGenre) : rawIndustryOrGenre;

  const secondarySpecializations =
    department === 'Artist'
      ? Array.isArray(artistProfile.secondaryGenres)
        ? artistProfile.secondaryGenres.filter((x): x is string => typeof x === 'string')
        : []
      : Array.isArray(brandProfile.secondaryIndustries)
        ? brandProfile.secondaryIndustries.filter((x): x is string => typeof x === 'string')
        : [];

  const roles =
    department === 'Artist'
      ? Array.from(
          new Set(
            [
              typeof artistProfile.primaryRole === 'string' ? artistProfile.primaryRole : '',
              ...(Array.isArray(artistProfile.creativeRoles)
                ? artistProfile.creativeRoles.filter((x): x is string => typeof x === 'string')
                : []),
            ].filter(Boolean),
          ),
        )
      : [typeof brandProfile.businessType === 'string' ? brandProfile.businessType : ''].filter(Boolean);

  const stage =
    department === 'Artist'
      ? String(artistProfile.careerStage || '')
      : String(brandProfile.businessStage || '');

  const platforms =
    department === 'Artist'
      ? Array.isArray(artistProfile.targetPlatforms)
        ? artistProfile.targetPlatforms.filter((x): x is string => typeof x === 'string')
        : []
      : Array.isArray(brandProfile.primaryPlatforms)
        ? brandProfile.primaryPlatforms.filter((x): x is string => typeof x === 'string')
        : [];

  const goals =
    department === 'Artist'
      ? Array.isArray(artistProfile.creativeGoals)
        ? artistProfile.creativeGoals.filter((x): x is string => typeof x === 'string')
        : []
      : Array.isArray(brandProfile.creativeGoals)
        ? brandProfile.creativeGoals.filter((x): x is string => typeof x === 'string')
        : [];

  const isGospelArtist =
    department === 'Artist' &&
    isGospelArtistBackend({
      genre: rawIndustryOrGenre,
      secondaryGenres: secondarySpecializations,
      roles,
      ministryAffiliation: String(artistProfile.ministryAffiliation || ''),
    });

  const safeAssets = brandAssets
    .filter(a => a.isInternal === false && !String(a.storagePath || '').includes('/internal/'))
    .slice(0, 20)
    .map(a => ({
      id: String(a.id || ''),
      name: String(a.name || ''),
      category: String(a.category || ''),
      fileType: String(a.fileType || ''),
    }));

  const scoredProducts: Array<{ score: number; product: EligibleCatalogProductContext }> = [];
  for (const prod of products) {
    const check = isServerProductEligibleForWorkspace({
      product: prod,
      workspace,
      subscription,
      department,
      paymentSettings,
    });
    if (!check.visible) continue;
    const mapped: EligibleCatalogProductContext = {
      id: String(prod.id || ''),
      title: String(prod.title || ''),
      audience: String(prod.audience || ''),
      category: String(prod.category || ''),
      subcategory: String(prod.subcategory || ''),
      resourceType: String(prod.resourceType || ''),
      industryTag: String(prod.industryTag || ''),
      summary: String(prod.summary || '').slice(0, 260),
      accessType: String(prod.accessType || 'Free'),
      accessLabel: check.accessLabel,
      isUnlockedForWorkspace: check.isUnlocked,
      previewImageUrl: String(prod.previewImageUrl || ''),
      linkedServiceCategory: String(prod.linkedServiceCategory || 'Other Creative Work'),
      supportedFormats: Array.isArray(prod.supportedFormats)
        ? prod.supportedFormats.filter((x): x is string => typeof x === 'string').slice(0, 6)
        : [],
      deliverablesSummary: Array.isArray(prod.deliverablesSummary)
        ? prod.deliverablesSummary.filter((x): x is string => typeof x === 'string').slice(0, 6)
        : [],
      ...(check.purchaseLabel ? { purchaseLabel: check.purchaseLabel } : {}),
    };
    const relevanceScore = scoreCatalogProductForConcierge({
      product: {
        title: mapped.title,
        category: mapped.category,
        subcategory: mapped.subcategory,
        industryTag: mapped.industryTag,
        industryTags: Array.isArray(prod.industryTags) ? prod.industryTags.filter((x): x is string => typeof x === 'string') : [],
        artistGenres: Array.isArray(prod.artistGenres) ? prod.artistGenres.filter((x): x is string => typeof x === 'string') : [],
        artistRoles: Array.isArray(prod.artistRoles) ? prod.artistRoles.filter((x): x is string => typeof x === 'string') : [],
        specializations: Array.isArray(prod.specializations) ? prod.specializations.filter((x): x is string => typeof x === 'string') : [],
        summary: mapped.summary,
      },
      department,
      primarySpecialization: industryOrGenre,
      secondarySpecializations,
      roles,
    });
    scoredProducts.push({ score: relevanceScore, product: mapped });
  }

  scoredProducts.sort((a, b) => b.score - a.score);
  const eligibleProducts = scoredProducts.slice(0, 36).map(entry => entry.product);

  const membership = buildWorkspaceMembershipSnapshot({
    workspace,
    subscription,
    plan,
    paymentSettings,
  });

  return {
    workspaceId: String(workspace.id || ''),
    workspaceName: String(workspace.name || 'Client Workspace'),
    department,
    industryOrGenre,
    secondarySpecializations,
    roles,
    stage,
    platforms,
    goals,
    isGospelArtist,
    tagline: String(brand.tagline || artistProfile.tagline || ''),
    description: String(
      department === 'Artist'
        ? artistProfile.biography || workspace.description || ''
        : brandProfile.description || workspace.description || '',
    ).slice(0, 600),
    brandColors: {
      primary: String(brand.primaryColor || '#FF1E1E'),
      secondary: String(brand.secondaryColor || '#0A0A0A'),
      accent: String(brand.accentColor || '#FF1E1E'),
    },
    typography: {
      displayFont: String(typography.displayFont || 'Plus Jakarta Sans'),
      bodyFont: String(typography.bodyFont || 'Plus Jakarta Sans'),
    },
    profileSummary:
      department === 'Artist'
        ? {
            genre: artistProfile.genre || '',
            secondaryGenres: secondarySpecializations,
            primaryRole: artistProfile.primaryRole || '',
            careerStage: artistProfile.careerStage || '',
            ministryAffiliation: artistProfile.ministryAffiliation || '',
            worshipStyle: artistProfile.worshipStyle || '',
            location: artistProfile.location || '',
            hasProfileImage: Boolean(artistProfile.profileImageUrl || artistProfile.profileImagePath),
            hasStreamingLinks: Boolean(artistProfile.spotify || artistProfile.appleMusic || artistProfile.youtube),
            instagram: artistProfile.instagram || '',
          }
        : {
            industry: brandProfile.industry || '',
            businessCategory: industryOrGenre,
            businessType: brandProfile.businessType || '',
            businessStage: brandProfile.businessStage || '',
            secondaryIndustries: secondarySpecializations,
            niche: brandProfile.niche || '',
            targetAudience: brandProfile.targetAudience || '',
            brandVoice: String(brandProfile.brandVoice || '').slice(0, 240),
            hasLogo: Boolean(brandProfile.logoUrl || brandProfile.logoPath || brand.logoUrl),
            hasUsageGuidelines: Boolean(brandProfile.usageGuidelines),
            website: brandProfile.website || '',
          },
    releases:
      department === 'Artist'
        ? releases.slice(0, 10).map(r => ({
            id: String(r.id || ''),
            title: String(r.title || ''),
            type: String(r.type || 'Single'),
            status: String(r.status || 'Draft'),
            releaseDate: String(r.releaseDate || ''),
          }))
        : [],
    campaigns: campaigns.slice(0, 8).map(c => ({
      id: String(c.id || ''),
      title: String(c.title || ''),
      type: String(c.type || ''),
      status: String(c.status || ''),
      launchDate: String(c.launchDate || ''),
    })),
    recentContentItems: contentItems.slice(0, 10).map(c => ({
      id: String(c.id || ''),
      title: String(c.title || ''),
      kind: String(c.kind || ''),
      phase: String(c.phase || ''),
      status: String(c.status || ''),
    })),
    approvedAssetsSummary: safeAssets,
    recentProjects: projects.slice(0, 10).map(p => ({
      id: String(p.id || ''),
      title: String(p.title || ''),
      category: String(p.category || ''),
      stage: String(p.stage || p.status || ''),
      requestStatus: String(p.requestStatus || ''),
    })),
    membership,
    eligibleProducts,
  };
}

export interface RawGeminiConciergeOutput {
  assistantReply: string;
  intent: 'discovery' | 'planning' | 'brief' | 'resources' | 'membership' | 'general';
  followUpQuestions: string[];
  recommendedResources: Array<{ productId: string; reason: string }>;
  creativePlan?: {
    title: string;
    summary: string;
    targetDate?: string;
    missingGaps: string[];
    nextSteps: string[];
    items: Array<{
      title: string;
      phase: 'Discovery' | 'Pre-Release' | 'Release Day' | 'Post-Release' | 'Launch' | 'Ongoing';
      category: string;
      deliverableSummary: string;
      recommendedDimensions?: string;
      targetPlatform?: string;
      timelineWindow: string;
      priority: 'Must-Have' | 'Recommended' | 'Optional';
      recommendedProductId?: string;
    }>;
  } | null;
  draftBrief?: {
    title: string;
    category: string;
    objective: string;
    context: string;
    deliverableType: string;
    targetAudience: string;
    targetPlatforms: string[];
    dimensionsAndFormat: string;
    creativeDirection: string;
    styleReferences: string;
    brandIdentityNotes: string;
    requiredCopy: string;
    dueDate: string;
    deliverableCount: number;
    linkedProductId?: string;
    linkedReleaseId?: string;
  } | null;
}

const ALLOWED_ARTIST_REQUEST_CATEGORIES = [
  'Music Cover Artwork',
  'Streaming Pack',
  'Artist Promotional Graphics',
  'Social Media Designs',
  'Flyers & Posters',
  'Motion Graphics',
  '2D Animation',
  'Video Production',
  'Other Creative Work',
];

const ALLOWED_BRAND_REQUEST_CATEGORIES = [
  'Brand Identity',
  'Business Cards',
  'Social Media Designs',
  'Flyers & Posters',
  'Streaming Pack',
  'Motion Graphics',
  '2D Animation',
  'Video Production',
  'Other Creative Work',
];

function sanitizeCategoryForDepartment(rawCat: unknown, department: 'Artist' | 'Brand'): string {
  const allowed = department === 'Artist' ? ALLOWED_ARTIST_REQUEST_CATEGORIES : ALLOWED_BRAND_REQUEST_CATEGORIES;
  const candidate = typeof rawCat === 'string' ? rawCat.trim() : '';
  if (allowed.includes(candidate)) return candidate;
  const lower = candidate.toLowerCase();
  if (department === 'Artist') {
    if (lower.includes('cover')) return 'Music Cover Artwork';
    if (lower.includes('stream') || lower.includes('spotify')) return 'Streaming Pack';
    if (lower.includes('motion') || lower.includes('canvas') || lower.includes('visualizer')) return 'Motion Graphics';
    if (lower.includes('lyric') || lower.includes('anim')) return '2D Animation';
    if (lower.includes('poster') || lower.includes('flyer')) return 'Flyers & Posters';
    if (lower.includes('social')) return 'Social Media Designs';
    return 'Artist Promotional Graphics';
  }
  if (lower.includes('card') || lower.includes('stationery')) return 'Business Cards';
  if (lower.includes('flyer') || lower.includes('poster') || lower.includes('menu') || lower.includes('brochure')) return 'Flyers & Posters';
  if (lower.includes('social') || lower.includes('instagram')) return 'Social Media Designs';
  if (lower.includes('motion')) return 'Motion Graphics';
  if (lower.includes('video')) return 'Video Production';
  return 'Brand Identity';
}

export function normalizeAndVerifyConciergeOutput(params: {
  raw: RawGeminiConciergeOutput;
  context: WorkspaceConciergeContext;
  capabilities: ConciergeCapabilitiesServer;
  workspace: Record<string, unknown>;
  subscription?: Record<string, unknown> | null;
}): {
  assistantReply: string;
  intent: RawGeminiConciergeOutput['intent'];
  followUpQuestions: string[];
  recommendedResources: Array<{
    productId: string;
    title: string;
    category: string;
    audience: string;
    accessType: string;
    accessLabel: string;
    isUnlockedForWorkspace: boolean;
    reason: string;
    previewImageUrl?: string;
    purchaseLabel?: string;
  }>;
  activePlan: Record<string, unknown> | null;
  activeBrief: Record<string, unknown> | null;
} {
  const { raw, context, capabilities, workspace, subscription } = params;
  const productById = new Map(context.eligibleProducts.map(p => [p.id, p]));
  const releaseById = new Map(context.releases.map(r => [r.id, r]));
  const nowIso = new Date().toISOString();

  const assistantReply = cleanText(
    raw.assistantReply || 'I have analyzed your workspace context and prepared recommendations.',
    'Concierge response',
    8000,
    true,
  );

  const followUpQuestions = Array.isArray(raw.followUpQuestions)
    ? raw.followUpQuestions
        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        .map(q => q.trim().slice(0, 220))
        .slice(0, 4)
    : [];

  // Anti-hallucination verification: strictly keep ONLY real eligible Creative Hub products for this workspace
  const recommendedResources: Array<{
    productId: string;
    title: string;
    category: string;
    audience: string;
    accessType: string;
    accessLabel: string;
    isUnlockedForWorkspace: boolean;
    reason: string;
    previewImageUrl?: string;
    purchaseLabel?: string;
  }> = [];

  if (capabilities.resourceRecommendations && Array.isArray(raw.recommendedResources)) {
    const seen = new Set<string>();
    for (const rec of raw.recommendedResources) {
      if (!rec || typeof rec.productId !== 'string') continue;
      const realProduct = productById.get(rec.productId.trim());
      if (!realProduct || seen.has(realProduct.id)) continue;
      seen.add(realProduct.id);
      recommendedResources.push({
        productId: realProduct.id,
        title: realProduct.title,
        category: realProduct.category,
        audience: realProduct.audience,
        accessType: realProduct.accessType,
        accessLabel: realProduct.accessLabel,
        isUnlockedForWorkspace: realProduct.isUnlockedForWorkspace,
        reason: String(rec.reason || realProduct.summary || 'Aligned with your current workspace goals.').slice(0, 260),
        ...(realProduct.previewImageUrl ? { previewImageUrl: realProduct.previewImageUrl } : {}),
        ...(realProduct.purchaseLabel ? { purchaseLabel: realProduct.purchaseLabel } : {}),
      });
      if (recommendedResources.length >= 6) break;
    }
  }

  let activePlan: Record<string, unknown> | null = null;
  if (capabilities.campaignPlanning && raw.creativePlan && Array.isArray(raw.creativePlan.items) && raw.creativePlan.items.length > 0) {
    const validPhases = new Set(['Discovery', 'Pre-Release', 'Release Day', 'Post-Release', 'Launch', 'Ongoing']);
    const validPriorities = new Set(['Must-Have', 'Recommended', 'Optional']);
    const canCoverWithSub = context.membership.hasEntitledMembership &&
      (context.membership.requestsRemaining === null || context.membership.requestsRemaining > 0);

    const items = raw.creativePlan.items.slice(0, 12).map((item, idx) => {
      const cat = sanitizeCategoryForDepartment(item.category, context.department);
      const validRecProd =
        item.recommendedProductId && productById.has(item.recommendedProductId.trim())
          ? item.recommendedProductId.trim()
          : undefined;
      return {
        id: `plan_item_${idx + 1}`,
        title: String(item.title || `Creative Deliverable ${idx + 1}`).slice(0, 140),
        phase: validPhases.has(item.phase) ? item.phase : context.department === 'Artist' ? 'Pre-Release' : 'Launch',
        category: cat,
        deliverableSummary: String(item.deliverableSummary || '').slice(0, 500),
        recommendedDimensions: String(item.recommendedDimensions || '').slice(0, 120),
        targetPlatform: String(item.targetPlatform || '').slice(0, 120),
        timelineWindow: String(item.timelineWindow || 'Week 1').slice(0, 80),
        priority: validPriorities.has(item.priority) ? item.priority : 'Recommended',
        estimatedCredits: estimateProductionRequestCreditCostServer(cat, 1),
        ...(validRecProd ? { recommendedProductId: validRecProd } : {}),
        includedInMembership: canCoverWithSub,
      };
    });

    activePlan = {
      id: `plan_${Date.now()}`,
      title: String(raw.creativePlan.title || `${context.workspaceName} Creative Plan`).slice(0, 160),
      summary: String(raw.creativePlan.summary || '').slice(0, 800),
      department: context.department,
      industryOrGenre: context.industryOrGenre,
      targetDate:
        typeof raw.creativePlan.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.creativePlan.targetDate)
          ? raw.creativePlan.targetDate
          : '',
      status: 'Draft',
      items,
      missingGaps: Array.isArray(raw.creativePlan.missingGaps)
        ? raw.creativePlan.missingGaps.filter((g): g is string => typeof g === 'string').map(g => g.slice(0, 220)).slice(0, 6)
        : [],
      nextSteps: Array.isArray(raw.creativePlan.nextSteps)
        ? raw.creativePlan.nextSteps.filter((n): n is string => typeof n === 'string').map(n => n.slice(0, 220)).slice(0, 6)
        : [],
      updatedAt: nowIso,
    };
  }

  let activeBrief: Record<string, unknown> | null = null;
  if (capabilities.briefGeneration && raw.draftBrief && raw.draftBrief.title) {
    const briefCat = sanitizeCategoryForDepartment(raw.draftBrief.category, context.department);
    const delCount = Math.max(1, Math.min(10, Math.floor(Number(raw.draftBrief.deliverableCount || 1))));
    const estCredits = estimateProductionRequestCreditCostServer(briefCat, delCount);
    const quotaDecision = evaluateProductionRequestQuota({
      workspace,
      subscription,
      category: briefCat,
      deliverableCount: delCount,
      nowIso,
    });
    const coverageMode = !quotaDecision.allowed
      ? 'needs_upgrade_or_addon'
      : quotaDecision.billingSource === 'paid_addon'
        ? 'paid_addon'
        : 'membership';

    const linkedProd =
      raw.draftBrief.linkedProductId && productById.has(raw.draftBrief.linkedProductId.trim())
        ? productById.get(raw.draftBrief.linkedProductId.trim())
        : undefined;
    const linkedRel =
      context.department === 'Artist' && raw.draftBrief.linkedReleaseId && releaseById.has(raw.draftBrief.linkedReleaseId.trim())
        ? releaseById.get(raw.draftBrief.linkedReleaseId.trim())
        : undefined;

    activeBrief = {
      id: `brief_${Date.now()}`,
      title: String(raw.draftBrief.title).slice(0, 160),
      category: briefCat,
      objective: String(raw.draftBrief.objective || '').slice(0, 800),
      context: String(raw.draftBrief.context || '').slice(0, 1200),
      deliverableType: String(raw.draftBrief.deliverableType || briefCat).slice(0, 240),
      targetAudience: String(raw.draftBrief.targetAudience || '').slice(0, 400),
      targetPlatforms: Array.isArray(raw.draftBrief.targetPlatforms)
        ? raw.draftBrief.targetPlatforms.filter((p): p is string => typeof p === 'string').map(p => p.slice(0, 80)).slice(0, 8)
        : [],
      dimensionsAndFormat: String(raw.draftBrief.dimensionsAndFormat || 'PNG, PDF, and editable source files').slice(0, 300),
      creativeDirection: String(raw.draftBrief.creativeDirection || '').slice(0, 800),
      styleReferences: String(raw.draftBrief.styleReferences || '').slice(0, 500),
      brandIdentityNotes: String(raw.draftBrief.brandIdentityNotes || '').slice(0, 500),
      requiredCopy: String(raw.draftBrief.requiredCopy || '').slice(0, 1200),
      dueDate:
        typeof raw.draftBrief.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.draftBrief.dueDate)
          ? raw.draftBrief.dueDate
          : '',
      deliverableCount: delCount,
      ...(linkedProd ? { linkedProductId: linkedProd.id, linkedProductTitle: linkedProd.title } : {}),
      ...(linkedRel ? { linkedReleaseId: linkedRel.id, linkedReleaseTitle: linkedRel.title } : {}),
      estimatedCredits: estCredits,
      coverageMode,
      confirmedByUser: false,
      updatedAt: nowIso,
    };
  }

  return {
    assistantReply,
    intent: raw.intent || 'general',
    followUpQuestions,
    recommendedResources,
    activePlan,
    activeBrief,
  };
}

export async function generateConciergeGeminiResponse(params: {
  apiKey?: string;
  context: WorkspaceConciergeContext;
  capabilities: ConciergeCapabilitiesServer;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
  userMessage: string;
}): Promise<{
  parsed: RawGeminiConciergeOutput;
  usage: { promptTokens: number; candidatesTokens: number; totalTokens: number };
}> {
  const apiKey = (params.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey) {
    throw new FinanceValidationError(
      'failed-precondition',
      'AI Creative Concierge is unavailable because GEMINI_API_KEY is not configured on the server.',
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const { context, capabilities, conversationHistory, userMessage } = params;
  const allowedCats = context.department === 'Artist' ? ALLOWED_ARTIST_REQUEST_CATEGORIES : ALLOWED_BRAND_REQUEST_CATEGORIES;

  const specializationHint = getVerticalCoachingHintBackend({
    department: context.department,
    primarySpecialization: context.industryOrGenre,
    isGospelArtist: context.isGospelArtist,
  });

  const systemInstruction = [
    `You are KeedoHub AI Creative Concierge — the intelligent creative director & production strategist inside KeedoHub's Creative Infrastructure Platform.`,
    `You are advising a verified ${context.department} workspace: "${context.workspaceName}" (${context.industryOrGenre}${context.roles?.length ? ` · ${context.roles.join(', ')}` : ''}).`,
    `SPECIALIZATION GUIDANCE: ${specializationHint}`,
    `STRICT FACTUAL GROUNDING RULES:`,
    `1. ONLY reference products from ELIGIBLE_CREATIVE_HUB_PRODUCTS below using their EXACT "id". NEVER invent product IDs, templates, prices, or download availability.`,
    `2. NEVER claim a production request has been submitted, approved, or started. Recommendations and draft plans are NOT submitted production requests until the client explicitly confirms a brief.`,
    `3. Reflect actual MEMBERSHIP_STATUS accurately: state exact remaining request slots, credits, extra paid requests, or extra-request pricing without guessing.`,
    `4. Distinguish ${context.department === 'Artist' ? 'Artist release workflow (Singles, EPs, Albums, Pre-release / Release Day / Post-release, Cover Art 3000x3000, Spotify Canvas 9:16, Lyric Cards, EPKs, Press Kits, Listening Parties)' : `Brand / Business workflow tailored to "${context.industryOrGenre}" (Brand Identity, Packaging, Menus/Catalogues if relevant, Product Launch Ads, Flyers, Brochures, Company Profiles, Presentations, Social Packs)`}.`,
    `5. For creativePlan.items[].category and draftBrief.category ONLY use one of: ${allowedCats.join(' | ')}.`,
    `6. Enabled capabilities for this platform right now: ${JSON.stringify(capabilities)}. If a capability is false, omit that optional output.`,
    `7. Keep assistantReply crisp, actionable, editorial, and structured—highlight missing creative gaps in the workspace, recommend next deliverables, ask up to 3 concise follow-up questions if key campaign dates/details are missing, and include a creativePlan or draftBrief whenever helpful.`,
  ].join('\n');

  const compactContext = {
    workspaceName: context.workspaceName,
    department: context.department,
    industryOrGenre: context.industryOrGenre,
    secondarySpecializations: context.secondarySpecializations || [],
    roles: context.roles || [],
    stage: context.stage || '',
    platforms: context.platforms || [],
    goals: context.goals || [],
    isGospelArtist: Boolean(context.isGospelArtist),
    tagline: context.tagline,
    description: context.description,
    brandColors: context.brandColors,
    typography: context.typography,
    profileSummary: context.profileSummary,
    releases: context.releases,
    campaigns: context.campaigns,
    recentContentItems: context.recentContentItems,
    approvedAssetsSummary: context.approvedAssetsSummary,
    recentProjects: context.recentProjects,
    MEMBERSHIP_STATUS: context.membership,
    ELIGIBLE_CREATIVE_HUB_PRODUCTS: context.eligibleProducts.map(p => ({
      id: p.id,
      title: p.title,
      category: p.category,
      subcategory: p.subcategory,
      industryTag: p.industryTag,
      accessLabel: p.accessLabel,
      isUnlockedForWorkspace: p.isUnlockedForWorkspace,
      linkedServiceCategory: p.linkedServiceCategory,
      purchaseLabel: p.purchaseLabel || null,
      deliverablesSummary: p.deliverablesSummary,
    })),
  };

  const recentHistory = conversationHistory
    .slice(-10)
    .map(m => `${m.role === 'user' ? 'CLIENT' : 'CONCIERGE'}: ${m.content.slice(0, 1200)}`)
    .join('\n\n');

  const promptText = [
    `WORKSPACE_CONTEXT_JSON:\n${JSON.stringify(compactContext)}`,
    recentHistory ? `RECENT_CONVERSATION:\n${recentHistory}` : '',
    `CURRENT_CLIENT_MESSAGE:\n${userMessage.trim()}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      assistantReply: { type: Type.STRING },
      intent: {
        type: Type.STRING,
        enum: ['discovery', 'planning', 'brief', 'resources', 'membership', 'general'],
      },
      followUpQuestions: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      recommendedResources: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            productId: { type: Type.STRING },
            reason: { type: Type.STRING },
          },
          required: ['productId', 'reason'],
        },
      },
      creativePlan: {
        type: Type.OBJECT,
        nullable: true,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          targetDate: { type: Type.STRING },
          missingGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                phase: {
                  type: Type.STRING,
                  enum: ['Discovery', 'Pre-Release', 'Release Day', 'Post-Release', 'Launch', 'Ongoing'],
                },
                category: { type: Type.STRING },
                deliverableSummary: { type: Type.STRING },
                recommendedDimensions: { type: Type.STRING },
                targetPlatform: { type: Type.STRING },
                timelineWindow: { type: Type.STRING },
                priority: {
                  type: Type.STRING,
                  enum: ['Must-Have', 'Recommended', 'Optional'],
                },
                recommendedProductId: { type: Type.STRING },
              },
              required: ['title', 'phase', 'category', 'deliverableSummary', 'timelineWindow', 'priority'],
            },
          },
        },
        required: ['title', 'summary', 'missingGaps', 'nextSteps', 'items'],
      },
      draftBrief: {
        type: Type.OBJECT,
        nullable: true,
        properties: {
          title: { type: Type.STRING },
          category: { type: Type.STRING },
          objective: { type: Type.STRING },
          context: { type: Type.STRING },
          deliverableType: { type: Type.STRING },
          targetAudience: { type: Type.STRING },
          targetPlatforms: { type: Type.ARRAY, items: { type: Type.STRING } },
          dimensionsAndFormat: { type: Type.STRING },
          creativeDirection: { type: Type.STRING },
          styleReferences: { type: Type.STRING },
          brandIdentityNotes: { type: Type.STRING },
          requiredCopy: { type: Type.STRING },
          dueDate: { type: Type.STRING },
          deliverableCount: { type: Type.INTEGER },
          linkedProductId: { type: Type.STRING },
          linkedReleaseId: { type: Type.STRING },
        },
        required: ['title', 'category', 'objective', 'deliverableType', 'creativeDirection', 'dimensionsAndFormat', 'deliverableCount'],
      },
    },
    required: ['assistantReply', 'intent', 'followUpQuestions', 'recommendedResources'],
  };

  let response;
  try {
    response = await ai.models.generateContent({
      model: CONCIERGE_GEMINI_MODEL,
      contents: promptText,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new ConciergeServiceError('unavailable', `AI Creative Concierge service error: ${msg}`);
  }

  const rawText = response.text?.trim() || '';
  if (!rawText) {
    throw new ConciergeServiceError('internal', 'AI Creative Concierge returned an empty response.');
  }

  let parsed: RawGeminiConciergeOutput;
  try {
    parsed = JSON.parse(rawText) as RawGeminiConciergeOutput;
  } catch {
    throw new ConciergeServiceError('internal', 'AI Creative Concierge returned an unreadable structured payload.');
  }

  const usageMeta = response.usageMetadata;
  const promptTokens = Number(usageMeta?.promptTokenCount || 0);
  const candidatesTokens = Number(usageMeta?.candidatesTokenCount || 0);
  const totalTokens = Number(usageMeta?.totalTokenCount || promptTokens + candidatesTokens);

  return {
    parsed,
    usage: {
      promptTokens,
      candidatesTokens,
      totalTokens,
    },
  };
}
