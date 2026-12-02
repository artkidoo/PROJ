/**
 * LYRICAL ENT â€” Brand & Label Studio
 * Core Data Models & Type Definitions
 */

export * from './creativeProduct';
export * from './subscription';

export type UserRole = 
  | 'Executive'
  | 'A&R Director'
  | 'Creative Director'
  | 'Label Manager'
  | 'Legal & Business Affairs'
  | 'Artist Client'
  | 'Brand Manager'
  | 'Business Owner'
  | 'Platform Admin'
  | 'Operator'
  | 'Lead Producer';

export type AppModule = 
  | 'dashboard'
  | 'production'
  | 'admin'
  | 'brand'
  | 'documents'
  | 'artists'
  | 'releases'
  | 'campaigns'
  | 'templates'
  | 'celebration'
  | 'promotion'
  | 'motion'
  | 'cards'
  | 'press'
  | 'blogger'
  | 'assets'
  | 'operations'
  | 'export'
  | 'profile'
  | 'projects'
  | 'deliverables'
  | 'updates';

/**
 * KEEDOHUB â€” Platform Foundation Types
 */

export type AppMode = 'public' | 'workspace' | 'client' | 'admin';

export type ClientProjectStatus = 'Pending' | 'Confirmed' | 'In Progress' | 'Review' | 'Completed' | 'On Hold';

export interface RequestAttachment {
  fileName: string;
  storagePath: string;
  fileType: string;
  fileSize: number;
}

export interface ClientProject {
  id: string;
  clientUid: string;
  title: string;
  description: string;
  category: string;
  status: ClientProjectStatus;
  progress: number; // 0-100
  startDate: string;
  expectedDeliveryDate: string;
  createdAt: string;
  updatedAt: string;
  milestones?: { title: string; completed: boolean; date?: string }[];
  recentUpdates?: { message: string; date: string }[];
  stage?: ProductionStage;
  priority?: ProductionPriority;
  workspaceId?: string;
  deliveredAt?: string;
  requestStatus?: 'Pending' | 'Clarification Requested' | 'Accepted' | 'Rejected';
  adminMessage?: string;
  requestAttachments?: RequestAttachment[];
  requestAttachmentsOwnerUid?: string;
  requestAttachmentsWorkspaceId?: string;
  requestHistory?: {
    authorUid: string;
    authorName: string;
    authorRole: 'Client' | 'Admin';
    message: string;
    createdAt: string;
  }[];
  allowPublicShowcase?: boolean;
  department?: 'Artist' | 'Brand';
  subscriptionId?: string;
  billingSource?: 'subscription_allowance' | 'paid_addon' | 'standard_quote';
  creditsCharged?: number;
}

export interface ProductionTask {
  id: string;
  projectId?: string;
  clientUid?: string;
  workspaceId?: string;
  title: string;
  description?: string;
  status: 'Todo' | 'In Progress' | 'In Review' | 'Done';
  dueDate?: string;
  clientVisible: boolean;
  subtasks: { id: string; title: string; completed: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export type ProductionDeliverableReviewStatus =
  | 'Draft'
  | 'Awaiting Review'
  | 'Approved'
  | 'Rejected'
  | 'Revision Requested'
  | 'Revision In Progress'
  | 'Revised - Awaiting Review';

export interface ProductionDeliverableVersion {
  version: number;
  fileUrl: string;
  storagePath: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedBy: string;
  createdAt: string;
}

export interface ProductionDeliverable {
  id: string;
  projectId: string;
  clientUid: string;
  title: string;
  description?: string;
  fileUrl: string;
  storagePath: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  isClientPublished: boolean;
  reviewStatus: ProductionDeliverableReviewStatus;
  feedback?: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectedAt?: string;
  rejectedBy?: string;
  currentVersion?: number;
  versions?: ProductionDeliverableVersion[];
  createdAt: string;
  updatedAt: string;
  uploadedBy: string;
}

export interface ProductionRevisionRequest {
  id: string;
  projectId: string;
  deliverableId: string;
  clientUid: string;
  feedback: string;
  status: 'Submitted' | 'In Progress' | 'Completed' | 'Cancelled';
  submittedAt: string;
  completedAt?: string;
  adminResponse?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionActivity {
  id: string;
  projectId: string;
  actorUid: string;
  actorName: string;
  action: string;
  details: string;
  clientVisible: boolean;
  createdAt: string;
}

export type ClientDeliverableStatus = 'Draft' | 'In Review' | 'Published' | 'Approved' | 'Revision Requested';
export type DeliverableReviewStatus = 'Awaiting Review' | 'Approved' | 'Revision Requested' | 'Revision In Progress' | 'Revised - Awaiting Review';

export interface DeliverableApproval {
  approvedBy: string; // client UID
  approvedAt: string;
  feedback?: string;
}

export interface RevisionRequest {
  id: string;
  deliverableId: string;
  clientUid: string;
  projectId: string;
  feedback: string;
  status: 'Submitted' | 'In Progress' | 'Completed' | 'Cancelled';
  submittedAt: string;
  completedAt?: string;
  adminResponse?: string;
  relatedVersion?: number; // version number that was revised
  createdAt: string;
  updatedAt: string;
}

export interface ClientDeliverable {
  id: string;
  clientUid: string;
  projectId: string;
  title: string;
  description: string;
  category: string;
  fileUrl: string;
  fileType: string;
  thumbnailUrl?: string;
  status: ClientDeliverableStatus;
  reviewStatus: DeliverableReviewStatus;
  approval?: DeliverableApproval;
  versions: DeliverableVersion[];
  currentVersion: string;
  publishedDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  accountType: 'Artist' | 'Brand';
  rawLegacyAccountType?: string;
  organizationName: string;
  workspaceId?: string;
  onboardingComplete: boolean;
  status?: 'Active' | 'Suspended';
  memberId?: string;
  memberSince?: string;
  membershipTier?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientNotification {
  id: string;
  clientUid: string;
  title: string;
  message: string;
  read: boolean;
  projectId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionNotification {
  id: string;
  recipientUid: string;
  title: string;
  message: string;
  type: string;
  projectId?: string;
  entityId?: string;
  read: boolean;
  createdAt: string;
  updatedAt: string;
  dueDate?: string;
}

export type UserStatus = 'Active' | 'Suspended' | 'Pending';
export type MembershipStatus = 'Active' | 'Invited' | 'Revoked';
export type WorkspaceRole = 'Owner' | 'Admin' | 'Member' | 'Guest';
export type WorkspaceStatus = 'Active' | 'Onboarding' | 'Paused' | 'Archived';

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  avatarUrl?: string;
  createdAt: string;
}

export type WorkspaceType = 'Artist' | 'Label' | 'Brand' | 'Business' | 'Enterprise' | 'Agency' | 'Personal';
export type ClientCategory = 'artist' | 'label' | 'brand' | 'business';

export interface WorkspaceBrand {
  name: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  tagline?: string;
  typography?: {
    displayFont?: string;
    bodyFont?: string;
  };
}

export interface ArtistWorkspaceProfile {
  biography: string;
  genre: string;
  secondaryGenres?: string[];
  primaryRole?: string;
  creativeRoles?: string[];
  careerStage?: string;
  preferredReleaseFormats?: string[];
  targetPlatforms?: string[];
  creativeGoals?: string[];
  ministryAffiliation?: string;
  worshipStyle?: string;
  profileImageUrl: string;
  profileImagePath?: string;
  coverImageUrl?: string;
  coverImagePath?: string;
  location?: string;
  contactEmail?: string;
  bookingContact?: string;
  tagline?: string;
  instagram: string;
  spotify: string;
  appleMusic: string;
  youtube: string;
  website: string;
}

export interface BrandWorkspaceProfile {
  description: string;
  industry: string;
  businessCategory?: string;
  secondaryIndustries?: string[];
  businessType?: string;
  businessStage?: string;
  targetAudience?: string;
  primaryPlatforms?: string[];
  creativeGoals?: string[];
  organizationTagline?: string;
  website: string;
  contactEmail?: string;
  contactPhone?: string;
  logoUrl: string;
  logoPath?: string;
  coverImageUrl?: string;
  coverImagePath?: string;
  socialLinks?: {
    instagram?: string;
    linkedin?: string;
    x?: string;
    tiktok?: string;
  };
  brandVoice: string;
  photographyDirection: string;
  graphicDesignPrinciples: string;
  usageGuidelines: string;
  creativeReferences: string;
}

export interface WorkspacePackageEntitlement {
  packageId: string;
  status?: 'Active' | 'Inactive' | 'Paused' | 'Expired' | 'Revoked';
  expiresAt?: string;
}

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  clientCategory?: ClientCategory;
  brand: WorkspaceBrand;
  ownerId: string;
  description?: string;
  status?: WorkspaceStatus;
  contactEmail?: string;
  artistProfile?: ArtistWorkspaceProfile;
  brandProfile?: BrandWorkspaceProfile;
  contractedPackageIds?: string[];
  activePackageIds?: string[];
  packageEntitlements?: WorkspacePackageEntitlement[];
  activeSubscriptionId?: string;
  activeSubscriptionPlanId?: string;
  activeSubscriptionStatus?: string;
  subscriptionExpiresAt?: string;
  subscriptionEntitledCategories?: string[];
  subscriptionEntitledProductIds?: string[];
  purchasedProductIds?: string[];
  subscriptionRequestAllowance?: number;
  subscriptionRequestsUsed?: number;
  subscriptionCreditsTotal?: number;
  subscriptionCreditsUsed?: number;
  subscriptionRequestPriority?: 'Standard' | 'Priority' | 'VIP Express';
  subscriptionTurnaroundGuidance?: string;
  subscriptionRevisionPolicy?: string;
  extraProductionRequestsRemaining?: number;
  extraProductionCreditsRemaining?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface WorkspaceMembership {
  id: string;
  userId: string;
  workspaceId: string;
  role: WorkspaceRole;
  status: MembershipStatus;
  joinedAt: string;
}

/**
 * KEEDOHUB â€” Phase 4 Services & Packages Types
 */
export type ServiceCategory = 
  | 'Music Release Promotion'
  | 'Cover Artwork & Visuals'
  | 'Motion Design & Video'
  | 'Brand Identity System'
  | 'Business & Corporate Creative'
  | 'Executive Creative Retainer';

export type ServiceTier = 'Essential' | 'Professional' | 'Flagship / Custom';

export interface ServicePackage {
  id: string;
  category: ServiceCategory;
  name: string;
  tier: ServiceTier;
  description: string;
  deliverables: string[];
  priceUsd: number;
  currency?: CommercialCurrency;
  isPurchasableOneTime?: boolean;
  billingType: 'One-Time' | 'Per-Release' | 'Monthly Retainer';
  revisionLimit: number; // e.g. 2, 3, or -1 for unlimited
  turnaroundDays: number; // e.g. 3, 5, 10
  isActive: boolean;
  targetAudience: 'Artist' | 'Brand' | 'Both';
  createdAt: string;
  updatedAt: string;
}

export interface CreativeProject {
  id: string;
  workspaceId: string;
  name: string;
  type: string;
  status: 'Draft' | 'Active' | 'Paused' | 'Completed';
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * KEEDOHUB â€” Phase 3 Private Production Center Types
 */
export type ProductionStage = 
  | 'Submitted'
  | 'Brief clarification required'
  | 'Awaiting approval'
  | 'Approved for production'
  | 'Queued'
  | 'Assigned'
  | 'In production'
  | 'Internal review'
  | 'Client review'
  | 'Revision requested'
  | 'Revision in production'
  | 'Approved'
  | 'Ready for delivery'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled'
  | 'New Request'
  | 'Brief Approved'
  | 'Internal QA'
  | 'Revision Required'
  | 'In Production'
  | 'Client Review'
  | 'Ready for Delivery';

export type ProductionSpecialty =
  | 'Graphic Design'
  | 'Brand Identity'
  | 'Motion Design'
  | 'Video Editing'
  | 'Music Artwork'
  | 'Marketing Creative'
  | 'Documents'
  | 'Packaging'
  | 'Creative Direction';

export interface ProductionCapacitySettings {
  maxActiveRequests: number;
  requestsAcceptedPerPeriod: number;
  priorityCapacityLimit: number;
  departmentCapacityLimits: Record<string, number>;
  defaultTurnaroundDays: number;
  allowOverrideWithoutApproval: boolean;
  updatedAt: string;
}

export interface ProductionQCChecklist {
  id: string;
  projectId: string;
  deliverableId?: string;
  briefCompliance: boolean;
  spellingVerified: boolean;
  customerIdentityVerified: boolean;
  brandColorsVerified: boolean;
  logoUsageVerified: boolean;
  dimensionsVerified: boolean;
  fileFormatVerified: boolean;
  visualQualityVerified: boolean;
  completenessVerified: boolean;
  specificationsVerified: boolean;
  reviewerUid: string;
  reviewerName: string;
  reviewedAt: string;
  passed: boolean;
  rejectionReason?: string;
  internalNotes?: string;
}

export type ProductionPriority = 'Low' | 'Medium' | 'Normal' | 'High' | 'Urgent';

export type ProductionProjectType = 
  | 'Music Release Package'
  | 'Cover Artwork Design'
  | 'Motion Teaser & 9:16 Canvas'
  | 'Brand Identity System'
  | 'Marketing Campaign Kit'
  | 'Corporate Contract & Stationery'
  | 'Website & Press Kit';

export interface DeliverableVersion {
  id: string;
  versionNumber: string;
  title: string;
  fileUrl?: string;
  previewUrl?: string;
  fileType: string;
  fileSize?: string;
  uploadedAt: string;
  uploadedBy: string;
  isClientPublished: boolean;
  publishedAt?: string;
  clientReviewStatus?: 'Pending' | 'Approved' | 'Revision Requested';
  clientFeedback?: string;
}

export interface ProductionNote {
  id: string;
  author: string;
  role: string;
  content: string;
  timestamp: string;
  isInternalOnly: boolean;
}

export interface ProductionQualityCheck {
  id: string;
  label: string;
  passed: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface ProductionProject {
  id: string;
  title: string;
  workspaceId: string;
  clientName: string;
  clientCategory: ClientCategory;
  projectType: ProductionProjectType;
  stage: ProductionStage;
  priority: ProductionPriority;
  leadProducer: string;
  dueDate: string;
  brief: {
    description: string;
    deliverableSpecs: string;
    targetAudience?: string;
    inspirationNotes?: string;
    referenceLinks?: string[];
  };
  sourceMaterials: {
    id: string;
    name: string;
    fileType: string;
    url: string;
    uploadedAt: string;
  }[];
  versions: DeliverableVersion[];
  internalNotes: ProductionNote[];
  qualityChecks: ProductionQualityCheck[];
  recentUpdates?: { message: string; date: string }[];
  relatedReleaseId?: string;
  relatedDocumentId?: string;
  relatedTaskId?: string;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
}

export interface Artist {
  id: string;
  workspaceId?: string; // Multi-tenancy support
  name: string;
  moniker?: string;
  legalName?: string;
  genre: string;
  bio: string;
  email: string;
  phone?: string;
  location?: string;
  instagram?: string;
  spotify?: string;
  appleMusic?: string;
  youtube?: string;
  status: 'Active' | 'Development' | 'Signed' | 'Prospect';
  careerGoals: string;
  developmentNotes: string;
  projectHistory: string[];
  releaseIds: string[];
  avatarUrl?: string;
  isConfidential: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ReleaseType = 'Single' | 'EP' | 'Album' | 'Music Video' | 'Collaboration';
export type DistributionStatus = 
  | 'Planning' 
  | 'In Production' 
  | 'Metadata Verification' 
  | 'Scheduled' 
  | 'Delivered' 
  | 'Live';

export interface ReleaseChecklist {
  audioMastered: boolean;
  artworkApproved: boolean;
  splitSheetSigned: boolean;
  metadataVerified: boolean;
  distributionSubmitted: boolean;
  pressKitReady: boolean;
  marketingAssetsReady: boolean;
}

export type CampaignStage = 'Pre-Release' | 'Release Day' | 'Post-Release';

export interface AudioMetadata {
  fileName?: string;
  fileUrl?: string;
  format?: string;
  durationSeconds?: number;
  sampleRate?: string;
  bitDepth?: string;
  fileSize?: string;
  uploadedAt?: string;
}

export interface ArtworkMetadata {
  fileName?: string;
  fileUrl?: string;
  dimensions?: string;
  colorSpace?: string;
  resolutionDpi?: number;
  fileSize?: string;
  uploadedAt?: string;
}

export type DeliverableWorkflowStage = 
  | 'Brief'
  | 'In Production'
  | 'Internal QA'
  | 'Client Review'
  | 'Revision Required'
  | 'Delivered';

export interface ReleaseDeliverableItem {
  id: string;
  name: string;
  category: 'Artwork' | 'Motion Video' | 'Social Asset' | 'EPK & Press' | 'Audio Master';
  format: string;
  stage: DeliverableWorkflowStage;
  previewUrl?: string;
  downloadUrl?: string;
  fileSpecs?: string;
  revisionCount: number;
  maxRevisions: number;
  clientFeedback?: string;
  isClientPublished: boolean;
  publishedAt?: string;
  clientApproved?: boolean;
  approvedAt?: string;
}

export interface MotionProjectSpec {
  id: string;
  workspaceId: string;
  releaseId?: string;
  title: string;
  aspectRatio: '1:1 Square' | '9:16 Vertical Story' | '16:9 Landscape';
  deliverableType: 'Music Visualizer' | 'Lyric Video' | 'Out Now Teaser' | 'Countdown Promo' | 'Spotify Canvas Loop';
  audioFileName?: string;
  audioDurationSeconds?: number;
  intendedVideoDurationSeconds: number;
  visualDirection: string;
  referenceLinks?: string[];
  storyboardNotes?: string;
  stage: DeliverableWorkflowStage;
  isClientPublished: boolean;
  clientFeedback?: string;
  internalProductionNotes?: string;
  currentVersion: string;
  previewKeyframeUrl?: string;
  exportSpecs?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface MusicRelease {
  id: string;
  workspaceId?: string;
  title: string;
  type: ReleaseType;
  artistId: string;
  artistName: string;
  featuredArtists?: string;
  producer: string;
  songwriters: string;
  credits: string;
  plannedReleaseDate: string;
  artworkUrl?: string;
  audioLocation?: string;
  distributionStatus: DistributionStatus;
  isrc?: string;
  upc?: string;
  rightsInfo: string;
  releaseNotes: string;
  marketingAssetsCount: number;
  publicUrl?: string;
  checklist: ReleaseChecklist;
  budgetAllocated?: number;
  budgetSpent?: number;
  // Phase 5 Structured Workflows
  packageId?: string;
  campaignStage?: CampaignStage;
  audioMetadata?: AudioMetadata;
  artworkMetadata?: ArtworkMetadata;
  deliverables?: ReleaseDeliverableItem[];
  clientApprovalStatus?: 'Pending' | 'Approved' | 'Revision Requested';
  clientApprovalDate?: string;
  finalDeliveryUrl?: string;
  associatedProductionProjectId?: string;
  createdAt: string;
}

export interface CampaignDeliverable {
  id: string;
  name: string;
  format: '1:1 Square' | '9:16 Vertical Story' | '16:9 Landscape' | 'Print / Poster' | 'Audio Visualizer';
  status: 'Pending' | 'In Progress' | 'In Review' | 'Approved';
  assignedTo?: string;
  dueDate: string;
  assetUrl?: string;
}

export interface CreativeCampaign {
  id: string;
  workspaceId?: string;
  title: string;
  releaseId?: string;
  releaseTitle?: string;
  artistId?: string;
  artistName: string;
  type: 'Single Launch' | 'EP Rollout' | 'Album Campaign' | 'Tour Announcement' | 'Signing Reveal' | 'Brand Partnership';
  budget: number;
  status: 'Planning' | 'In Production' | 'In Review' | 'Active' | 'Completed';
  launchDate: string;
  notes: string;
  deliverables: CampaignDeliverable[];
  createdAt: string;
}

export type DocumentType = 
  | 'letterhead'
  | 'business_card'
  | 'business_card_stationery'
  | 'company_profile'
  | 'official_letter'
  | 'invoice'
  | 'receipt'
  | 'quotation'
  | 'proposal'
  | 'business_proposal'
  | 'partnership_proposal'
  | 'sponsorship_proposal'
  | 'pitch_deck'
  | 'presentation_deck'
  | 'internal_memo'
  | 'meeting_agenda'
  | 'meeting_minutes'
  | 'business_report'
  | 'email_signature'
  | 'asset_handover'
  | 'split_sheet'
  | 'producer_agreement_memo'
  | 'video_release_memo'
  | 'epk'
  | 'artist_biography'
  | 'artist_profile'
  | 'press_media_kit'
  | 'artist_introduction'
  | 'music_release_sheet'
  | 'discography'
  | 'artist_brand_presentation'
  | 'booking_performance_profile'
  | 'event_performance_sheet'
  | 'music_production_brief'
  | 'song_info_sheet'
  | 'release_planning'
  | 'collaboration_agreement_memo'
  | 'music_licensing_memo'
  | 'recording_service_brief'
  | 'release_checklist'
  | 'distribution_info_sheet'
  | 'promotional_plan'
  | 'stage_plot_rider'
  | 'press_release'
  | 'service_agreement_memo'
  | 'client_project_brief'
  | 'payment_record'
  | 'tracklist_credits'
  | 'master_authorization'
  | 'album_budget'
  | 'artist_onboarding'
  | 'brand_guideline'
  | 'brand_identity_presentation'
  | 'logo_usage_guide'
  | 'typography_guide'
  | 'color_system_guide'
  | 'visual_identity_standards'
  | 'client_onboarding_kit'
  | 'nda_template'
  | 'brochure_catalogue'
  | 'product_catalogue'
  | 'campaign_brief'
  | 'product_info_sheet'
  | 'menu_design'
  | 'price_list'
  | 'promotional_document'
  | 'staff_id_accreditation'
  | 'event_credentials'
  | 'stationery_suite'
  | 'packaging_spec'
  | 'signage_spec'
  | 'print_preflight';

export type DocumentLibraryKind = 'artist' | 'brand';

export type DocumentTemplateDepartment = 'Artist' | 'Brand' | 'Shared';
export type DocumentTemplateStatus = 'Draft' | 'Published' | 'Retired';
export type DocumentTemplateVisibility = 'AllClients' | 'WorkspaceOnly' | 'AdminOnly';

export interface DocumentTemplateFieldConfig {
  key: string;
  label: string;
  placeholder?: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  required?: boolean;
}

export interface DocumentTemplateRecord {
  id: string;
  docType: DocumentType;
  department: DocumentTemplateDepartment;
  category: string;
  title: string;
  subtitle: string;
  purpose: string;
  pageCountLabel: string;
  formats: string[];
  includedSections: string[];
  spreadArchetype:
    | 'epk'
    | 'credits'
    | 'split'
    | 'rider'
    | 'profile'
    | 'guidelines'
    | 'proposal'
    | 'stationery'
    | 'deck';
  intakeFields: DocumentTemplateFieldConfig[];
  bodySkeleton?: string;
  legalDisclaimer?: string;
  requiresLegalReview?: boolean;
  outputConfig?: {
    orientation?: 'portrait' | 'landscape';
    pageSize?: 'a4' | 'letter';
    showCoverPage?: boolean;
    showPageNumbers?: boolean;
  };
  status: DocumentTemplateStatus;
  version: string;
  visibility: DocumentTemplateVisibility;
  allowedWorkspaceIds?: string[];
  usageCount?: number;
  createdAt: string;
  updatedAt: string;
  createdByUid?: string;
  updatedByUid?: string;
}

export type CommercialCurrency = 'USD' | 'GBP' | 'EUR' | 'NGN' | 'CAD';

export type InvoiceStatus = 'Draft' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Void';

export type ProposalType = 'quotation' | 'partnership_proposal' | 'sponsorship_proposal' | 'proposal';

export type ProposalStatus =
  | 'Draft'
  | 'Issued'
  | 'Sent'
  | 'Under Review'
  | 'Revision Requested'
  | 'Approved'
  | 'Declined'
  | 'Expired';

export interface DocumentItem {
  description: string;
  quantity?: number;
  unitPrice?: number;
  total?: number;
}

export interface PaymentRecord {
  id: string;
  receiptNumber?: string;
  amount: number;
  date: string;
  reference: string;
  method: 'Wire Transfer' | 'ACH' | 'Credit Card' | 'Paystack' | 'Flutterwave' | 'Check' | 'Crypto' | 'Other';
  recordedBy: string;
  recordedByUid?: string;
  notes?: string;
}

export interface ProposalRevisionEntry {
  version: number;
  actorUid: string;
  actorName: string;
  actorRole: 'Admin' | 'Client';
  action: 'Created' | 'Updated' | 'Issued' | 'Revised' | 'Approved' | 'Revision Requested' | 'Declined';
  comment?: string;
  timestamp: string;
}

export interface InvoiceRecord {
  id: string;
  workspaceId: string;
  clientUid: string;
  projectId?: string;
  referenceNo: string;
  title: string;
  currency: CommercialCurrency;
  issueDate: string;
  dueDate?: string;
  recipientName: string;
  recipientOrg?: string;
  recipientEmail?: string;
  recipientAddress?: string;
  subject?: string;
  bodyContent: string;
  items: DocumentItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  payments: PaymentRecord[];
  totalPaid: number;
  balanceDue: number;
  paymentTerms?: string;
  notes?: string;
  status: InvoiceStatus;
  issuedByAdmin: true;
  issuedByUid: string;
  issuedByName?: string;
  issuedAt?: string;
  paidAt?: string;
  voidedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalRecord {
  id: string;
  workspaceId: string;
  clientUid: string;
  projectId?: string;
  type: ProposalType;
  referenceNo: string;
  title: string;
  currency: CommercialCurrency;
  issueDate: string;
  validUntil?: string;
  recipientName: string;
  recipientOrg?: string;
  recipientEmail?: string;
  recipientAddress?: string;
  subject?: string;
  bodyContent: string;
  items: DocumentItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentTerms?: string;
  notes?: string;
  status: ProposalStatus;
  clientResponse?: {
    action: 'Approved' | 'Revision Requested' | 'Declined';
    comment?: string;
    respondedByUid: string;
    respondedByName?: string;
    respondedAt: string;
  };
  revisionHistory?: ProposalRevisionEntry[];
  issuedByAdmin: true;
  issuedByUid: string;
  issuedByName?: string;
  issuedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CorporateDocument {
  id: string;
  workspaceId?: string;
  library?: DocumentLibraryKind;
  projectId?: string;
  releaseId?: string;
  type: DocumentType;
  title: string;
  referenceNo: string;
  date: string;
  validityDate?: string;
  recipientName: string;
  recipientOrg?: string;
  recipientAddress?: string;
  recipientEmail?: string;
  authorName: string;
  authorRole: string;
  status: 'Draft' | 'Under Review' | 'Approved' | 'Issued' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Accepted' | 'Declined' | 'Revision Requested' | 'Void';
  currency?: CommercialCurrency;
  subtotal?: number;
  taxRate?: number;
  taxAmount?: number;
  discountAmount?: number;
  totalAmount?: number;
  clientAction?: 'Accepted' | 'Declined' | 'Approved' | 'Revision Requested';
  clientActionDate?: string;
  subject?: string;
  bodyContent: string;
  items?: DocumentItem[];
  paymentTerms?: string;
  notes?: string;
  payments?: PaymentRecord[];
  totalPaid?: number;
  balanceDue?: number;
  issuedByAdmin?: boolean;
  issuedByUid?: string;
  templateId?: string;
  templateVersion?: string;
  department?: 'Artist' | 'Brand' | 'Shared';
  disclaimer?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface BrandAsset {
  id: string;
  workspaceId?: string;
  name: string;
  category:
    | 'Primary Logo'
    | 'Secondary Logo'
    | 'Monogram'
    | 'Icon'
    | 'Favicon'
    | 'Typography'
    | 'Palette'
    | 'Guideline'
    | 'Artwork'
    | 'Cover Art'
    | 'Alt Artwork'
    | 'Release Graphics'
    | 'Lyrics'
    | 'EPK'
    | 'Branding'
    | 'Social'
    | 'Uploaded Files'
    | 'Brand Identity'
    | 'Social Content'
    | 'Marketing Graphics'
    | 'Product Images'
    | 'Packaging'
    | 'Stationery'
    | 'Logo'
    | 'Photography'
    | 'Video'
    | 'Visualizer'
    | 'Promotional'
    | 'Document'
    | 'Documents'
    | 'Other';
  fileType: 'SVG' | 'PNG' | 'PDF' | 'JSON' | 'JPEG' | 'WEBP' | 'GIF' | 'AVIF' | 'MP4' | 'WEBM' | 'MOV' | 'WAV' | 'MP3' | 'AAC' | 'FLAC' | 'ZIP' | 'FONT' | 'TEXT';
  mimeType?: string;
  storagePath?: string;
  fileSizeBytes?: number;
  releaseId?: string;
  projectId?: string;
  dimensions?: string;
  fileSize?: string;
  version: string;
  status: 'Approved' | 'Review' | 'Draft' | 'Archived';
  description: string;
  usageRules: string;
  downloadUrl?: string;
  isVector: boolean;
  isInternal?: boolean;
  uploadedAt: string;
}

export interface OperationTask {
  id: string;
  workspaceId?: string;
  title: string;
  category: 'A&R' | 'Creative' | 'Legal' | 'Distribution' | 'Marketing' | 'Executive';
  priority: 'Urgent' | 'High' | 'Normal' | 'Low';
  dueDate: string;
  assignee: string;
  status: 'Todo' | 'In Progress' | 'In Review' | 'Done';
  relatedEntityId?: string;
  relatedEntityName?: string;
  notes?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  module: AppModule;
  details: string;
}

export interface PressRelease {
  id: string;
  workspaceId?: string;
  title: string;
  subtitle: string;
  date: string;
  embargoDate?: string;
  status: 'Draft' | 'Scheduled' | 'Published';
  leadParagraph: string;
  body: string;
  quoteSpeaker: string;
  quoteTitle: string;
  quoteBody: string;
  mediaContact: string;
  relatedArtistId?: string;
}

export interface MediaContact {
  id: string;
  workspaceId?: string;
  outlet: string;
  contactName: string;
  role: string;
  email: string;
  phone?: string;
  beat: string;
  tier: 'Tier 1' | 'Tier 2' | 'Blog / Independent';
  notes?: string;
}

export interface BloggerThemeSettings {
  siteTitle: string;
  tagline: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroButtonText: string;
  heroButtonUrl: string;
  musicCardColumns: 2 | 3 | 4;
  showArtistRoster: boolean;
  showLatestReleases: boolean;
  showNewsSection: boolean;
  showAboutSection: boolean;
  showNewsletterSubscribe: boolean;
  showDemoSubmissionLink: boolean;
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  footerCopyright: string;
  aboutLabelText: string;
  missionText: string;
  visionText: string;
  contactEmail: string;
  demoSubmissionEmail: string;
  featuredReleaseId: string;
  featuredArtistId: string;
  instagramUrl: string;
  spotifyUrl: string;
  youtubeUrl: string;
  xUrl: string;
  featuredVideoTitle: string;
  featuredVideoEmbedUrl: string;
}

export interface BrandGuidelinesData {
  brandVoice: string;
  photographyDirection: string;
  graphicDesignPrinciples: string;
  clearSpaceRules: string;
  minLogoSizePrint: string;
  minLogoSizeDigital: string;
  backgroundRules: string;
  incorrectUsageRules: string[];
}

export interface IndustryVerticalOverride {
  id: string;
  label: string;
  department: 'Artist' | 'Brand';
  enabled: boolean;
  recommendedProductIds?: string[];
  conciergeGuidance?: string;
  featuredNote?: string;
}

export interface IndustryTaxonomyConfig {
  customArtistGenres: string[];
  customArtistRoles: string[];
  customBrandVerticals: string[];
  verticalOverrides: Record<string, IndustryVerticalOverride>;
  updatedAt?: string;
  updatedByUid?: string;
}

export * from './creativeProduction';
export * from './cms';
export * from './concierge';
