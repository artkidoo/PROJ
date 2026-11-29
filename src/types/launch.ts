/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Launch, Beta Access, Feedback & Analytics Types
 */

export type FeedbackCategory =
  | 'Creative Resources'
  | 'Pack Quality'
  | 'Artist Experience'
  | 'Brand Experience'
  | 'Subscription Value'
  | 'Production Services'
  | 'Bugs & Performance'
  | 'General Suggestions';

export type FeedbackStatus = 'Submitted' | 'Under Review' | 'Addressed' | 'Archived';

export interface CustomerFeedbackSubmission {
  id: string;
  clientUid: string;
  workspaceId: string;
  workspaceName?: string;
  accountType?: 'Artist' | 'Brand';
  category: FeedbackCategory;
  rating?: number; // 1 to 5
  title: string;
  description: string;
  relatedProductId?: string;
  relatedProductTitle?: string;
  status: FeedbackStatus;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BetaAccessSettings {
  enabled: boolean;
  betaCodeRequired: boolean;
  activeBetaCode?: string;
  allowedEmails?: string[];
  betaWorkspaceIds?: string[];
  welcomeBannerText?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export type LaunchChecklistStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Blocked';

export interface LaunchChecklistItem {
  id: string;
  category: 'Product' | 'Operations' | 'Commercial' | 'Security' | 'Website' | 'Marketing';
  title: string;
  description: string;
  status: LaunchChecklistStatus;
  assignedTo?: string;
  notes?: string;
  updatedAt?: string;
}

export interface PlatformLaunchMetrics {
  totalRegistrations: number;
  onboardingCompleteCount: number;
  artistWorkspacesCount: number;
  brandWorkspacesCount: number;
  resourceDiscoveriesCount: number;
  productPreviewsCount: number;
  requestsSubmittedCount: number;
  requestsCompletedCount: number;
  deliverablesApprovedCount: number;
  downloadsCount: number;
  activeSubscriptionsCount: number;
  cancellationsCount: number;
  feedbackSubmissionsCount: number;
}
