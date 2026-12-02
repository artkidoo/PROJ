import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  documentId,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  FolderKanban,
  Home,
  Image as ImageIcon,
  LogOut,
  Menu,
  Music2,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  ClientProfile,
  ClientProject,
  CreativeProduct,
  CreativeResourceDrop,
  InvoiceRecord,
  ProductionActivity,
  ProductionDeliverable,
  ProductionNotification,
  ProductionRevisionRequest,
  ProductionTask,
  ProposalRecord,
  RequestAttachment,
  ResourceAccessHistoryItem,
  ServicePackage,
  Workspace,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { db, functions, storage } from '../../lib/firebase';
import { deriveClientInvoiceStatus, formatMoney } from '../../lib/financeDocuments';
import { ensureClientWorkspace, resolveClientProjectWorkspaceId } from '../../lib/clientWorkspace';
import {
  computeCreativeDepartmentUsageSummary,
  estimateProductionRequestCreditCost,
  isSubscriptionStatusEntitled,
  verifyCheckoutTransaction,
} from '../../lib/subscriptions';
import { defaultCategoryForAudience } from '../../lib/productionCategories';
import { isInternalStoragePath } from '../../lib/productionPromotion';
import keedohubMarkTransparent from '../../assets/images/keedohub_mark_transparent.png';
import {
  ClientStudio,
  StudioAsset,
  StudioContentItem,
  StudioDocument,
  StudioRelease,
} from './ClientStudio';
import {
  AccountSubTab,
  ClientOSMode,
  ClientPrimaryTab,
  ClientTab,
  CreativeDepartmentSubTab,
  DocumentsSubTab,
  formatClientWorkspaceHash,
  formatDynamicRequestBrief,
  getRequestCategoriesForExperience,
  MyWorkSubTab,
  parseClientWorkspaceHash,
  ProductionRequestPrefill,
  resolveClientExperience,
  resolveClientRoute,
  ResolvedClientRoute,
  validatePersonalAccountUpdate,
} from '../../lib/clientOS';
import {
  getDynamicBriefSchema,
  getWorkspaceSpecializationSummary,
} from '../../lib/industryTaxonomy';
import { normalizeAccountType } from '../../lib/accountNormalization';
import {
  splitCurrentAndArchivedDrops,
  subscribeClientCreativeDrops,
  subscribeUserResourceHistory,
} from '../../lib/creativeEcosystem';
import {
  isClientEligibleForProductView,
  isWorkspaceStatusEligible,
  resolveActiveWorkspacePackageIds,
  resolveClientAudienceBucket,
} from '../../lib/creativeProductAccess';
import { ProductionNotificationCenter } from '../common/ProductionNotificationCenter';
import { ClientOnboarding } from './ClientOnboarding';
import { ClientBillingCenter } from './ClientBillingCenter';
import { CheckoutModal, type CheckoutTarget } from '../billing/CheckoutModal';
import { WorkspaceHome } from './WorkspaceHome';
import { WorkspaceSearchModal } from './WorkspaceSearchModal';
import { CreativeDepartmentView } from './CreativeDepartmentView';
import { MyWorkView } from './MyWorkView';
import { DocumentsView } from './DocumentsView';
import { MemberIdCard, MemberVerificationModal } from './MemberIdCard';
import { ensureClientMemberIdRemote, getOrAssignMemberId } from '../../lib/memberIdService';

const STAGE_ORDER = [
  'New Request',
  'Brief Approved',
  'In Production',
  'Internal QA',
  'Client Review',
  'Revision Required',
  'Ready for Delivery',
  'Delivered',
];

function messageFromError(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message);
  return String(error);
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

const PRIMARY_TAB_ICONS: Record<ClientPrimaryTab, React.ComponentType<{ size?: number; className?: string }>> = {
  home: Home,
  'creative-department': Sparkles,
  'my-work': FolderKanban,
  documents: FileText,
  membership: CreditCard,
  account: User,
};

export const ClientWorkspace: React.FC = () => {
  const {
    firebaseUser,
    clientProfile: contextClientProfile,
    isClientProfileLoading,
    clientProfileError,
    refreshClientProfile,
    canAccessAdminCenter,
    setAppMode,
    sendPasswordReset,
    logout,
  } = useApp();

  const [route, setRoute] = useState<ResolvedClientRoute>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseClientWorkspaceHash(window.location.hash, true);
      if (parsed) return parsed;
    }
    return resolveClientRoute('home', true);
  });
  const routeInitSyncedRef = React.useRef(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [workspaceError, setWorkspaceError] = useState('');

  // Production operations collections
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [tasks, setTasks] = useState<ProductionTask[]>([]);
  const [deliverables, setDeliverables] = useState<ProductionDeliverable[]>([]);
  const [revisions, setRevisions] = useState<ProductionRevisionRequest[]>([]);
  const [activity, setActivity] = useState<ProductionActivity[]>([]);
  const [loading, setLoading] = useState(true);

  // Studio subcollections (shared across Home + Creative Department + Documents + Account)
  const [studioReleases, setStudioReleases] = useState<StudioRelease[]>([]);
  const [studioContentItems, setStudioContentItems] = useState<StudioContentItem[]>([]);
  const [studioAssets, setStudioAssets] = useState<StudioAsset[]>([]);
  const [studioDocuments, setStudioDocuments] = useState<StudioDocument[]>([]);
  const [studioLoading, setStudioLoading] = useState(true);
  const [studioError, setStudioError] = useState('');

  // Server-governed Commercial Invoices & Proposals
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);

  const [error, setError] = useState('');

  // Creative request submission & tracking state
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestTitle, setRequestTitle] = useState('');
  const [requestDescription, setRequestDescription] = useState('');
  const [requestRequirements, setRequestRequirements] = useState('');
  const [requestReferences, setRequestReferences] = useState('');
  const [requestFiles, setRequestFiles] = useState<File[]>([]);
  const [requestCategory, setRequestCategory] = useState<string>(defaultCategoryForAudience(true));
  const [requestDueDate, setRequestDueDate] = useState('');
  const [requestIntendedUse, setRequestIntendedUse] = useState('');
  const [requestTargetPlatforms, setRequestTargetPlatforms] = useState<string[]>([]);
  const [requestDeliverableTypes, setRequestDeliverableTypes] = useState<string[]>([]);
  const [requestPackagingSpec, setRequestPackagingSpec] = useState('');
  const [requestLinkedProductId, setRequestLinkedProductId] = useState('');
  const [requestLinkedProductTitle, setRequestLinkedProductTitle] = useState('');
  const [requestLinkedReleaseId, setRequestLinkedReleaseId] = useState('');
  const [industryBriefAnswers, setIndustryBriefAnswers] = useState<Record<string, string>>({});
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  const [deliverableStatusFilter, setDeliverableStatusFilter] = useState<'all' | 'awaiting' | 'approved' | 'revisions'>('all');
  const [selectedProject, setSelectedProject] = useState<ClientProject | null>(null);
  const [archivedProjectIds, setArchivedProjectIds] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [conciergeTargetProductId, setConciergeTargetProductId] = useState('');

  // Connected Phase 4 Resource Ecosystem & Studio Package Entitlements
  const [activeServices, setActiveServices] = useState<ServicePackage[]>([]);
  const [publishedProductsByKey, setPublishedProductsByKey] = useState<Record<string, CreativeProduct[]>>({});
  const [creativeDrops, setCreativeDrops] = useState<CreativeResourceDrop[]>([]);
  const [resourceHistory, setResourceHistory] = useState<ResourceAccessHistoryItem[]>([]);
  const [requestSuccessSummary, setRequestSuccessSummary] = useState<{
    title: string;
    category: string;
    filesCount: number;
    dueDate: string;
  } | null>(null);

  const [profileState, setProfileState] = useState<'loading' | 'required' | 'complete' | 'error'>('loading');
  const [profileError, setProfileError] = useState('');
  const [profileCheck, setProfileCheck] = useState(0);

  // Separated Personal Account Profile & Settings state
  const [editNameValue, setEditNameValue] = useState('');
  const [savingAccountName, setSavingAccountName] = useState(false);
  const [uploadingProfileImage, setUploadingProfileImage] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');
  const [accountError, setAccountError] = useState('');
  const [sendingResetEmail, setSendingResetEmail] = useState(false);

  // Phase 7 Online Checkout & Payment Return Verification
  const [invoiceCheckoutTarget, setInvoiceCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [paymentReturnBanner, setPaymentReturnBanner] = useState('');
  const [verifyMemberModalId, setVerifyMemberModalId] = useState<string | null>(null);

  useEffect(() => {
    if (canAccessAdminCenter) {
      setAppMode('workspace');
    }
  }, [canAccessAdminCenter, setAppMode]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, []);

  useEffect(() => {
    if (!activeWorkspace?.id) {
      setArchivedProjectIds([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`keedohub_archived_projects_${activeWorkspace.id}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setArchivedProjectIds(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []);
    } catch {
      setArchivedProjectIds([]);
    }
  }, [activeWorkspace?.id]);

  const toggleArchiveProject = (projectId: string) => {
    if (!activeWorkspace?.id) return;
    setArchivedProjectIds(prev => {
      const next = prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId];
      try {
        window.localStorage.setItem(`keedohub_archived_projects_${activeWorkspace.id}`, JSON.stringify(next));
      } catch {
        // Ignore restricted storage mode
      }
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    if (!firebaseUser) {
      setClientProfile(null);
      setProfileState('error');
      setProfileError('Sign in to access your client workspace.');
      return () => {
        active = false;
      };
    }

    if (isClientProfileLoading) {
      setProfileState('loading');
      setProfileError('');
      return () => {
        active = false;
      };
    }

    if (clientProfileError) {
      setProfileState('error');
      setProfileError(clientProfileError);
      return () => {
        active = false;
      };
    }

    if (!contextClientProfile || contextClientProfile.onboardingComplete !== true) {
      setClientProfile(null);
      setActiveWorkspace(null);
      setProjects([]);
      setTasks([]);
      setDeliverables([]);
      setRevisions([]);
      setActivity([]);
      setProfileState('required');
      setProfileError('');
      return () => {
        active = false;
      };
    }

    setEditNameValue(contextClientProfile.displayName || firebaseUser.displayName || '');

    if (contextClientProfile.workspaceId) {
      setClientProfile(contextClientProfile);
      setProfileError('');
      setProfileState('complete');
      return () => {
        active = false;
      };
    }

    setProfileState('loading');
    setProfileError('');
    setClientProfile(contextClientProfile);
    void ensureClientWorkspace(firebaseUser.uid)
      .then((workspace: Workspace) => {
        if (!active) return;
        setClientProfile({ ...contextClientProfile, workspaceId: workspace.id });
        setProfileState('complete');
      })
      .catch((workspaceErr: Error) => {
        if (!active) return;
        setProfileError(messageFromError(workspaceErr));
        setProfileState('error');
      });

    return () => {
      active = false;
    };
  }, [firebaseUser, contextClientProfile, isClientProfileLoading, clientProfileError, profileCheck]);

  // Load the single primary workspace for this account.
  useEffect(() => {
    if (!firebaseUser || profileState !== 'complete' || !clientProfile?.workspaceId) {
      setActiveWorkspace(null);
      setWorkspaceError('');
      return;
    }
    setWorkspaceError('');
    const workspaceRef = doc(db, 'workspaces', clientProfile.workspaceId);
    const unsub = onSnapshot(
      workspaceRef,
      snapshot => {
        if (!snapshot.exists()) {
          setActiveWorkspace(null);
          setWorkspaceError('Your workspace could not be found. Contact KeedoHub support.');
          return;
        }
        const data = snapshot.data() as Workspace;
        if (data.ownerId !== firebaseUser.uid) {
          setActiveWorkspace(null);
          setWorkspaceError('You do not own this workspace. Contact KeedoHub support.');
          return;
        }
        setActiveWorkspace({ ...data, id: snapshot.id } as Workspace);
      },
      err => setWorkspaceError(messageFromError(err)),
    );
    return () => unsub();
  }, [firebaseUser, profileState, clientProfile?.workspaceId]);

  const ensuredMemberRegistryRef = React.useRef<string>('');
  useEffect(() => {
    if (!firebaseUser || profileState !== 'complete' || !activeWorkspace || !clientProfile) return;
    if (contextClientProfile?.status === 'Suspended') return;
    const syncKey = `${firebaseUser.uid}:${clientProfile.accountType}:${clientProfile.memberId || ''}`;
    if (ensuredMemberRegistryRef.current === syncKey) return;
    ensuredMemberRegistryRef.current = syncKey;

    let active = true;
    void ensureClientMemberIdRemote(clientProfile.accountType, firebaseUser.uid).then(reserved => {
      if (!active || !reserved?.memberId) return;
      setClientProfile(prev => {
        if (!prev) return prev;
        if (
          prev.memberId === reserved.memberId &&
          prev.memberSince === reserved.memberSince &&
          prev.membershipTier === reserved.membershipTier
        ) {
          return prev;
        }
        return {
          ...prev,
          memberId: reserved.memberId,
          memberSince: reserved.memberSince || prev.memberSince,
          membershipTier: reserved.membershipTier || prev.membershipTier,
        };
      });
    });

    return () => {
      active = false;
    };
  }, [
    firebaseUser,
    profileState,
    activeWorkspace,
    clientProfile?.accountType,
    clientProfile?.memberId,
    contextClientProfile?.status,
  ]);

  // Load workspace studio subcollections once for Overview + Artist/Brand OS sections.
  useEffect(() => {
    if (!activeWorkspace || contextClientProfile?.status === 'Suspended') {
      setStudioReleases([]);
      setStudioContentItems([]);
      setStudioAssets([]);
      setStudioDocuments([]);
      setStudioLoading(false);
      return;
    }
    if (activeWorkspace.status === 'Paused' || activeWorkspace.status === 'Archived') {
      setStudioLoading(false);
      setStudioError(`This workspace is ${activeWorkspace.status.toLowerCase()} and its creative records are temporarily unavailable.`);
      return;
    }

    setStudioLoading(true);
    setStudioError('');
    const base = doc(db, 'workspaces', activeWorkspace.id);
    const unsubscribers = [
      onSnapshot(
        collection(base, 'releases'),
        snapshot => {
          setStudioReleases(
            snapshot.docs.map(item => {
              const data = item.data();
              const status: StudioRelease['status'] = ['Draft', 'Scheduled', 'Live', 'Archived'].includes(data.status)
                ? data.status
                : data.distributionStatus === 'Live'
                  ? 'Live'
                  : data.distributionStatus === 'Scheduled'
                    ? 'Scheduled'
                    : 'Draft';
              return {
                id: item.id,
                ...data,
                type: ['Single', 'EP', 'Album'].includes(data.type) ? data.type : 'Single',
                releaseDate: data.releaseDate || data.plannedReleaseDate || '',
                trackList: data.trackList || data.releaseNotes || '',
                streamingUrl: data.streamingUrl || data.publicUrl || '',
                status,
              } as StudioRelease;
            }),
          );
          setStudioLoading(false);
        },
        err => {
          setStudioError(messageFromError(err));
          setStudioLoading(false);
        },
      ),
      onSnapshot(
        collection(base, 'contentItems'),
        snapshot => {
          setStudioContentItems(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as StudioContentItem)));
          setStudioLoading(false);
        },
        err => {
          setStudioError(messageFromError(err));
          setStudioLoading(false);
        },
      ),
      onSnapshot(
        query(collection(base, 'brandAssets'), where('isInternal', '==', false)),
        snapshot => {
          setStudioAssets(
            snapshot.docs
              .map(item => ({ id: item.id, ...item.data() } as StudioAsset))
              .filter(asset => !isInternalStoragePath(asset.storagePath)),
          );
          setStudioLoading(false);
        },
        err => {
          setStudioError(messageFromError(err));
          setStudioLoading(false);
        },
      ),
      onSnapshot(
        collection(base, 'documents'),
        snapshot => {
          setStudioDocuments(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as StudioDocument)));
          setStudioLoading(false);
        },
        err => {
          setStudioError(messageFromError(err));
          setStudioLoading(false);
        },
      ),
    ];
    return () => unsubscribers.forEach(unsubscribe => unsubscribe());
  }, [activeWorkspace]);

  // Load read-only Commercial Invoices & Proposals for active workspace
  useEffect(() => {
    if (!firebaseUser || !activeWorkspace || contextClientProfile?.status === 'Suspended') {
      setInvoices([]);
      setProposals([]);
      return;
    }
    if (activeWorkspace.status === 'Paused' || activeWorkspace.status === 'Archived') {
      setInvoices([]);
      setProposals([]);
      return;
    }
    const uid = firebaseUser.uid;
    const unsubInvoices = onSnapshot(
      query(
        collection(db, 'invoices'),
        where('clientUid', '==', uid),
        where('workspaceId', '==', activeWorkspace.id),
        where('status', 'in', ['Issued', 'Partially Paid', 'Paid', 'Overdue', 'Void']),
      ),
      snapshot => {
        const rows = snapshot.docs
          .map(item => ({ id: item.id, ...item.data() } as InvoiceRecord))
          .sort((a, b) => (b.issueDate || b.createdAt || '').localeCompare(a.issueDate || a.createdAt || ''));
        setInvoices(rows);
      },
      err => setError(messageFromError(err)),
    );
    const unsubProposals = onSnapshot(
      query(
        collection(db, 'proposals'),
        where('clientUid', '==', uid),
        where('workspaceId', '==', activeWorkspace.id),
        where('status', 'in', [
          'Issued',
          'Sent',
          'Under Review',
          'Revision Requested',
          'Approved',
          'Declined',
          'Expired',
        ]),
      ),
      snapshot => {
        const rows = snapshot.docs
          .map(item => ({ id: item.id, ...item.data() } as ProposalRecord))
          .sort((a, b) => (b.issueDate || b.createdAt || '').localeCompare(a.issueDate || a.createdAt || ''));
        setProposals(rows);
      },
      err => setError(messageFromError(err)),
    );
    return () => {
      unsubInvoices();
      unsubProposals();
    };
  }, [firebaseUser, activeWorkspace, contextClientProfile?.status]);

  // Phase 5 Artist OS / Brand OS Switching & Experience Resolution
  const [experienceOverride, setExperienceOverride] = useState<ClientOSMode | null>(() => {
    try {
      const stored = window.localStorage.getItem(`keedohub_os_mode_${firebaseUser?.uid || 'guest'}`);
      if (stored === 'artist' || stored === 'brand') return stored;
    } catch {
      // Ignore local storage error
    }
    return null;
  });

  const handleSetExperienceOverride = (mode: ClientOSMode | null) => {
    setExperienceOverride(mode);
    try {
      if (mode) {
        window.localStorage.setItem(`keedohub_os_mode_${firebaseUser?.uid || 'guest'}`, mode);
      } else {
        window.localStorage.removeItem(`keedohub_os_mode_${firebaseUser?.uid || 'guest'}`);
      }
    } catch {
      // Ignore local storage error
    }
  };

  const experience = useMemo(
    () => resolveClientExperience(clientProfile?.accountType, activeWorkspace?.type, experienceOverride),
    [clientProfile?.accountType, activeWorkspace?.type, experienceOverride],
  );

  // Phase 4 / Phase 5 Connected Studio Packages, Resource Drops, History & Published Products
  const clientBucket = useMemo(
    () => resolveClientAudienceBucket(experience.isArtist ? 'Artist' : 'Brand', activeWorkspace?.type),
    [experience.isArtist, activeWorkspace?.type],
  );

  const allowedQueryAudiences = useMemo(
    () =>
      clientBucket === 'Artist'
        ? (['Artist'] as const)
        : (['Brand', 'Business', 'Brand & Business'] as const),
    [clientBucket],
  );

  useEffect(() => {
    if (!activeWorkspace?.id || clientProfile?.onboardingComplete !== true || contextClientProfile?.status === 'Suspended') {
      setActiveServices([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'services'), where('isActive', '==', true)),
      snap => {
        setActiveServices(snap.docs.map(d => ({ id: d.id, ...d.data() } as ServicePackage)));
      },
      () => setActiveServices([]),
    );
    return () => unsub();
  }, [activeWorkspace?.id, clientProfile?.onboardingComplete, contextClientProfile?.status]);

  const activeServicePackageIds = useMemo(
    () => new Set(activeServices.map(s => s.id)),
    [activeServices],
  );

  const validPackageIds = useMemo(() => {
    if (!activeWorkspace) return [];
    return resolveActiveWorkspacePackageIds({
      workspaceId: activeWorkspace.id,
      workspaceStatus: activeWorkspace.status,
      contractedPackageIds: activeWorkspace.contractedPackageIds,
      activePackageIds: activeWorkspace.activePackageIds,
      activeServicePackageIds,
      packageEntitlements: activeWorkspace.packageEntitlements,
    });
  }, [activeWorkspace, activeServicePackageIds]);

  useEffect(() => {
    if (
      !activeWorkspace?.id ||
      clientProfile?.onboardingComplete !== true ||
      contextClientProfile?.status === 'Suspended' ||
      !isWorkspaceStatusEligible(activeWorkspace.status)
    ) {
      setPublishedProductsByKey({});
      return;
    }
    const unsubs: Array<() => void> = [];
    for (const aud of allowedQueryAudiences) {
      const openKey = `open:${aud}`;
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'creativeProducts'),
            where('status', '==', 'Published'),
            where('audience', '==', aud),
            where('accessType', 'in', ['Free', 'RequestRequired']),
          ),
          snap => {
            setPublishedProductsByKey(prev => ({
              ...prev,
              [openKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
            }));
          },
          () => {},
        ),
      );
      const unlockedKey = `unlocked:${aud}`;
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'creativeProducts'),
            where('status', '==', 'Published'),
            where('audience', '==', aud),
            where('unlockedByDefault', '==', true),
          ),
          snap => {
            setPublishedProductsByKey(prev => ({
              ...prev,
              [unlockedKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
            }));
          },
          () => {},
        ),
      );
      const assignedKey = `assigned:${aud}`;
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'creativeProducts'),
            where('status', '==', 'Published'),
            where('audience', '==', aud),
            where('assignedWorkspaceIds', 'array-contains', activeWorkspace.id),
          ),
          snap => {
            setPublishedProductsByKey(prev => ({
              ...prev,
              [assignedKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
            }));
          },
          () => {},
        ),
      );
      const purchasableKey = `purchasable:${aud}`;
      unsubs.push(
        onSnapshot(
          query(
            collection(db, 'creativeProducts'),
            where('status', '==', 'Published'),
            where('audience', '==', aud),
            where('isPurchasable', '==', true),
          ),
          snap => {
            setPublishedProductsByKey(prev => ({
              ...prev,
              [purchasableKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
            }));
          },
          () => {},
        ),
      );
      if (
        isSubscriptionStatusEntitled(activeWorkspace.activeSubscriptionStatus) &&
        Array.isArray(activeWorkspace.subscriptionEntitledCategories) &&
        activeWorkspace.subscriptionEntitledCategories.length > 0
      ) {
        const subCatKey = `subcat:${aud}`;
        unsubs.push(
          onSnapshot(
            query(
              collection(db, 'creativeProducts'),
              where('status', '==', 'Published'),
              where('audience', '==', aud),
              where('category', 'in', activeWorkspace.subscriptionEntitledCategories.slice(0, 10)),
            ),
            snap => {
              setPublishedProductsByKey(prev => ({
                ...prev,
                [subCatKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
              }));
            },
            () => {},
          ),
        );
      }
      const unlockedProductIds = Array.from(
        new Set([
          ...(Array.isArray(activeWorkspace.purchasedProductIds) ? activeWorkspace.purchasedProductIds : []),
          ...(isSubscriptionStatusEntitled(activeWorkspace.activeSubscriptionStatus) &&
          Array.isArray(activeWorkspace.subscriptionEntitledProductIds)
            ? activeWorkspace.subscriptionEntitledProductIds
            : []),
        ]),
      ).filter(Boolean);
      if (unlockedProductIds.length > 0) {
        const unlockedIdsKey = `unlockedIds:${aud}`;
        unsubs.push(
          onSnapshot(
            query(
              collection(db, 'creativeProducts'),
              where('status', '==', 'Published'),
              where('audience', '==', aud),
              where(documentId(), 'in', unlockedProductIds.slice(0, 30)),
            ),
            snap => {
              setPublishedProductsByKey(prev => ({
                ...prev,
                [unlockedIdsKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
              }));
            },
            () => {},
          ),
        );
      }
      for (const pkgId of validPackageIds) {
        const pkgKey = `pkg:${aud}:${pkgId}`;
        unsubs.push(
          onSnapshot(
            query(
              collection(db, 'creativeProducts'),
              where('status', '==', 'Published'),
              where('audience', '==', aud),
              where('accessType', '==', 'IncludedInPackage'),
              where('includedPackageIds', 'array-contains', pkgId),
            ),
            snap => {
              setPublishedProductsByKey(prev => ({
                ...prev,
                [pkgKey]: snap.docs.map(d => ({ id: d.id, ...d.data() } as CreativeProduct)),
              }));
            },
            () => {},
          ),
        );
      }
    }
    return () => unsubs.forEach(u => u());
  }, [
    activeWorkspace?.id,
    activeWorkspace?.status,
    activeWorkspace?.activeSubscriptionStatus,
    activeWorkspace?.subscriptionEntitledCategories,
    activeWorkspace?.subscriptionEntitledProductIds,
    activeWorkspace?.purchasedProductIds,
    clientProfile?.onboardingComplete,
    contextClientProfile?.status,
    allowedQueryAudiences,
    validPackageIds,
  ]);

  const publishedProducts = useMemo(() => {
    if (!activeWorkspace) return [];
    const merged = new Map<string, CreativeProduct>();
    for (const rows of Object.values(publishedProductsByKey)) {
      for (const p of rows) merged.set(p.id, p);
    }
    return Array.from(merged.values()).filter(product =>
      isClientEligibleForProductView({
        product,
        clientBucket,
        workspaceId: activeWorkspace.id,
        workspaceStatus: activeWorkspace.status,
        contractedPackageIds: activeWorkspace.contractedPackageIds,
        activePackageIds: activeWorkspace.activePackageIds,
        activeServicePackageIds,
        packageEntitlements: activeWorkspace.packageEntitlements,
        purchasedProductIds: activeWorkspace.purchasedProductIds,
        activeSubscription: activeWorkspace.activeSubscriptionStatus
          ? {
              status: activeWorkspace.activeSubscriptionStatus,
              expiresAt: activeWorkspace.subscriptionExpiresAt,
              planId: activeWorkspace.activeSubscriptionPlanId,
              entitledProductIds: activeWorkspace.subscriptionEntitledProductIds,
              entitledCategories: activeWorkspace.subscriptionEntitledCategories,
            }
          : null,
      }),
    );
  }, [publishedProductsByKey, activeWorkspace, clientBucket, activeServicePackageIds]);

  useEffect(() => {
    if (
      !activeWorkspace?.id ||
      clientProfile?.onboardingComplete !== true ||
      contextClientProfile?.status === 'Suspended' ||
      !isWorkspaceStatusEligible(activeWorkspace.status)
    ) {
      setCreativeDrops([]);
      return;
    }
    return subscribeClientCreativeDrops([...allowedQueryAudiences], setCreativeDrops);
  }, [activeWorkspace?.id, activeWorkspace?.status, clientProfile?.onboardingComplete, contextClientProfile?.status, allowedQueryAudiences]);

  const activeDrops = useMemo(
    () => splitCurrentAndArchivedDrops(creativeDrops, clientBucket).currentDrops,
    [creativeDrops, clientBucket],
  );

  useEffect(() => {
    if (!firebaseUser?.uid || contextClientProfile?.status === 'Suspended') {
      setResourceHistory([]);
      return;
    }
    return subscribeUserResourceHistory(firebaseUser.uid, setResourceHistory);
  }, [firebaseUser?.uid, contextClientProfile?.status]);

  // Load projects, tasks, deliverables, revisions, activity for the single workspace.
  useEffect(() => {
    setError('');
    let cancelled = false;
    let activeProjectsUnsub: (() => void) | undefined;
    let childUnsubscribers: (() => void)[] = [];

    if (!firebaseUser) {
      setLoading(false);
      setError('Sign in to view your client workspace.');
      return;
    }
    if (!activeWorkspace || contextClientProfile?.status === 'Suspended') {
      setLoading(false);
      return;
    }
    const uid = firebaseUser.uid;

    const handleProjectsSnapshot = (docs: Array<{ id: string; data: () => Record<string, any> }>) => {
      if (cancelled) return;
      setLoading(true);
      const clientProjects = docs.map(item => {
        const data = item.data();
        return {
          id: item.id,
          ...data,
          workspaceId: resolveClientProjectWorkspaceId(data.workspaceId, clientProfile?.workspaceId),
        } as ClientProject;
      });
      setProjects(clientProjects);
      childUnsubscribers.forEach(unsubscribe => unsubscribe());
      childUnsubscribers = [];
      setTasks([]);
      setDeliverables([]);
      setRevisions([]);
      setActivity([]);

      const scopedProjects = clientProjects.filter(project => project.workspaceId === activeWorkspace.id);
      if (scopedProjects.length === 0) {
        setLoading(false);
        return;
      }

      const receivedListeners = new Set<string>();
      const totalListeners = scopedProjects.length * 4;
      const finishInitialLoad = (listenerId: string) => {
        receivedListeners.add(listenerId);
        if (receivedListeners.size >= totalListeners) setLoading(false);
      };

      for (const project of scopedProjects) {
        const projectRef = doc(db, 'clientProjects', project.id);
        childUnsubscribers.push(
          onSnapshot(
            query(
              collection(projectRef, 'tasks'),
              where('clientVisible', '==', true),
              where('clientUid', '==', uid),
              where('projectId', '==', project.id),
            ),
            snapshot => {
              const rows = snapshot.docs.map(item => ({ id: item.id, ...item.data() } as ProductionTask));
              setTasks(previous => [...previous.filter(task => task.projectId !== project.id), ...rows]);
              finishInitialLoad(`${project.id}:tasks`);
            },
            err => {
              setError(messageFromError(err));
              setLoading(false);
            },
          ),
          onSnapshot(
            query(
              collection(projectRef, 'deliverables'),
              where('isClientPublished', '==', true),
              where('clientUid', '==', uid),
              where('projectId', '==', project.id),
            ),
            snapshot => {
              const rows = snapshot.docs.map(item => ({ id: item.id, ...item.data() } as ProductionDeliverable));
              setDeliverables(previous => [...previous.filter(item => item.projectId !== project.id), ...rows]);
              finishInitialLoad(`${project.id}:deliverables`);
            },
            err => {
              setError(messageFromError(err));
              setLoading(false);
            },
          ),
          onSnapshot(
            query(
              collection(projectRef, 'revisionRequests'),
              where('clientUid', '==', uid),
              where('projectId', '==', project.id),
            ),
            snapshot => {
              const rows = snapshot.docs.map(item => ({ id: item.id, ...item.data() } as ProductionRevisionRequest));
              setRevisions(previous => [...previous.filter(item => item.projectId !== project.id), ...rows]);
              finishInitialLoad(`${project.id}:revisions`);
            },
            err => {
              setError(messageFromError(err));
              setLoading(false);
            },
          ),
          onSnapshot(
            query(
              collection(projectRef, 'activity'),
              where('clientVisible', '==', true),
              where('projectId', '==', project.id),
            ),
            snapshot => {
              const rows = snapshot.docs.map(item => ({ id: item.id, ...item.data() } as ProductionActivity));
              setActivity(previous => [...previous.filter(item => item.projectId !== project.id), ...rows]);
              finishInitialLoad(`${project.id}:activity`);
            },
            err => {
              setError(messageFromError(err));
              setLoading(false);
            },
          ),
        );
      }
    };

    activeProjectsUnsub = onSnapshot(
      query(
        collection(db, 'clientProjects'),
        where('clientUid', '==', uid),
        where('workspaceId', '==', activeWorkspace.id),
      ),
      snapshot => handleProjectsSnapshot(snapshot.docs),
      err => {
        setError(messageFromError(err));
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
      activeProjectsUnsub?.();
      childUnsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [firebaseUser, clientProfile?.workspaceId, activeWorkspace, contextClientProfile?.status]);

  const availableRequestCategories = useMemo(
    () => getRequestCategoriesForExperience(experience.isArtist),
    [experience.isArtist],
  );

  const workspaceProjects = useMemo(
    () => projects.filter(project => project.workspaceId === activeWorkspace?.id),
    [projects, activeWorkspace],
  );
  const workspaceProjectIds = useMemo(() => new Set(workspaceProjects.map(project => project.id)), [workspaceProjects]);
  const workspaceDeliverables = useMemo(
    () => deliverables.filter(deliverable => workspaceProjectIds.has(deliverable.projectId)),
    [deliverables, workspaceProjectIds],
  );
  const awaitingDeliverables = useMemo(
    () =>
      workspaceDeliverables.filter(
        d => d.reviewStatus === 'Awaiting Review' || d.reviewStatus === 'Revised - Awaiting Review',
      ),
    [workspaceDeliverables],
  );
  const workspaceRevisions = useMemo(
    () => revisions.filter(revision => workspaceProjectIds.has(revision.projectId)),
    [revisions, workspaceProjectIds],
  );
  const workspaceActivity = useMemo(
    () => activity.filter(item => workspaceProjectIds.has(item.projectId)),
    [activity, workspaceProjectIds],
  );
  const requestsByProject = useMemo(() => {
    const grouped = new Map<string, ProductionRevisionRequest[]>();
    for (const revision of [...workspaceRevisions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))) {
      const current = grouped.get(revision.projectId) || [];
      current.push(revision);
      grouped.set(revision.projectId, current);
    }
    return grouped;
  }, [workspaceRevisions]);

  const clarificationRequestsCount = useMemo(
    () => workspaceProjects.filter(p => p.requestStatus === 'Clarification Requested').length,
    [workspaceProjects],
  );

  const unpaidInvoicesCount = useMemo(
    () =>
      invoices.filter(
        inv => deriveClientInvoiceStatus(inv) !== 'Paid' && inv.status !== 'Void' && (inv.balanceDue ?? 0) > 0,
      ).length,
    [invoices],
  );

  const pendingProposalsCount = useMemo(
    () => proposals.filter(prop => ['Issued', 'Sent', 'Under Review'].includes(prop.status)).length,
    [proposals],
  );

  const myWorkAttentionCount = clarificationRequestsCount + awaitingDeliverables.length;
  const documentsAttentionCount = pendingProposalsCount + unpaidInvoicesCount;

  const applyRoute = (nextRoute: ResolvedClientRoute, syncHash = true) => {
    const safeRoute: ResolvedClientRoute =
      !experience.isArtist && nextRoute.creativeDeptTab === 'planning' && nextRoute.creativePlanningView === 'releases'
        ? { ...nextRoute, creativePlanningView: 'content' }
        : nextRoute;
    setRoute(safeRoute);
    if (syncHash && typeof window !== 'undefined' && !window.location.hash.startsWith('#/admin')) {
      const targetHash = formatClientWorkspaceHash(safeRoute);
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  };

  useEffect(() => {
    if (!activeWorkspace) return;
    if (!routeInitSyncedRef.current) {
      routeInitSyncedRef.current = true;
      const initialParsed =
        typeof window !== 'undefined'
          ? parseClientWorkspaceHash(window.location.hash, experience.isArtist)
          : null;
      if (initialParsed) {
        setRoute(initialParsed);
      } else if (!experience.isArtist && route.creativePlanningView === 'releases') {
        setRoute(prev => ({ ...prev, creativePlanningView: 'content' }));
      }
    } else if (!experience.isArtist && route.creativeDeptTab === 'planning' && route.creativePlanningView === 'releases') {
      setRoute(prev => ({ ...prev, creativePlanningView: 'content' }));
    }
  }, [activeWorkspace, experience.isArtist, route.creativeDeptTab, route.creativePlanningView]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      const parsed = parseClientWorkspaceHash(window.location.hash, experience.isArtist);
      if (parsed) {
        setRoute(parsed);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [experience.isArtist]);

  const activeNavItem = useMemo(() => {
    if (route.primaryTab === 'account') {
      return experience.accountNavItem;
    }
    return experience.navGroups[0]?.items.find(item => item.id === route.primaryTab) || experience.navGroups[0].items[0];
  }, [experience.navGroups, experience.accountNavItem, route.primaryTab]);

  const selectTab = (tab: ClientTab) => {
    const resolved = resolveClientRoute(tab, experience.isArtist);
    applyRoute(resolved);
    setMobileMenuOpen(false);
  };

  const setCreativeDeptSubTab = (creativeDeptTab: CreativeDepartmentSubTab) => {
    applyRoute({ ...route, primaryTab: 'creative-department', creativeDeptTab });
  };

  const setCreativePlanningView = (creativePlanningView: 'releases' | 'content') => {
    applyRoute({
      ...route,
      primaryTab: 'creative-department',
      creativeDeptTab: 'planning',
      creativePlanningView: experience.isArtist ? creativePlanningView : 'content',
    });
  };

  const setMyWorkSubTab = (myWorkTab: MyWorkSubTab) => {
    applyRoute({ ...route, primaryTab: 'my-work', myWorkTab });
  };

  const setDocumentsSubTab = (documentsTab: DocumentsSubTab) => {
    applyRoute({ ...route, primaryTab: 'documents', documentsTab });
  };

  const setAccountSubTab = (accountTab: AccountSubTab) => {
    applyRoute({ ...route, primaryTab: 'account', accountTab });
  };

  const dynamicPlatformOptions = useMemo(() => {
    if (experience.isArtist) {
      return [
        'Spotify Canvas (1080×1920)',
        'Spotify Cover & Header (3000×3000 / 2660×1140)',
        'Apple Music Cover & Motion',
        'YouTube Music (1280×720 / 2560×1440)',
        'Audiomack',
        'Boomplay',
        'Instagram / TikTok Reels (9:16)',
      ];
    }
    return [
      'A4 / US Letter Print & Digital PDF',
      'Instagram & LinkedIn Feed / Carousel',
      'Corporate Web & Landing Banners',
      '16:9 Presentation / Pitch Deck',
      'CMYK 300 DPI Press Print',
      'Email Signature & Stationery',
    ];
  }, [experience.isArtist]);

  const dynamicDeliverableOptions = useMemo(() => {
    const cat = requestCategory.toLowerCase();
    if (experience.isArtist) {
      if (cat.includes('cover') || cat.includes('streaming')) {
        return [
          '3000×3000 Master Cover Artwork',
          'Explicit & Clean Artwork Variants',
          'Spotify Canvas / 9:16 Loop',
          'Apple & YouTube DSP Headers',
          'Out-Now & Countdown Promo Pack',
          'Tracklist Back Sleeve / Lyrics Card',
        ];
      }
      return [
        'Artist EPK / Press Kit PDF',
        'Booking & Press Photos Layout',
        'Tour / Show Poster & Flyer',
        '9:16 Release Teaser Video / Motion',
        'Social Rollout Carousel Kit',
      ];
    }
    if (cat.includes('brand') || cat.includes('card')) {
      return [
        'Primary & Secondary Logo Lockups (SVG/PDF)',
        'Brand Guidelines & Usage Deck',
        'Business Cards (Print CMYK 300 DPI)',
        'Official Letterhead & Email Signature',
        'Social Avatars & Cover System',
      ];
    }
    return [
      'Company Profile Deck',
      'Commercial Proposal / Quotation Template',
      'Branded Invoice & Receipt Suite',
      'Tri-Fold / Digital Brochure',
      'Paid Social & Launch Banners',
    ];
  }, [experience.isArtist, requestCategory]);

  const specializationSummary = useMemo(
    () =>
      getWorkspaceSpecializationSummary({
        isArtist: experience.isArtist,
        workspace: activeWorkspace,
      }),
    [experience.isArtist, activeWorkspace],
  );

  const dynamicBriefSchema = useMemo(
    () =>
      getDynamicBriefSchema({
        isArtist: experience.isArtist,
        category: requestCategory,
        primarySpecialization: specializationSummary.primaryLabel,
        secondarySpecializations: specializationSummary.secondaryLabels,
        roles: specializationSummary.roleOrTypeLabel ? [specializationSummary.roleOrTypeLabel] : [],
      }),
    [experience.isArtist, requestCategory, specializationSummary],
  );

  const openRequestModal = (prefill?: Partial<ProductionRequestPrefill>) => {
    setRequestSuccessSummary(null);
    setError('');
    setRequestTitle(prefill?.title || '');
    const preferredCategory =
      prefill?.category && availableRequestCategories.includes(prefill.category)
        ? prefill.category
        : defaultCategoryForAudience(experience.isArtist);
    setRequestCategory(preferredCategory);
    setRequestDescription(prefill?.description || '');
    setRequestRequirements(prefill?.requirements || '');
    setRequestReferences(prefill?.references || '');
    setRequestDueDate(prefill?.dueDate || '');
    setRequestIntendedUse(prefill?.intendedUse || '');
    setRequestTargetPlatforms(prefill?.targetPlatforms || []);
    setRequestDeliverableTypes(prefill?.requiredDeliverables || []);
    setRequestPackagingSpec(prefill?.packagingSpec || '');
    setRequestLinkedProductId(prefill?.linkedProductId || '');
    setRequestLinkedProductTitle(prefill?.linkedProductTitle || '');
    setRequestLinkedReleaseId(prefill?.linkedReleaseId || '');
    setIndustryBriefAnswers({});
    setRequestFiles([]);
    setRequestOpen(true);
  };

  const handleReviewDeliverable = async (
    deliverable: ProductionDeliverable,
    action: 'approve' | 'reject' | 'revision',
    feedback: string,
  ): Promise<boolean> => {
    const trimmed = feedback.trim();
    if (action !== 'approve' && !trimmed) {
      setError('Add feedback before rejecting or requesting a revision.');
      return false;
    }
    setError('');
    try {
      const functionName =
        action === 'approve'
          ? 'approveProductionDeliverable'
          : action === 'reject'
            ? 'rejectProductionDeliverable'
            : 'requestProductionRevision';
      const callable = httpsCallable(functions, functionName);
      await callable({
        projectId: deliverable.projectId,
        deliverableId: deliverable.id,
        feedback: trimmed,
      });
      return true;
    } catch (err) {
      setError(messageFromError(err));
      return false;
    }
  };

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!requestTitle.trim() || !requestDescription.trim()) {
      setError('Enter a project title and brief.');
      return;
    }
    setRequestSubmitting(true);
    setError('');
    const uploadedPaths: string[] = [];
    try {
      const callable = httpsCallable(functions, 'submitProductionRequest');
      const requestId = crypto.randomUUID();
      const attachments: RequestAttachment[] = [];
      for (const file of requestFiles) {
        if (!activeWorkspace?.id || !firebaseUser?.uid) {
          throw new Error('Workspace must be active before attaching files.');
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100) || 'attachment';
        const storagePath = `workspaces/${activeWorkspace.id}/requests/${firebaseUser.uid}/${requestId}/${safeName}`;
        await uploadBytes(ref(storage, storagePath), file, { contentType: file.type });
        uploadedPaths.push(storagePath);
        attachments.push({ fileName: file.name.slice(0, 120), storagePath, fileType: file.type, fileSize: file.size });
      }
      const linkedRelease = studioReleases.find(r => r.id === requestLinkedReleaseId);
      const formattedIndustryAnswers: Array<{ label: string; value: string }> = [];
      for (const field of dynamicBriefSchema.fields) {
        const val = (industryBriefAnswers[field.id] || '').trim();
        if (val) formattedIndustryAnswers.push({ label: field.label, value: val });
      }
      const specializationContextLabel = [
        specializationSummary.primaryLabel,
        specializationSummary.roleOrTypeLabel,
        ...specializationSummary.secondaryLabels.slice(0, 2),
      ]
        .filter(Boolean)
        .join(' · ');

      const requestBrief = formatDynamicRequestBrief({
        workspaceName: activeWorkspace?.name || clientProfile?.organizationName || 'Client workspace',
        workspaceType: normalizeAccountType(clientProfile?.accountType || activeWorkspace?.type),
        category: requestCategory,
        description: requestDescription,
        requirements: requestRequirements,
        references: requestReferences,
        intendedUse: requestIntendedUse,
        targetPlatforms: requestTargetPlatforms,
        requiredDeliverables: requestDeliverableTypes,
        packagingSpec: requestPackagingSpec,
        linkedProductTitle: requestLinkedProductTitle || (requestLinkedProductId ? `Product ${requestLinkedProductId}` : undefined),
        linkedReleaseTitle: linkedRelease ? `${linkedRelease.title} (${linkedRelease.type})` : undefined,
        specializationContext: specializationContextLabel,
        industryBriefAnswers: formattedIndustryAnswers,
      });
      await callable({
        title: requestTitle.trim(),
        description: requestBrief,
        category: requestCategory,
        dueDate: requestDueDate,
        priority: 'Normal',
        deliverableCount: Math.max(1, requestDeliverableTypes.length),
        workspaceId: activeWorkspace?.id,
        attachments,
      });
      setRequestSuccessSummary({
        title: requestTitle.trim(),
        category: requestCategory,
        filesCount: attachments.length,
        dueDate: requestDueDate,
      });
      setRequestTitle('');
      setRequestDescription('');
      setRequestRequirements('');
      setRequestReferences('');
      setRequestIntendedUse('');
      setRequestTargetPlatforms([]);
      setRequestDeliverableTypes([]);
      setRequestPackagingSpec('');
      setRequestLinkedProductId('');
      setRequestLinkedProductTitle('');
      setRequestLinkedReleaseId('');
      setIndustryBriefAnswers({});
      setRequestFiles([]);
      setRequestDueDate('');
    } catch (err) {
      const cleanupResults = await Promise.allSettled(uploadedPaths.map(path => deleteObject(ref(storage, path))));
      const cleanupFailed = cleanupResults.some(result => result.status === 'rejected');
      setError(`${messageFromError(err)}${cleanupFailed ? ' Some uploaded files could not be cleaned up; contact support.' : ''}`);
    } finally {
      setRequestSubmitting(false);
    }
  };

  const downloadRequestAttachment = async (attachment: RequestAttachment) => {
    try {
      const url = await getDownloadURL(ref(storage, attachment.storagePath));
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = attachment.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (downloadError) {
      setError(messageFromError(downloadError));
    }
  };

  // Verify payment gateway redirect callback parameters cleanly once workspace loads
  useEffect(() => {
    if (!firebaseUser || !activeWorkspace?.id || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const reference =
      params.get('reference') ||
      params.get('trxref') ||
      params.get('tx_ref') ||
      params.get('checkout_ref');
    if (!reference) return;

    const providerParam = params.get('provider');
    const provider =
      providerParam === 'flutterwave'
        ? 'flutterwave'
        : providerParam === 'paystack'
          ? 'paystack'
          : params.get('tx_ref') || params.get('transaction_id')
            ? 'flutterwave'
            : 'paystack';
    const providerTransactionId = params.get('transaction_id') || undefined;

    window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`);

    void verifyCheckoutTransaction({
      reference,
      provider,
      providerTransactionId,
    })
      .then(result => {
        if (result.verified) {
          setPaymentReturnBanner(
            `${result.message}${result.receiptNumber ? ` (Receipt: ${result.receiptNumber})` : ''}`,
          );
          selectTab('membership');
        } else {
          setError(result.message || 'Payment verification did not complete.');
        }
      })
      .catch(err => {
        setError(messageFromError(err));
      });
  }, [firebaseUser, activeWorkspace?.id]);

  const handleSelectNotification = (notification: ProductionNotification) => {
    const type = (notification.type || '').toLowerCase();
    if (type.includes('subscription') || type.includes('payment') || type.includes('membership')) {
      selectTab('membership');
    } else if (type.includes('proposal')) {
      selectTab('proposals');
    } else if (type.includes('invoice')) {
      selectTab('invoices');
    } else if (type.includes('deliverable')) {
      selectTab('deliverables');
    } else if (type.includes('revision')) {
      selectTab('updates');
    } else if (type.includes('request')) {
      selectTab('requests');
    } else {
      selectTab('projects');
    }
  };

  const handleReplyToRequest = async (project: ClientProject, rawMessage: string): Promise<boolean> => {
    const message = rawMessage.trim();
    if (!message) return false;
    setError('');
    try {
      await httpsCallable(functions, 'replyToProductionRequest')({ projectId: project.id, message });
      return true;
    } catch (replyError) {
      setError(messageFromError(replyError));
      return false;
    }
  };

  const savePersonalDisplayName = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!firebaseUser) return;
    setAccountError('');
    setAccountNotice('');
    setSavingAccountName(true);
    try {
      const validated = validatePersonalAccountUpdate(
        editNameValue,
        clientProfile?.photoURL || firebaseUser.photoURL || '',
      );
      const now = new Date().toISOString();
      await updateProfile(firebaseUser, { displayName: validated.displayName });
      await updateDoc(doc(db, 'clientProfiles', firebaseUser.uid), {
        displayName: validated.displayName,
        updatedAt: now,
      });
      await setDoc(
        doc(db, 'users', firebaseUser.uid),
        {
          uid: firebaseUser.uid,
          displayName: validated.displayName,
          updatedAt: now,
        },
        { merge: true },
      );
      setClientProfile(prev => (prev ? { ...prev, displayName: validated.displayName, updatedAt: now } : prev));
      setAccountNotice('Personal display name updated.');
    } catch (err) {
      setAccountError(messageFromError(err));
    } finally {
      setSavingAccountName(false);
    }
  };

  const uploadPersonalAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !firebaseUser || !activeWorkspace) return;
    setAccountError('');
    setAccountNotice('');

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setAccountError('Choose a JPEG, PNG, WebP, GIF, or AVIF image for your account avatar.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE) {
      setAccountError('Avatar image must be smaller than 5 MB.');
      return;
    }

    setUploadingProfileImage(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'avatar.png';
      const storagePath = `workspaces/${activeWorkspace.id}/account/${firebaseUser.uid}/${Date.now()}-${safeName}`;
      const uploaded = await uploadBytes(ref(storage, storagePath), file, { contentType: file.type });
      const downloadUrl = await getDownloadURL(uploaded.ref);
      const validated = validatePersonalAccountUpdate(
        clientProfile?.displayName || firebaseUser.displayName || 'Keedohub Member',
        downloadUrl,
      );
      const now = new Date().toISOString();
      await updateProfile(firebaseUser, { photoURL: validated.photoURL });
      await updateDoc(doc(db, 'clientProfiles', firebaseUser.uid), {
        photoURL: validated.photoURL,
        updatedAt: now,
      });
      await setDoc(
        doc(db, 'users', firebaseUser.uid),
        {
          uid: firebaseUser.uid,
          photoURL: validated.photoURL,
          updatedAt: now,
        },
        { merge: true },
      );
      setClientProfile(prev => (prev ? { ...prev, photoURL: validated.photoURL, updatedAt: now } : prev));
      setAvatarLoadError(false);
      setAccountNotice('Account avatar updated.');
    } catch (err) {
      setAccountError(messageFromError(err));
    } finally {
      setUploadingProfileImage(false);
    }
  };

  const handleTriggerPasswordReset = async () => {
    if (!firebaseUser?.email) return;
    setAccountError('');
    setAccountNotice('');
    setSendingResetEmail(true);
    try {
      await sendPasswordReset(firebaseUser.email);
      setAccountNotice(`Password reset link sent to ${firebaseUser.email}.`);
    } catch (err) {
      setAccountError(messageFromError(err));
    } finally {
      setSendingResetEmail(false);
    }
  };

  if (contextClientProfile?.status === 'Suspended') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080808] px-4">
        <div className="w-full max-w-lg space-y-4 rounded border border-red-500/30 bg-red-950/20 p-6 text-sm text-red-200">
          <p role="alert">This client account is suspended. Contact KeedoHub support for access.</p>
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded border border-red-300/30 px-4 py-2 text-white hover:bg-red-950/40"
          >
            Sign out
          </button>
        </div>
      </main>
    );
  }
  if (profileState === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080808] text-sm text-neutral-400">
        Preparing your secure workspace…
      </main>
    );
  }
  if (profileState === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080808] px-4">
        <div className="w-full max-w-lg space-y-4 border border-red-500/30 bg-red-950/20 p-6 text-sm text-red-200">
          <p role="alert">{profileError}</p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                void refreshClientProfile().finally(() => setProfileCheck(value => value + 1));
              }}
              className="border border-red-300/30 px-4 py-2 text-white"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="border border-[#333] bg-[#141414] px-4 py-2 text-neutral-200 hover:text-white"
            >
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }
  if (profileState === 'required') {
    return (
      <ClientOnboarding
        onComplete={() => {
          void refreshClientProfile().finally(() => setProfileCheck(value => value + 1));
        }}
      />
    );
  }
  if (!activeWorkspace) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080808] px-4">
        <div className="w-full max-w-lg space-y-3 rounded border border-[#292929] bg-[#0C0C0C] p-6 text-sm text-neutral-300">
          {workspaceError ? <p role="alert" className="text-red-300">{workspaceError}</p> : <p>Loading your private workspace…</p>}
          {workspaceError && (
            <button
              type="button"
              onClick={() => {
                void refreshClientProfile().finally(() => setProfileCheck(value => value + 1));
              }}
              className="border border-[#444] px-3 py-2 text-white"
            >
              Retry
            </button>
          )}
        </div>
      </main>
    );
  }

  const accountName = clientProfile?.displayName || firebaseUser?.displayName || 'Workspace Owner';
  const accountAvatar = clientProfile?.photoURL || firebaseUser?.photoURL || '';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0A0A0A] border-r border-[#1A1A1A]">
      <div className="h-16 px-5 border-b border-[#1A1A1A] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={keedohubMarkTransparent}
            alt="KeedoHub Logo"
            referrerPolicy="no-referrer"
            className="h-7 w-7 object-contain bg-transparent shrink-0"
          />
          <span className="text-base font-black tracking-tighter text-white uppercase">
            KEEDOHUB
          </span>
          <span className="text-neutral-700">/</span>
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-300 truncate">
            {experience.departmentLabel} Dept
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-neutral-400 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Unified Workspace Identity & Context Summary */}
      <div className="px-4 py-3.5 border-b border-[#181818] bg-[#0C0C0C] space-y-2.5">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">Workspace</p>
          <p className="mt-0.5 text-sm font-bold text-white truncate">{activeWorkspace.name}</p>
          <p className="mt-0.5 text-[11px] font-mono text-neutral-500 truncate">
            {experience.osTitle} · {activeWorkspace.status || 'Active'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded border border-[#1E1E1E] bg-[#080808] p-0.5">
          <button
            type="button"
            onClick={() => handleSetExperienceOverride('artist')}
            className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded transition-colors ${
              experience.isArtist
                ? 'bg-[#191919] text-white border border-[#FF1E1E]/60 font-semibold'
                : 'text-neutral-500 hover:text-neutral-200 border border-transparent'
            }`}
          >
            Artist
          </button>
          <button
            type="button"
            onClick={() => handleSetExperienceOverride('brand')}
            className={`px-2 py-1 text-[10px] font-mono uppercase tracking-wider rounded transition-colors ${
              !experience.isArtist
                ? 'bg-[#191919] text-white border border-[#FF1E1E]/60 font-semibold'
                : 'text-neutral-500 hover:text-neutral-200 border border-transparent'
            }`}
          >
            Brand
          </button>
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {experience.navGroups.map(group => (
          <div key={group.group}>
            <div className="px-2.5 mb-2 text-[10px] font-mono uppercase tracking-widest text-neutral-500">
              {group.group}
            </div>
            <ul className="space-y-1">
              {group.items.map(item => {
                const Icon = PRIMARY_TAB_ICONS[item.id] || Home;
                const isActive = route.primaryTab === item.id;
                const badgeCount =
                  item.id === 'my-work'
                    ? myWorkAttentionCount
                    : item.id === 'documents'
                      ? documentsAttentionCount
                      : 0;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-xs font-medium transition-colors text-left ${
                        isActive
                          ? 'bg-[#171717] text-white border border-[#2C2C2C]'
                          : 'border border-transparent text-neutral-400 hover:text-white hover:bg-[#111111]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon size={15} className={isActive ? 'text-[#FF1E1E] shrink-0' : 'text-neutral-500 shrink-0'} />
                        <span className="truncate">{item.title}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span className="font-mono text-[10px] tabular-nums text-[#FF1E1E] font-bold shrink-0">
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-[#1A1A1A] p-4 space-y-3 shrink-0 bg-[#080808]">
        <button
          type="button"
          onClick={() => selectTab('account')}
          className={`w-full flex items-center gap-2.5 text-left group rounded p-1.5 transition-colors ${
            route.primaryTab === 'account' ? 'bg-[#151515] border border-[#2C2C2C]' : 'border border-transparent'
          }`}
        >
          {accountAvatar && !avatarLoadError ? (
            <img
              src={accountAvatar}
              alt={accountName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarLoadError(true)}
              className="h-8 w-8 rounded-full border border-[#2E2E2E] object-cover shrink-0"
            />
          ) : (
            <div className="h-8 w-8 rounded-full border border-[#2E2E2E] bg-[#141414] flex items-center justify-center text-neutral-400 shrink-0">
              <User size={14} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate group-hover:text-red-300 transition-colors">
              {accountName}
            </p>
            <p className="text-[11px] font-mono text-neutral-500 truncate">
              Account &amp; Profile
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-1.5 rounded border border-[#242424] bg-[#121212] px-3 py-1.5 text-[11px] font-medium text-neutral-300 hover:text-white hover:border-red-900"
        >
          <LogOut size={12} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  const renderHome = () => (
    <WorkspaceHome
      workspace={activeWorkspace}
      clientProfile={clientProfile}
      accountName={accountName}
      experience={experience}
      projects={workspaceProjects}
      deliverables={workspaceDeliverables}
      revisions={workspaceRevisions}
      activities={workspaceActivity}
      releases={studioReleases}
      contentItems={studioContentItems}
      assets={studioAssets}
      documents={studioDocuments}
      invoices={invoices}
      proposals={proposals}
      recommendedProducts={publishedProducts}
      activeDrops={activeDrops}
      resourceHistory={resourceHistory}
      activeServicePackageIds={activeServicePackageIds}
      loading={loading}
      onSelectTab={selectTab}
      onOpenProductInHub={productId => {
        setConciergeTargetProductId(productId);
        applyRoute({
          ...route,
          primaryTab: 'creative-department',
          creativeDeptTab: 'catalog',
        });
      }}
      onOpenRequestModal={openRequestModal}
      onSelectProject={project => setSelectedProject(project)}
    />
  );

  const renderAccountCenter = () => {
    const accountSubTabs: Array<{
      id: AccountSubTab;
      label: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
    }> = [
      { id: 'profile', label: 'Account & Security', icon: User },
      {
        id: 'identity',
        label: experience.isArtist ? 'Artist Profile' : 'Brand Identity',
        icon: experience.isArtist ? Music2 : Palette,
      },
      {
        id: 'assets',
        label: experience.isArtist ? 'Artist Files & Press Photos' : 'Brand Assets',
        icon: ImageIcon,
      },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1A1A1A] pb-3" role="tablist" aria-label="Account sections">
          {accountSubTabs.map(tab => {
            const Icon = tab.icon;
            const active = route.accountTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setAccountSubTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border border-[#FF1E1E] bg-[#180A0A] text-white'
                    : 'border border-[#242424] bg-[#101010] text-neutral-400 hover:text-white'
                }`}
              >
                <Icon size={13} className={active ? 'text-[#FF1E1E]' : 'text-neutral-500'} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {route.accountTab === 'identity' ? (
          <ClientStudio
            section={experience.isArtist ? 'artist-profile' : 'brand'}
            workspace={activeWorkspace}
            clientProfile={clientProfile}
            uid={firebaseUser?.uid || ''}
            accountName={accountName}
            projects={workspaceProjects}
            deliverables={workspaceDeliverables}
            invoices={invoices}
            proposals={proposals}
            resourceHistory={resourceHistory}
            primaryWorkspaceId={clientProfile?.workspaceId}
            externalData={{
              releases: studioReleases,
              contentItems: studioContentItems,
              assets: studioAssets,
              documents: studioDocuments,
              loading: studioLoading,
              error: studioError,
            }}
            isArtistOverride={experience.isArtist}
            onNavigateSection={target => selectTab(target)}
            onRequestProduction={prefill => openRequestModal(prefill)}
            onPayInvoice={invoice => setInvoiceCheckoutTarget({ mode: 'invoice', invoice })}
          />
        ) : route.accountTab === 'assets' ? (
          <ClientStudio
            section="assets"
            workspace={activeWorkspace}
            clientProfile={clientProfile}
            uid={firebaseUser?.uid || ''}
            accountName={accountName}
            projects={workspaceProjects}
            deliverables={workspaceDeliverables}
            invoices={invoices}
            proposals={proposals}
            resourceHistory={resourceHistory}
            primaryWorkspaceId={clientProfile?.workspaceId}
            externalData={{
              releases: studioReleases,
              contentItems: studioContentItems,
              assets: studioAssets,
              documents: studioDocuments,
              loading: studioLoading,
              error: studioError,
            }}
            isArtistOverride={experience.isArtist}
            onNavigateSection={target => selectTab(target)}
            onRequestProduction={prefill => openRequestModal(prefill)}
            onPayInvoice={invoice => setInvoiceCheckoutTarget({ mode: 'invoice', invoice })}
          />
        ) : (
          <div className="space-y-5">
            <MemberIdCard
              clientProfile={clientProfile}
              workspace={activeWorkspace}
              uid={firebaseUser?.uid || ''}
              accountName={accountName}
              accountAvatar={accountAvatar}
              accountType={experience.isArtist ? 'Artist' : 'Brand'}
              onOpenVerificationPreview={id => setVerifyMemberModalId(id)}
            />
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,.8fr)]">
            <section className="rounded-lg border border-[#222222] bg-[#0C0C0C] p-5 sm:p-6 space-y-6">
              <div className="border-b border-[#1E1E1E] pb-4">
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">Personal Account</p>
                <h2 className="mt-1 text-xl font-bold text-white">Account Profile &amp; Settings</h2>
                <p className="mt-1 text-sm text-neutral-400">
                  Manage your personal display name, account avatar, and sign-in security. Use the tabs above to update your {experience.isArtist ? 'Artist Profile' : 'Brand Identity'} and workspace assets.
                </p>
              </div>

              {accountError && (
                <div role="alert" className="rounded border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
                  {accountError}
                </div>
              )}
              {accountNotice && (
                <div role="status" className="rounded border border-emerald-500/30 bg-emerald-950/20 p-3 text-sm text-emerald-300">
                  {accountNotice}
                </div>
              )}

              {/* Personal Avatar */}
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-[#1E1E1E] bg-[#111] p-4">
                {accountAvatar && !avatarLoadError ? (
                  <img
                    src={accountAvatar}
                    alt={accountName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoadError(true)}
                    className="h-16 w-16 rounded-full border border-[#333] object-cover shrink-0"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full border border-[#333] bg-[#181818] flex items-center justify-center text-neutral-400 shrink-0">
                    <User size={24} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">{accountName}</p>
                  <p className="text-xs font-mono text-neutral-400 truncate">
                    {clientProfile?.email || firebaseUser?.email}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500">JPEG, PNG, WebP, GIF, or AVIF up to 5 MB.</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[#333] bg-[#161616] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#FF1E1E] whitespace-nowrap shrink-0">
                  <Upload size={13} />
                  <span>{uploadingProfileImage ? 'Uploading…' : 'Change Avatar'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={uploadingProfileImage}
                    onChange={event => void uploadPersonalAvatar(event)}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Display Name Form */}
              <form onSubmit={savePersonalDisplayName} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    <span className="mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-neutral-500">
                      Personal Display Name
                    </span>
                    <input
                      required
                      maxLength={100}
                      value={editNameValue}
                      onChange={event => setEditNameValue(event.target.value)}
                      className="w-full rounded border border-[#2E2E2E] bg-[#141414] px-3 py-2.5 text-sm text-white outline-none focus:border-[#FF1E1E]"
                      placeholder="Your full name"
                    />
                  </label>
                  <label>
                    <span className="mb-1.5 block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-neutral-500">
                      Sign-In Email (Read-Only)
                    </span>
                    <input
                      disabled
                      value={clientProfile?.email || firebaseUser?.email || ''}
                      className="w-full rounded border border-[#242424] bg-[#101010] px-3 py-2.5 text-sm text-neutral-500 cursor-not-allowed"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={savingAccountName}
                  className="inline-flex items-center gap-2 rounded bg-[#FF1E1E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                >
                  <span>{savingAccountName ? 'Saving…' : 'Save Account Profile'}</span>
                </button>
              </form>
            </section>

            <aside className="space-y-5">
              <section className="rounded-lg border border-[#222222] bg-[#0C0C0C] p-5 space-y-3">
                <div className="flex items-center gap-2 text-white">
                  <ShieldCheck size={16} className="text-[#FF1E1E]" />
                  <h3 className="text-sm font-bold">Workspace &amp; Department Context</h3>
                </div>
                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2 border-b border-[#1A1A1A] pb-2">
                    <dt className="text-neutral-500">Account Type</dt>
                    <dd className="font-mono text-white">{normalizeAccountType(clientProfile?.accountType || activeWorkspace.type)}</dd>
                  </div>
                  <div className="flex flex-col gap-2 border-b border-[#1A1A1A] pb-2.5">
                    <div className="flex justify-between items-center gap-2">
                      <dt className="text-neutral-500">Creative Department</dt>
                      <dd className="font-mono text-white font-semibold">
                        {experience.departmentLabel} {experienceOverride ? '(Custom View)' : '(Default)'}
                      </dd>
                    </div>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleSetExperienceOverride('artist')}
                        className={`flex-1 px-2.5 py-1.5 text-xs font-mono rounded border transition-colors ${
                          experience.isArtist
                            ? 'bg-[#1C1C1C] border-[#FF1E1E] text-white font-bold'
                            : 'bg-transparent border-[#222222] text-neutral-400 hover:text-white hover:border-[#333333]'
                        }`}
                      >
                        Artist
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetExperienceOverride('brand')}
                        className={`flex-1 px-2.5 py-1.5 text-xs font-mono rounded border transition-colors ${
                          !experience.isArtist
                            ? 'bg-[#1C1C1C] border-[#FF1E1E] text-white font-bold'
                            : 'bg-transparent border-[#222222] text-neutral-400 hover:text-white hover:border-[#333333]'
                        }`}
                      >
                        Brand
                      </button>
                      {experienceOverride && (
                        <button
                          type="button"
                          onClick={() => handleSetExperienceOverride(null)}
                          className="px-2 py-1.5 text-[10px] font-mono text-neutral-400 hover:text-white rounded border border-[#222222] hover:border-neutral-500"
                          title="Reset to default account type"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[#1A1A1A] pb-2">
                    <dt className="text-neutral-500">Account Status</dt>
                    <dd className="font-mono text-emerald-400">{clientProfile?.status || 'Active'}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-[#1A1A1A] pb-2">
                    <dt className="text-neutral-500">Member ID</dt>
                    <dd className="font-mono text-white">
                      {getOrAssignMemberId({
                        profile: clientProfile,
                        workspace: activeWorkspace,
                        uid: firebaseUser?.uid || '',
                        accountType: experience.isArtist ? 'Artist' : 'Brand',
                      })}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-neutral-500">Workspace ID</dt>
                    <dd className="font-mono text-neutral-300 truncate max-w-[180px]">{activeWorkspace.id}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-lg border border-[#222222] bg-[#0C0C0C] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">Studio Packages &amp; Entitlements</h3>
                  <button
                    type="button"
                    onClick={() => selectTab('creative-department')}
                    className="text-[11px] font-mono text-red-300 hover:text-white"
                  >
                    Resources
                  </button>
                </div>
                {validPackageIds.length === 0 ? (
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    No active contracted studio package is currently linked to this workspace. You retain full access to free catalog resources and on-demand production requests.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {validPackageIds.map(pkgId => {
                      const svc = activeServices.find(s => s.id === pkgId);
                      const entitlement = activeWorkspace.packageEntitlements?.find(e => e.packageId === pkgId);
                      return (
                        <div key={pkgId} className="rounded border border-[#202020] bg-[#121212] p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">{svc?.name || pkgId}</span>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                              {entitlement?.status || 'Active'}
                            </span>
                          </div>
                          {svc && (
                            <p className="font-mono text-[11px] text-neutral-500 tabular-nums">
                              {svc.tier} · {svc.billingType} · {svc.turnaroundDays}d turnaround ·{' '}
                              {svc.revisionLimit < 0 ? 'Unlimited revisions' : `${svc.revisionLimit} revisions`}
                            </p>
                          )}
                          {entitlement?.expiresAt && (
                            <p className="font-mono text-[10px] text-neutral-500 tabular-nums">
                              Renews / expires: {new Date(entitlement.expiresAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setAccountSubTab('identity')}
                  className="w-full rounded border border-[#2E2E2E] bg-[#141414] px-3 py-2 text-xs font-medium text-neutral-200 hover:border-neutral-500 hover:text-white"
                >
                  Open {experience.isArtist ? 'Artist Profile' : 'Brand Identity'} Settings
                </button>
              </section>

              <section className="rounded-lg border border-[#222222] bg-[#0C0C0C] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Security &amp; Session</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  If your account uses email and password sign-in, you can send a password reset link to your verified email address.
                </p>
                <div className="flex flex-col gap-2">
                  {firebaseUser?.email && (
                    <button
                      type="button"
                      disabled={sendingResetEmail}
                      onClick={() => void handleTriggerPasswordReset()}
                      className="w-full rounded border border-[#2E2E2E] bg-[#141414] px-3 py-2 text-xs font-medium text-neutral-200 hover:text-white hover:border-neutral-500 disabled:opacity-50"
                    >
                      {sendingResetEmail ? 'Sending reset link…' : 'Send Password Reset Email'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="w-full rounded border border-red-900/40 bg-red-950/20 px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-950/40"
                  >
                    Sign Out of KeedoHub
                  </button>
                </div>
              </section>
            </aside>
          </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F3F3F3] flex flex-col antialiased">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:z-40">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="lg:pl-64 flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#080808]/95 backdrop-blur border-b border-[#1A1A1A] px-4 md:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-neutral-400 hover:text-white hover:bg-[#141414] rounded"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="font-mono uppercase tracking-wider text-neutral-500 hidden sm:inline">
                {experience.osTitle}
              </span>
              <span className="text-neutral-600 hidden sm:inline">/</span>
              <h1 className="text-sm font-bold text-white truncate">{activeNavItem.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-xs text-neutral-300 hover:border-[#3A3A3A] hover:text-white whitespace-nowrap shrink-0"
              aria-label="Open workspace search"
            >
              <Search size={13} className="text-neutral-400" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline rounded border border-[#2A2A2A] bg-[#161616] px-1.5 py-0.5 text-[10px] font-mono text-neutral-500">
                ⌘K
              </kbd>
            </button>
            {firebaseUser && (
              <ProductionNotificationCenter uid={firebaseUser.uid} onSelectNotification={handleSelectNotification} />
            )}
            <button
              type="button"
              onClick={() => openRequestModal()}
              className="rounded bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 whitespace-nowrap shrink-0 transition-colors"
            >
              New request
            </button>
            <button
              type="button"
              onClick={() => selectTab('account')}
              className={`hidden md:inline-flex items-center gap-2 rounded border px-2.5 py-1.5 text-xs hover:text-white whitespace-nowrap shrink-0 transition-colors ${
                route.primaryTab === 'account'
                  ? 'border-[#FF1E1E] bg-[#180A0A] text-white'
                  : 'border-[#242424] bg-[#101010] text-neutral-200'
              }`}
            >
              {accountAvatar && !avatarLoadError ? (
                <img
                  src={accountAvatar}
                  alt={accountName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarLoadError(true)}
                  className="h-4 w-4 rounded-full object-cover"
                />
              ) : (
                <User size={13} className="text-neutral-400" />
              )}
              <span className="max-w-[130px] truncate">{accountName}</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white hover:border-red-900 whitespace-nowrap shrink-0"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-6">
          {workspaceError && (
            <div role="alert" className="rounded border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
              {workspaceError}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {route.primaryTab !== 'home' && (
            <div className="border-b border-[#1A1A1A] pb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
                  {experience.osTitle} · {activeWorkspace.name}
                </p>
                <h2 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-white">{activeNavItem.title}</h2>
                <p className="mt-1 text-xs sm:text-sm text-neutral-400">{activeNavItem.description}</p>
              </div>
            </div>
          )}

          {paymentReturnBanner && (
            <div
              role="status"
              className="rounded border border-emerald-500/40 bg-emerald-950/25 p-3.5 text-xs text-emerald-200 flex items-center justify-between gap-3"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                <span>{paymentReturnBanner}</span>
              </span>
              <button
                type="button"
                onClick={() => setPaymentReturnBanner('')}
                className="underline text-emerald-300 shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {route.primaryTab === 'home' ? (
            renderHome()
          ) : route.primaryTab === 'creative-department' ? (
            <CreativeDepartmentView
              subTab={route.creativeDeptTab}
              onChangeSubTab={setCreativeDeptSubTab}
              planningView={route.creativePlanningView}
              onChangePlanningView={setCreativePlanningView}
              workspace={activeWorkspace}
              clientProfile={clientProfile}
              experience={experience}
              uid={firebaseUser?.uid || ''}
              accountName={accountName}
              primaryWorkspaceId={clientProfile?.workspaceId}
              projects={workspaceProjects}
              deliverables={workspaceDeliverables}
              invoices={invoices}
              proposals={proposals}
              releases={studioReleases}
              contentItems={studioContentItems}
              assets={studioAssets}
              documents={studioDocuments}
              studioLoading={studioLoading}
              studioError={studioError}
              publishedProducts={publishedProducts}
              resourceHistory={resourceHistory}
              activeServicePackageIds={activeServicePackageIds}
              initialSelectedProductId={conciergeTargetProductId}
              onConsumeInitialProductId={() => setConciergeTargetProductId('')}
              onOpenCreativeHubProduct={productId => {
                setConciergeTargetProductId(productId);
                setCreativeDeptSubTab('catalog');
              }}
              onRequestProduction={prefill => openRequestModal(prefill)}
              onNavigateTab={target => selectTab(target)}
              onPayInvoice={invoice => setInvoiceCheckoutTarget({ mode: 'invoice', invoice })}
            />
          ) : route.primaryTab === 'my-work' ? (
            <MyWorkView
              subTab={route.myWorkTab}
              onChangeSubTab={setMyWorkSubTab}
              uid={firebaseUser?.uid || ''}
              projects={workspaceProjects}
              tasks={tasks}
              deliverables={workspaceDeliverables}
              revisions={workspaceRevisions}
              activities={workspaceActivity}
              loading={loading}
              archivedProjectIds={archivedProjectIds}
              deliverableStatusFilter={deliverableStatusFilter}
              onDeliverableStatusFilterChange={setDeliverableStatusFilter}
              onToggleArchiveProject={toggleArchiveProject}
              onSelectProject={project => setSelectedProject(project)}
              onOpenRequestModal={openRequestModal}
              onDownloadRequestAttachment={downloadRequestAttachment}
              onReplyToRequest={handleReplyToRequest}
              onReviewDeliverable={handleReviewDeliverable}
              onNavigateTab={selectTab}
            />
          ) : route.primaryTab === 'documents' ? (
            <DocumentsView
              subTab={route.documentsTab}
              onChangeSubTab={setDocumentsSubTab}
              workspace={activeWorkspace}
              clientProfile={clientProfile}
              experience={experience}
              uid={firebaseUser?.uid || ''}
              accountName={accountName}
              primaryWorkspaceId={clientProfile?.workspaceId}
              projects={workspaceProjects}
              deliverables={workspaceDeliverables}
              invoices={invoices}
              proposals={proposals}
              releases={studioReleases}
              contentItems={studioContentItems}
              assets={studioAssets}
              documents={studioDocuments}
              studioLoading={studioLoading}
              studioError={studioError}
              resourceHistory={resourceHistory}
              unpaidInvoicesCount={unpaidInvoicesCount}
              pendingProposalsCount={pendingProposalsCount}
              onNavigateTab={selectTab}
              onRequestProduction={prefill => openRequestModal(prefill)}
              onPayInvoice={invoice => setInvoiceCheckoutTarget({ mode: 'invoice', invoice })}
            />
          ) : route.primaryTab === 'membership' ? (
            <ClientBillingCenter
              workspace={activeWorkspace}
              experience={experience}
              invoices={invoices}
              onNavigateTab={target => selectTab(target)}
              onOpenRequestModal={() => openRequestModal()}
            />
          ) : (
            renderAccountCenter()
          )}
        </main>
      </div>

      {/* Creative Request Modal */}
      {requestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          {requestSuccessSummary ? (
            <div className="w-full max-w-lg space-y-4 rounded-xl border border-emerald-900/60 bg-[#0C0C0C] p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 size={24} />
              </div>
              <h2 className="text-lg font-bold text-white">Creative Request Submitted</h2>
              <p className="text-xs text-neutral-400">Your request has been routed to the KeedoHub production team.</p>
              <div className="rounded border border-[#222] bg-[#141414] p-3 text-left text-xs space-y-1.5 text-neutral-300">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Title:</span>
                  <span className="font-semibold text-white">{requestSuccessSummary.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Category:</span>
                  <span>{requestSuccessSummary.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Deadline:</span>
                  <span>{requestSuccessSummary.dueDate || 'Flexible'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Attachments:</span>
                  <span>{requestSuccessSummary.filesCount} file(s) attached</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRequestSuccessSummary(null);
                  setRequestOpen(false);
                  selectTab('requests');
                }}
                className="w-full rounded bg-[#FF1E1E] px-4 py-2 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
              >
                View in My Work → Requests
              </button>
            </div>
          ) : (
            <form
              onSubmit={submitRequest}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-3 rounded-xl border border-[#292929] bg-[#0C0C0C] p-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">Submit a production request</h2>
                  {requestLinkedProductTitle && (
                    <p className="text-[11px] font-mono text-[#FF1E1E] mt-0.5">
                      Customizing product: {requestLinkedProductTitle}
                    </p>
                  )}
                </div>
                <button type="button" onClick={() => setRequestOpen(false)} className="text-sm text-neutral-400 hover:text-white">
                  Close
                </button>
              </div>
              {(() => {
                const quota = computeCreativeDepartmentUsageSummary(null, activeWorkspace);
                const estCost = estimateProductionRequestCreditCost(
                  requestCategory,
                  Math.max(1, requestDeliverableTypes.length),
                );
                const totalReqAvail = (quota.requestsRemaining ?? 0) + quota.extraRequestsRemaining;
                const totalCredAvail = (quota.creditsRemaining ?? 0) + quota.extraCreditsRemaining;
                const blockedSubStatus = ['Past Due', 'Suspended', 'Failed'].includes(
                  activeWorkspace?.activeSubscriptionStatus || '',
                );
                const quotaExhausted =
                  quota.hasSubscription &&
                  !quota.isUnlimitedRequests &&
                  (quota.requestsRemaining ?? 0) <= 0 &&
                  quota.extraRequestsRemaining <= 0;
                const creditShort =
                  quota.hasSubscription &&
                  !quota.isUnlimitedCredits &&
                  totalCredAvail < estCost;
                if (!quota.hasSubscription && quota.extraRequestsRemaining <= 0 && !blockedSubStatus) {
                  return null;
                }
                return (
                  <div
                    className={`border px-3 py-2.5 text-[11px] space-y-2 ${
                      blockedSubStatus || quotaExhausted || creditShort
                        ? 'border-red-900/60 bg-red-950/20 text-red-200'
                        : 'border-[#252525] bg-[#121212] text-neutral-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
                      <span>
                        Allowance:{' '}
                        <strong className="text-white">
                          {quota.isUnlimitedRequests ? 'Unlimited' : `${totalReqAvail} req`}
                        </strong>{' '}
                        · Credits:{' '}
                        <strong className="text-white">
                          {quota.isUnlimitedCredits ? 'Unlimited' : totalCredAvail}
                        </strong>{' '}
                        · {quota.requestPriority} queue
                      </span>
                      <span className="text-amber-300">Est. brief cost: {estCost} cr</span>
                    </div>
                    {(blockedSubStatus || quotaExhausted || creditShort) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-red-900/40">
                        <span>
                          {blockedSubStatus
                            ? `Membership is ${activeWorkspace?.activeSubscriptionStatus}. Renew payment or purchase an extra request.`
                            : 'Monthly allowance/credits reached. Purchase an additional paid production request or upgrade.'}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRequestOpen(false);
                              setInvoiceCheckoutTarget({
                                mode: 'extra_production_request',
                              });
                            }}
                            className="bg-[#FF1E1E] hover:bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white whitespace-nowrap"
                          >
                            Buy Extra Request
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRequestOpen(false);
                              selectTab('membership');
                            }}
                            className="border border-[#333] bg-[#141414] px-2.5 py-1 text-[11px] text-white whitespace-nowrap"
                          >
                            Membership
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              <input
                value={requestTitle}
                onChange={event => setRequestTitle(event.target.value)}
                maxLength={160}
                required
                placeholder="Project title"
                className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  aria-label="Requested service category"
                  value={requestCategory}
                  onChange={event => setRequestCategory(event.target.value)}
                  className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
                >
                  {availableRequestCategories.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <input
                  value={requestIntendedUse}
                  onChange={event => setRequestIntendedUse(event.target.value)}
                  maxLength={140}
                  placeholder={experience.isArtist ? 'Release / rollout goal' : 'Usage / distribution channel'}
                  className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
                />
              </div>

              {experience.isArtist && studioReleases.length > 0 && (
                <select
                  aria-label="Link music release"
                  value={requestLinkedReleaseId}
                  onChange={event => setRequestLinkedReleaseId(event.target.value)}
                  className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-xs text-white"
                >
                  <option value="">Optional: link to an existing Music Release…</option>
                  {studioReleases.map(rel => (
                    <option key={rel.id} value={rel.id}>
                      {rel.title} ({rel.type}{rel.releaseDate ? ` · ${rel.releaseDate}` : ''})
                    </option>
                  ))}
                </select>
              )}

              <div className="border border-[#242424] bg-[#111111] p-3 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                  Target Platforms &amp; Formats
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {dynamicPlatformOptions.map(platform => {
                    const checked = requestTargetPlatforms.includes(platform);
                    return (
                      <label key={platform} className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setRequestTargetPlatforms(prev =>
                              checked ? prev.filter(p => p !== platform) : [...prev, platform],
                            )
                          }
                          className="accent-[#FF1E1E]"
                        />
                        <span className="truncate">{platform}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="border border-[#242424] bg-[#111111] p-3 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                  Requested Deliverables
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {dynamicDeliverableOptions.map(item => {
                    const checked = requestDeliverableTypes.includes(item);
                    return (
                      <label key={item} className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setRequestDeliverableTypes(prev =>
                              checked ? prev.filter(d => d !== item) : [...prev, item],
                            )
                          }
                          className="accent-[#FF1E1E]"
                        />
                        <span className="truncate">{item}</span>
                      </label>
                    );
                  })}
                </div>
                <input
                  value={requestPackagingSpec}
                  onChange={event => setRequestPackagingSpec(event.target.value)}
                  maxLength={140}
                  placeholder="Preferred deliverable formats (e.g. PNG, JPG, PDF, PSD, SVG)"
                  className="mt-1 w-full rounded border border-[#2C2C2C] bg-[#161616] px-2.5 py-1.5 text-xs text-white"
                />
              </div>

              {dynamicBriefSchema.fields.length > 0 && (
                <div className="border border-[#242424] bg-[#101010] p-3 space-y-2.5">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#FF1E1E]">
                      {dynamicBriefSchema.title}
                    </p>
                    <p className="text-[11px] text-neutral-400">{dynamicBriefSchema.subtitle}</p>
                  </div>
                  <div className="grid gap-2.5">
                    {dynamicBriefSchema.fields.map(field => (
                      <label key={field.id} className="block space-y-1">
                        <span className="block text-[11px] font-medium text-neutral-300">{field.label}</span>
                        {field.type === 'select' ? (
                          <select
                            value={industryBriefAnswers[field.id] || ''}
                            onChange={e =>
                              setIndustryBriefAnswers(prev => ({ ...prev, [field.id]: e.target.value }))
                            }
                            className="w-full rounded border border-[#2E2E2E] bg-[#151515] px-2.5 py-1.5 text-xs text-white"
                          >
                            <option value="">{field.placeholder}</option>
                            {(field.options || []).map(opt => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : field.type === 'textarea' ? (
                          <textarea
                            rows={2}
                            value={industryBriefAnswers[field.id] || ''}
                            onChange={e =>
                              setIndustryBriefAnswers(prev => ({ ...prev, [field.id]: e.target.value }))
                            }
                            placeholder={field.placeholder}
                            className="w-full rounded border border-[#2E2E2E] bg-[#151515] px-2.5 py-1.5 text-xs text-white"
                          />
                        ) : (
                          <input
                            value={industryBriefAnswers[field.id] || ''}
                            onChange={e =>
                              setIndustryBriefAnswers(prev => ({ ...prev, [field.id]: e.target.value }))
                            }
                            placeholder={field.placeholder}
                            className="w-full rounded border border-[#2E2E2E] bg-[#151515] px-2.5 py-1.5 text-xs text-white"
                          />
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <textarea
                value={requestDescription}
                onChange={event => setRequestDescription(event.target.value)}
                maxLength={5000}
                required
                rows={4}
                placeholder="Describe the creative direction, copy, messaging, and deliverables"
                className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
              />
              <textarea
                value={requestRequirements}
                onChange={event => setRequestRequirements(event.target.value)}
                maxLength={3000}
                rows={2}
                placeholder="Additional dimensions, specs, or branding notes"
                className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
              />
              <textarea
                value={requestReferences}
                onChange={event => setRequestReferences(event.target.value)}
                maxLength={2000}
                rows={2}
                placeholder="Reference links or visual examples"
                className="w-full rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
              />
              <label className="block text-xs text-neutral-400">
                Reference files · up to 5 files, 100 MB total
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/svg+xml,image/webp,image/gif,image/avif,audio/mpeg,audio/wav,audio/x-wav,audio/aac,audio/flac,audio/mp4,audio/m4a,audio/ogg,video/mp4,video/webm,video/quicktime,application/pdf,application/json,application/xml,application/zip,application/x-zip-compressed,font/ttf,font/otf,font/woff,font/woff2,text/plain,text/xml"
                  onChange={event => {
                    const files = Array.from(event.target.files || []);
                    const allowedType =
                      /^(image\/(jpeg|png|svg\+xml|webp|gif|avif)|audio\/(mpeg|wav|x-wav|aac|flac|mp4|m4a|ogg)|video\/(mp4|webm|quicktime)|application\/(pdf|json|xml|zip|x-zip-compressed|font-woff)|font\/(ttf|otf|woff|woff2)|text\/(plain|xml))$/;
                    const invalid =
                      files.length > 5 ||
                      files.some(file => file.size <= 0 || file.size >= 50 * 1024 * 1024 || !allowedType.test(file.type)) ||
                      files.reduce((total, file) => total + file.size, 0) > 100 * 1024 * 1024;
                    if (invalid) {
                      setRequestFiles([]);
                      setError('Choose up to five supported files, each under 50 MB and no more than 100 MB total.');
                      event.target.value = '';
                      return;
                    }
                    setError('');
                    setRequestFiles(files);
                  }}
                  className="mt-1 block w-full text-xs text-neutral-300 file:mr-3 file:rounded file:border-0 file:bg-[#252525] file:px-3 file:py-2 file:text-xs file:text-white"
                />
              </label>
              {requestFiles.length > 0 && (
                <p className="text-[11px] text-neutral-500">{requestFiles.map(file => file.name).join(' · ')}</p>
              )}
              <label className="block text-xs text-neutral-400">
                Requested delivery date
                <input
                  type="date"
                  value={requestDueDate}
                  onChange={event => setRequestDueDate(event.target.value)}
                  className="mt-1 block rounded border border-[#333] bg-[#141414] px-3 py-2 text-sm text-white"
                />
              </label>
              <button
                disabled={requestSubmitting}
                className="w-full rounded bg-[#FF1E1E] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {requestSubmitting ? 'Submitting…' : 'Submit request'}
              </button>
            </form>
          )}
        </div>
      )}
      {/* Global Workspace Search Modal (⌘K / Ctrl+K) */}
      <WorkspaceSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        isArtist={experience.isArtist}
        projects={workspaceProjects}
        releases={studioReleases}
        contentItems={studioContentItems}
        assets={studioAssets}
        documents={studioDocuments}
        invoices={invoices}
        proposals={proposals}
        products={publishedProducts}
        onSelectResult={targetTab => {
          selectTab(targetTab);
          setSearchOpen(false);
        }}
      />

      {/* Project Detail Inspector Modal */}
      {selectedProject && (() => {
        const pDeliverables = workspaceDeliverables.filter(d => d.projectId === selectedProject.id);
        const pTasks = tasks.filter(t => t.projectId === selectedProject.id);
        const pRevisions = requestsByProject.get(selectedProject.id) || [];
        const pReleases = experience.isArtist ? studioReleases.filter(r => r.projectId === selectedProject.id) : [];
        const pContent = studioContentItems.filter(c => c.projectId === selectedProject.id);
        const pAssets = studioAssets.filter(a => a.projectId === selectedProject.id);
        const pDocs = studioDocuments.filter(d => d.projectId === selectedProject.id);
        const pInvoices = invoices.filter(i => i.projectId === selectedProject.id);
        const pProposals = proposals.filter(p => p.projectId === selectedProject.id);
        const currentStageIdx = STAGE_ORDER.indexOf(selectedProject.stage || 'New Request');
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={`Inspect project ${selectedProject.title}`}
          >
            <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#292929] bg-[#0C0C0C] p-6 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between gap-4 border-b border-[#1E1E1E] pb-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
                    {selectedProject.category} · {selectedProject.stage || selectedProject.status}
                  </p>
                  <h2 className="mt-1 text-xl font-black text-white">{selectedProject.title}</h2>
                  <p className="mt-1 text-xs font-mono text-neutral-500 tabular-nums">
                    Target delivery: {selectedProject.expectedDeliveryDate || 'To be confirmed'} · Progress:{' '}
                    {selectedProject.progress || 0}%
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      selectTab('deliverables');
                    }}
                    className="inline-flex items-center gap-1.5 rounded bg-[#FF1E1E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                  >
                    <FileCheck2 size={12} />
                    <span>View Deliverables</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProject(null)}
                    className="rounded border border-[#2C2C2C] px-3 py-1.5 text-xs text-neutral-300 hover:text-white"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* 8-Stage Pipeline Tracker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>8-Stage Production Pipeline</span>
                  <span className="tabular-nums">{selectedProject.progress || 0}%</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STAGE_ORDER.map((stage, idx) => (
                    <span
                      key={stage}
                      className={`rounded px-2 py-1 text-[10px] font-mono ${
                        idx <= currentStageIdx ? 'bg-red-950/50 text-red-200 border border-red-900/40' : 'bg-[#151515] text-neutral-600'
                      }`}
                    >
                      {stage}
                    </span>
                  ))}
                </div>
              </div>

              {/* Brief */}
              <div className="rounded border border-[#1E1E1E] bg-[#111] p-4 space-y-2">
                <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">Project Brief</p>
                <p className="text-sm text-neutral-200 whitespace-pre-wrap leading-relaxed">{selectedProject.description}</p>
              </div>

              {/* Deliverables & Shared Tasks */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded border border-[#1E1E1E] bg-[#111] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                      Deliverables ({pDeliverables.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProject(null);
                        selectTab('deliverables');
                      }}
                      className="text-[11px] text-red-300 hover:text-white"
                    >
                      Open Deliverables
                    </button>
                  </div>
                  {pDeliverables.length === 0 ? (
                    <p className="text-xs text-neutral-500">No published deliverables linked yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {pDeliverables.map(d => (
                        <li key={d.id} className="flex items-center justify-between gap-2 text-neutral-300">
                          <span className="truncate">{d.title}</span>
                          <span className="font-mono text-[10px] text-neutral-400 shrink-0">{d.reviewStatus}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded border border-[#1E1E1E] bg-[#111] p-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                    Shared Tasks ({pTasks.length})
                  </h3>
                  {pTasks.length === 0 ? (
                    <p className="text-xs text-neutral-500">No client-visible tasks assigned yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs">
                      {pTasks.map(t => (
                        <li key={t.id} className="flex items-center justify-between gap-2 text-neutral-300">
                          <span className="truncate">{t.title}</span>
                          <span className="font-mono text-[10px] text-neutral-400 shrink-0">{t.status}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Linked Studio Ecosystem Entities */}
              <div className="rounded border border-[#1E1E1E] bg-[#111] p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                  Connected OS Entities
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  {experience.isArtist && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProject(null);
                        selectTab('releases');
                      }}
                      className="rounded border border-[#242424] bg-[#161616] p-3 text-left hover:border-[#FF1E1E]"
                    >
                      <p className="text-[10px] font-mono uppercase text-neutral-500">Linked Releases</p>
                      <p className="mt-1 font-bold text-white tabular-nums">{pReleases.length}</p>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      selectTab('content');
                    }}
                    className="rounded border border-[#242424] bg-[#161616] p-3 text-left hover:border-[#FF1E1E]"
                  >
                    <p className="text-[10px] font-mono uppercase text-neutral-500">Linked Content Items</p>
                    <p className="mt-1 font-bold text-white tabular-nums">{pContent.length}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      selectTab('assets');
                    }}
                    className="rounded border border-[#242424] bg-[#161616] p-3 text-left hover:border-[#FF1E1E]"
                  >
                    <p className="text-[10px] font-mono uppercase text-neutral-500">Linked Studio Assets</p>
                    <p className="mt-1 font-bold text-white tabular-nums">{pAssets.length}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      selectTab('documents');
                    }}
                    className="rounded border border-[#242424] bg-[#161616] p-3 text-left hover:border-[#FF1E1E]"
                  >
                    <p className="text-[10px] font-mono uppercase text-neutral-500">Linked Vault Docs</p>
                    <p className="mt-1 font-bold text-white tabular-nums">{pDocs.length}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      selectTab('invoices');
                    }}
                    className="rounded border border-[#242424] bg-[#161616] p-3 text-left hover:border-[#FF1E1E]"
                  >
                    <p className="text-[10px] font-mono uppercase text-neutral-500">Linked Invoices</p>
                    <p className="mt-1 font-bold text-white tabular-nums">
                      {pInvoices.length}
                      {pInvoices[0] ? ` · ${formatMoney(pInvoices[0].totalAmount, pInvoices[0].currency)}` : ''}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      selectTab('proposals');
                    }}
                    className="rounded border border-[#242424] bg-[#161616] p-3 text-left hover:border-[#FF1E1E]"
                  >
                    <p className="text-[10px] font-mono uppercase text-neutral-500">Linked Proposals</p>
                    <p className="mt-1 font-bold text-white tabular-nums">{pProposals.length}</p>
                  </button>
                </div>
              </div>

              {pRevisions.length > 0 && (
                <div className="rounded border border-[#1E1E1E] bg-[#111] p-4 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                    Revision History ({pRevisions.length})
                  </h3>
                  <div className="space-y-2 text-xs">
                    {pRevisions.map(rev => (
                      <div key={rev.id} className="rounded border border-[#242424] bg-[#151515] p-2.5">
                        <p className="font-mono text-[10px] text-neutral-500">
                          {rev.status} · {new Date(rev.submittedAt).toLocaleDateString()}
                        </p>
                        <p className="mt-1 text-neutral-300">{rev.feedback}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <CheckoutModal
        isOpen={Boolean(invoiceCheckoutTarget)}
        onClose={() => setInvoiceCheckoutTarget(null)}
        workspaceId={activeWorkspace.id}
        workspaceName={activeWorkspace.name}
        target={invoiceCheckoutTarget}
        onVerifiedSuccess={res => setPaymentReturnBanner(res.message)}
      />

      {verifyMemberModalId && (
        <MemberVerificationModal
          memberId={verifyMemberModalId}
          onClose={() => setVerifyMemberModalId(null)}
        />
      )}
    </div>
  );
};

export default ClientWorkspace;
