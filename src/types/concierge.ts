/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — AI-Powered Creative Concierge Types
 */

import type { CommercialCurrency } from './index';

export type ConciergeIntent =
  | 'discovery'
  | 'planning'
  | 'brief'
  | 'resources'
  | 'membership'
  | 'general';

export interface ConciergeCapabilities {
  creativeDiscovery: boolean;
  campaignPlanning: boolean;
  briefGeneration: boolean;
  resourceRecommendations: boolean;
  membershipGuidance: boolean;
}

export interface ConciergeSettings {
  enabled: boolean;
  capabilities: ConciergeCapabilities;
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

export interface ConciergeRecommendedResource {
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
}

export interface ConciergeCreativePlanItem {
  id: string;
  title: string;
  phase: 'Discovery' | 'Pre-Release' | 'Release Day' | 'Post-Release' | 'Launch' | 'Ongoing';
  category: string;
  deliverableSummary: string;
  recommendedDimensions?: string;
  targetPlatform?: string;
  timelineWindow: string;
  priority: 'Must-Have' | 'Recommended' | 'Optional';
  estimatedCredits: number;
  recommendedProductId?: string;
  includedInMembership: boolean;
  linkedContentItemId?: string;
  submittedProjectId?: string;
  completed?: boolean;
}

export interface ConciergeCreativePlan {
  id: string;
  title: string;
  summary: string;
  department: 'Artist' | 'Brand';
  industryOrGenre?: string;
  targetDate?: string;
  status: 'Draft' | 'Confirmed' | 'Synced' | 'Submitted';
  items: ConciergeCreativePlanItem[];
  missingGaps: string[];
  nextSteps: string[];
  updatedAt: string;
}

export interface ConciergeBriefDraft {
  id: string;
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
  linkedProductTitle?: string;
  linkedReleaseId?: string;
  linkedReleaseTitle?: string;
  estimatedCredits: number;
  coverageMode: 'membership' | 'paid_addon' | 'needs_upgrade_or_addon';
  confirmedByUser?: boolean;
  submittedProjectId?: string;
  submittedAt?: string;
  updatedAt: string;
}

export interface ConciergeMembershipGuidance {
  statusLabel: string;
  hasEntitledMembership: boolean;
  requestsRemaining: number | null;
  creditsRemaining: number | null;
  extraRequestsRemaining: number;
  extraCreditsRemaining: number;
  extraRequestPriceFormatted?: string;
  guidanceSummary: string;
  recommendedAction: 'use_membership' | 'use_addon' | 'buy_extra_request' | 'subscribe_or_upgrade' | 'none';
}

export interface ConciergeMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  intent?: ConciergeIntent;
  followUpQuestions?: string[];
  recommendedResources?: ConciergeRecommendedResource[];
  tokenUsage?: {
    promptTokens: number;
    candidatesTokens: number;
    totalTokens: number;
  };
}

export interface ConciergeThread {
  id: string;
  workspaceId: string;
  department: 'Artist' | 'Brand';
  title: string;
  createdByUid: string;
  status: 'Active' | 'Archived';
  messages: ConciergeMessage[];
  activePlan?: ConciergeCreativePlan | null;
  activeBrief?: ConciergeBriefDraft | null;
  membershipGuidance?: ConciergeMembershipGuidance | null;
  lastIntent?: ConciergeIntent;
  createdAt: string;
  updatedAt: string;
}

export interface ConciergeUsageLog {
  id: string;
  workspaceId: string;
  department: 'Artist' | 'Brand';
  actorUid: string;
  threadId: string;
  action: 'chat_turn' | 'plan_saved' | 'brief_converted' | 'rate_limited' | 'error';
  status: 'Succeeded' | 'Blocked' | 'Failed';
  model: string;
  promptTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  errorCode?: string;
  errorMessage?: string;
  projectId?: string;
  createdAt: string;
}

export interface ConciergeClientBootstrap {
  settings: ConciergeSettings;
  aiConfigured: boolean;
  department: 'Artist' | 'Brand';
  workspaceName: string;
  industryOrGenre: string;
  dailyRequestsUsed: number;
  dailyRequestCap: number;
  membershipGuidance: ConciergeMembershipGuidance;
  threads: ConciergeThread[];
  currency: CommercialCurrency;
}

export interface ConciergeTelemetryOverview {
  totalRequests: number;
  succeededRequests: number;
  blockedRequests: number;
  failedRequests: number;
  briefsConverted: number;
  plansSaved: number;
  totalPromptTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  activeWorkspacesCount: number;
  artistRequestsCount: number;
  brandRequestsCount: number;
  recentLogs: ConciergeUsageLog[];
}
