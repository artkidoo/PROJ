import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  UserRole, 
  AppModule, 
  Artist, 
  MusicRelease, 
  CreativeCampaign, 
  CorporateDocument, 
  BrandAsset, 
  OperationTask, 
  ActivityLog, 
  PressRelease, 
  MediaContact, 
  BloggerThemeSettings,
  BrandGuidelinesData,
  PlatformUser,
  Workspace,
  WorkspaceBrand,
  WorkspaceMembership,
  CreativeProject,
  ProductionProject,
  AppMode,
  ServicePackage,
  MotionProjectSpec,
  ReleaseDeliverableItem,
  DeliverableWorkflowStage,
  ClientProfile
} from '../types';
import { ReleaseProject, CampaignDesign } from '../types/campaign';
import { 
  INITIAL_PLATFORM_USER,
  INITIAL_WORKSPACES,
  INITIAL_MEMBERSHIPS,
  INITIAL_ARTISTS, 
  INITIAL_RELEASES, 
  INITIAL_CAMPAIGNS, 
  INITIAL_DOCUMENTS, 
  INITIAL_BRAND_ASSETS, 
  INITIAL_TASKS, 
  INITIAL_ACTIVITY, 
  INITIAL_PRESS_RELEASES, 
  INITIAL_MEDIA_CONTACTS, 
  INITIAL_BLOGGER_SETTINGS,
  INITIAL_BRAND_GUIDELINES,
  INITIAL_SERVICE_PACKAGES
} from '../data/initialData';
import { 
  auth, 
  googleProvider, 
  db, 
  handleFirestoreError, 
  OperationType 
} from '../lib/firebase';
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signInWithPopup, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, DocumentReference, DocumentSnapshot, getDoc, getDocFromServer, onSnapshot, setDoc, Unsubscribe } from 'firebase/firestore';
import { ensureClientWorkspace } from '../lib/clientWorkspace';
import { normalizeClientCategory } from '../lib/accountNormalization';
import { deriveDeterministicMemberId, ensureClientMemberIdRemote } from '../lib/memberIdService';
import {
  friendlyFirebaseAuthError,
  isAdminRecordActive,
  validateEmailInput,
  validatePasswordInput,
} from '../lib/firebaseAuth';

function isSuspendedAccountStatus(status: unknown): boolean {
  return typeof status === 'string' && ['suspended', 'revoked', 'disabled'].includes(status.trim().toLowerCase());
}

function isFirestorePermissionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = 'code' in err ? String((err as { code?: unknown }).code || '') : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
  return code === 'permission-denied' || msg.toLowerCase().includes('missing or insufficient permissions');
}

function isTransientOfflineError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const msg = 'message' in err ? String((err as { message?: unknown }).message || '').toLowerCase() : '';
  const code = 'code' in err ? String((err as { code?: unknown }).code || '') : '';
  return msg.includes('client is offline') || code === 'unavailable';
}

async function getDocPreferServer(ref: DocumentReference, retries = 2): Promise<DocumentSnapshot> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await getDocFromServer(ref);
    } catch (err: any) {
      if (isFirestorePermissionError(err)) {
        throw err;
      }
      try {
        return await getDoc(ref);
      } catch (fallbackErr: any) {
        if (isFirestorePermissionError(fallbackErr)) {
          throw fallbackErr;
        }
        if (attempt < retries && (isTransientOfflineError(err) || isTransientOfflineError(fallbackErr))) {
          await new Promise(res => setTimeout(res, 350 * (attempt + 1)));
          continue;
        }
        throw fallbackErr;
      }
    }
  }
  return await getDoc(ref);
}

export interface RegisterWithEmailInput {
  fullName: string;
  email: string;
  password: string;
  accountType: 'Artist' | 'Brand';
  organizationName?: string;
  primaryGenre?: string;
  primaryRole?: string;
  industryVertical?: string;
  businessType?: string;
}

export interface GoogleLoginOptions {
  intent?: 'login' | 'register';
  accountType?: 'Artist' | 'Brand';
  organizationName?: string;
  fullName?: string;
  primaryGenre?: string;
  primaryRole?: string;
  industryVertical?: string;
  businessType?: string;
}

interface AppContextType {
  // Firebase Auth & Session
  firebaseUser: FirebaseUser | null;
  clientProfile: ClientProfile | null;
  isClientProfileLoading: boolean;
  clientProfileError: string | null;
  refreshClientProfile: () => Promise<ClientProfile | null>;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: (options?: GoogleLoginOptions) => Promise<void>;
  registerWithEmail: (input: RegisterWithEmailInput) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginAdminWithEmail: (email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  // Application Mode (Public Landing vs Client Workspace)
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  enterWorkspace: () => void;
  exitToPublic: () => void;

  activeModule: AppModule;
  setActiveModule: (module: AppModule) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  
  // Data entities
  artists: Artist[];
  releases: MusicRelease[];
  campaigns: CreativeCampaign[];
  documents: CorporateDocument[];
  brandAssets: BrandAsset[];
  tasks: OperationTask[];
  activities: ActivityLog[];
  pressReleases: PressRelease[];
  mediaContacts: MediaContact[];
  bloggerSettings: BloggerThemeSettings;
  brandGuidelines: BrandGuidelinesData;
  releaseProjects: ReleaseProject[];
  campaignDesigns: CampaignDesign[];
  productionProjects: ProductionProject[];

  // Workspace state
  currentUser: PlatformUser;
  workspaces: Workspace[];
  memberships: WorkspaceMembership[];
  activeWorkspace: Workspace;
  setActiveWorkspace: (workspace: Workspace) => void;
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (workspace: Omit<Workspace, 'id' | 'createdAt'>) => Workspace;
  updateWorkspaceBrand: (workspaceId: string, updates: Partial<WorkspaceBrand>) => void;
  approveDeliverable: (releaseId: string) => void;

  // Phase 3: Production Center
  canAccessProductionCenter: boolean;

  // Phase 4: Admin / Operator Control Center
  servicePackages: ServicePackage[];
  canAccessAdminCenter: boolean;
  addServicePackage: (pkg: Omit<ServicePackage, 'id' | 'createdAt' | 'updatedAt'>) => ServicePackage;
  updateServicePackage: (id: string, updates: Partial<ServicePackage>) => void;
  deleteServicePackage: (id: string) => void;
  toggleServicePackageActive: (id: string) => void;
  updateWorkspaceStatus: (workspaceId: string, status: 'Active' | 'Onboarding' | 'Paused' | 'Archived') => void;
  updateWorkspaceDetails: (workspaceId: string, updates: Partial<Workspace>) => void;
  assignServicePackageToWorkspace: (workspaceId: string, packageId: string) => void;
  removeServicePackageFromWorkspace: (workspaceId: string, packageId: string) => void;

  // Phase 5: Music Release & Motion Production
  motionProjects: MotionProjectSpec[];
  updateReleaseDeliverables: (releaseId: string, deliverables: ReleaseDeliverableItem[]) => void;
  updateDeliverableStage: (releaseId: string, deliverableId: string, stage: DeliverableWorkflowStage) => void;
  publishDeliverableToClient: (releaseId: string, deliverableId: string, isPublished: boolean) => void;
  clientApproveReleaseDeliverable: (releaseId: string, deliverableId: string, feedback?: string) => void;
  clientRequestRevisionDeliverable: (releaseId: string, deliverableId: string, feedback: string) => void;

  // Actions
  addArtist: (artist: Omit<Artist, 'id' | 'createdAt' | 'updatedAt'>) => Artist;
  updateArtist: (id: string, updates: Partial<Artist>) => void;
  deleteArtist: (id: string) => void;

  addRelease: (release: Omit<MusicRelease, 'id' | 'createdAt'>) => MusicRelease;
  updateRelease: (id: string, updates: Partial<MusicRelease>) => void;
  deleteRelease: (id: string) => void;

  addCampaign: (campaign: Omit<CreativeCampaign, 'id' | 'createdAt'>) => CreativeCampaign;
  updateCampaign: (id: string, updates: Partial<CreativeCampaign>) => void;
  deleteCampaign: (id: string) => void;

  addDocument: (doc: Omit<CorporateDocument, 'id' | 'createdAt' | 'updatedAt'>) => CorporateDocument;
  updateDocument: (id: string, updates: Partial<CorporateDocument>) => void;
  deleteDocument: (id: string) => void;

  addBrandAsset: (asset: Omit<BrandAsset, 'id' | 'uploadedAt'>) => BrandAsset;
  updateBrandAsset: (id: string, updates: Partial<BrandAsset>) => void;
  deleteBrandAsset: (id: string) => void;

  addTask: (task: Omit<OperationTask, 'id' | 'createdAt'>) => OperationTask;
  updateTask: (id: string, updates: Partial<OperationTask>) => void;
  deleteTask: (id: string) => void;

  addPressRelease: (pr: Omit<PressRelease, 'id'>) => PressRelease;
  updatePressRelease: (id: string, updates: Partial<PressRelease>) => void;
  deletePressRelease: (id: string) => void;

  addMediaContact: (contact: Omit<MediaContact, 'id'>) => MediaContact;
  updateMediaContact: (id: string, updates: Partial<MediaContact>) => void;
  deleteMediaContact: (id: string) => void;

  addReleaseProject: (project: Omit<ReleaseProject, 'id' | 'createdAt' | 'updatedAt'>) => ReleaseProject;
  updateReleaseProject: (id: string, updates: Partial<ReleaseProject>) => void;
  deleteReleaseProject: (id: string) => void;

  addCampaignDesign: (design: Omit<CampaignDesign, 'id' | 'createdAt' | 'updatedAt'>) => CampaignDesign;
  updateCampaignDesign: (id: string, updates: Partial<CampaignDesign>) => void;
  deleteCampaignDesign: (id: string) => void;

  updateBloggerSettings: (settings: Partial<BloggerThemeSettings>) => void;
  updateBrandGuidelines: (guidelines: Partial<BrandGuidelinesData>) => void;
  
  logActivity: (action: string, module: AppModule, details: string) => void;

  // State utility
  resetToSampleData: () => void;
  clearAllData: () => void;
  exportDatabaseJson: () => string;
  importDatabaseJson: (jsonString: string) => boolean;

  // Quick Action Modal control
  isQuickActionOpen: boolean;
  setIsQuickActionOpen: (open: boolean) => void;
  quickActionTarget: 'release' | 'artist' | 'document' | 'campaign' | 'task' | 'releaseProject' | null;
  openQuickAction: (target: 'release' | 'artist' | 'document' | 'campaign' | 'task' | 'releaseProject') => void;
}

const STORAGE_KEY = 'lyrical_ent_studio_state_v1';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appMode, setAppMode] = useState<AppMode>(() => {
    // Mode is derived from the authenticated account and Firebase rules, never from
    // localStorage, so returning users always land on the correct experience.
    return 'public';
  });
  const appModeRef = useRef<AppMode>(appMode);
  useEffect(() => {
    appModeRef.current = appMode;
  }, [appMode]);

  const persistAppMode = (mode: AppMode) => {
    appModeRef.current = mode;
    setAppMode(mode);
  };

  const clearPublicAuthHash = () => {
    if (typeof window === 'undefined') return;
    const currentHash = window.location.hash.replace(/^#\/?/, '');
    if (['login', 'register', 'forgot-password', 'admin-login'].includes(currentHash)) {
      window.location.hash = '';
    }
  };

  const exitToPublic = () => {
    setAppMode('public');
  };

  const [activeModule, setActiveModule] = useState<AppModule>('dashboard');
  const [currentRole, setCurrentRole] = useState<UserRole>('Executive');
  const [searchQuery, setSearchQuery] = useState('');
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [quickActionTarget, setQuickActionTarget] = useState<'release' | 'artist' | 'document' | 'campaign' | 'task' | 'releaseProject' | null>(null);

  // Load from local storage or initial seed
  const [artists, setArtists] = useState<Artist[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_artists`);
      return stored ? JSON.parse(stored) : INITIAL_ARTISTS;
    } catch {
      return INITIAL_ARTISTS;
    }
  });

  const [releases, setReleases] = useState<MusicRelease[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_releases`);
      return stored ? JSON.parse(stored) : INITIAL_RELEASES;
    } catch {
      return INITIAL_RELEASES;
    }
  });

  const [campaigns, setCampaigns] = useState<CreativeCampaign[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_campaigns`);
      return stored ? JSON.parse(stored) : INITIAL_CAMPAIGNS;
    } catch {
      return INITIAL_CAMPAIGNS;
    }
  });

  // Finance & commercial documents live in Firestore (/invoices, /proposals, and workspace documents);
  // keep empty in-memory array here without reading/overwriting legacy localStorage finance records.
  const [documents, setDocuments] = useState<CorporateDocument[]>([]);

  const [brandAssets, setBrandAssets] = useState<BrandAsset[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_brandAssets`);
      return stored ? JSON.parse(stored) : INITIAL_BRAND_ASSETS;
    } catch {
      return INITIAL_BRAND_ASSETS;
    }
  });

  const [tasks, setTasks] = useState<OperationTask[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_tasks`);
      return stored ? JSON.parse(stored) : INITIAL_TASKS;
    } catch {
      return INITIAL_TASKS;
    }
  });

  const [activities, setActivities] = useState<ActivityLog[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_activities`);
      return stored ? JSON.parse(stored) : INITIAL_ACTIVITY;
    } catch {
      return INITIAL_ACTIVITY;
    }
  });

  const [pressReleases, setPressReleases] = useState<PressRelease[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_pressReleases`);
      return stored ? JSON.parse(stored) : INITIAL_PRESS_RELEASES;
    } catch {
      return INITIAL_PRESS_RELEASES;
    }
  });

  const [mediaContacts, setMediaContacts] = useState<MediaContact[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_mediaContacts`);
      return stored ? JSON.parse(stored) : INITIAL_MEDIA_CONTACTS;
    } catch {
      return INITIAL_MEDIA_CONTACTS;
    }
  });

  const [bloggerSettings, setBloggerSettings] = useState<BloggerThemeSettings>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_bloggerSettings`);
      return stored ? { ...INITIAL_BLOGGER_SETTINGS, ...JSON.parse(stored) } : INITIAL_BLOGGER_SETTINGS;
    } catch {
      return INITIAL_BLOGGER_SETTINGS;
    }
  });

  const [brandGuidelines, setBrandGuidelines] = useState<BrandGuidelinesData>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_brandGuidelines`);
      return stored ? JSON.parse(stored) : INITIAL_BRAND_GUIDELINES;
    } catch {
      return INITIAL_BRAND_GUIDELINES;
    }
  });

  const [releaseProjects, setReleaseProjects] = useState<ReleaseProject[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_releaseProjects`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [campaignDesigns, setCampaignDesigns] = useState<CampaignDesign[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_campaignDesigns`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [servicePackages, setServicePackages] = useState<ServicePackage[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_servicePackages`);
      return stored ? JSON.parse(stored) : INITIAL_SERVICE_PACKAGES;
    } catch {
      return INITIAL_SERVICE_PACKAGES;
    }
  });

  const [motionProjects] = useState<MotionProjectSpec[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_motionProjects`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [productionProjects, setProductionProjects] = useState<ProductionProject[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_productionProjects`);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Firebase Auth State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null);
  const [isClientProfileLoading, setIsClientProfileLoading] = useState(false);
  const [clientProfileError, setClientProfileError] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<PlatformUser>(INITIAL_PLATFORM_USER);
  const registrationInFlightRef = useRef(false);
  const manualAuthFlowInFlightRef = useRef(false);
  const manualAuthEpochRef = useRef(0);
  const initialAuthResolvedRef = useRef(false);
  const adminDocActiveRef = useRef(false);
  const profileSuspendedRef = useRef(false);
  const verificationInFlightRef = useRef<{
    uid: string;
    promise: Promise<{
      adminSnapshot: DocumentSnapshot | null;
      profileSnapshot: DocumentSnapshot | null;
      loadedProfile: ClientProfile | null;
      isAdmin: boolean;
      isSuspended: boolean;
      adminError: unknown;
      profileError: unknown;
    }>;
  } | null>(null);

  const clearAuthError = () => setAuthError(null);

  const verifyAdminAndProfile = (user: FirebaseUser, options?: { forceRefresh?: boolean }) => {
    const uid = user.uid;
    if (!options?.forceRefresh && verificationInFlightRef.current?.uid === uid) {
      return verificationInFlightRef.current.promise;
    }

    const runVerification = async () => {
      let tokenRefreshPromise: Promise<string> | null = null;
      const refreshTokenOnce = () => {
        if (!tokenRefreshPromise) {
          tokenRefreshPromise = user.getIdToken(true);
        }
        return tokenRefreshPromise;
      };

      const readWithTokenRetry = async (ref: DocumentReference): Promise<PromiseSettledResult<DocumentSnapshot>> => {
        try {
          const snap = await getDocPreferServer(ref);
          return { status: 'fulfilled', value: snap };
        } catch (firstErr) {
          if (isFirestorePermissionError(firstErr)) {
            try {
              await refreshTokenOnce();
              const retrySnap = await getDocPreferServer(ref);
              return { status: 'fulfilled', value: retrySnap };
            } catch (retryErr) {
              return { status: 'rejected', reason: retryErr };
            }
          }
          if (isTransientOfflineError(firstErr)) {
            try {
              await new Promise(res => setTimeout(res, 400));
              const retrySnap = await getDoc(ref);
              return { status: 'fulfilled', value: retrySnap };
            } catch (retryErr) {
              return { status: 'rejected', reason: retryErr };
            }
          }
          return { status: 'rejected', reason: firstErr };
        }
      };

      const [adminResult, profileResult] = await Promise.all([
        readWithTokenRetry(doc(db, 'admins', uid)),
        readWithTokenRetry(doc(db, 'clientProfiles', uid)),
      ]);

      const adminError = adminResult.status === 'rejected' ? adminResult.reason : null;
      const profileError = profileResult.status === 'rejected' ? profileResult.reason : null;
      const adminSnapshot = adminResult.status === 'fulfilled' ? adminResult.value : null;
      const profileSnapshot = profileResult.status === 'fulfilled' ? profileResult.value : null;

      const loadedProfile =
        profileSnapshot && profileSnapshot.exists()
          ? ({ uid, status: 'Active', ...profileSnapshot.data() } as ClientProfile)
          : null;
      const isAdmin = adminSnapshot ? isAdminRecordActive(adminSnapshot) : false;
      const isSuspended = isSuspendedAccountStatus(loadedProfile?.status);

      return {
        adminSnapshot,
        profileSnapshot,
        loadedProfile,
        isAdmin,
        isSuspended,
        adminError,
        profileError,
      };
    };

    const promise = runVerification().finally(() => {
      if (verificationInFlightRef.current?.promise === promise) {
        verificationInFlightRef.current = null;
      }
    });

    verificationInFlightRef.current = { uid, promise };
    return promise;
  };

  const refreshClientProfile = async (): Promise<ClientProfile | null> => {
    const activeUser = auth.currentUser;
    if (!activeUser) {
      setClientProfile(null);
      setClientProfileError('Sign in to access your client profile.');
      return null;
    }

    setIsClientProfileLoading(true);
    setClientProfileError(null);
    const { loadedProfile, isAdmin, isSuspended, profileError } = await verifyAdminAndProfile(activeUser, {
      forceRefresh: true,
    });

    if (auth.currentUser?.uid !== activeUser.uid) {
      return null;
    }

    adminDocActiveRef.current = isAdmin;
    profileSuspendedRef.current = isSuspended;
    setIsPlatformAdmin(isAdmin && !isSuspended);
    setClientProfile(loadedProfile);
    setIsClientProfileLoading(false);

    if (profileError) {
      const msg = isFirestorePermissionError(profileError)
        ? 'Unable to access your client profile (Missing or insufficient permissions). Ensure updated firestore.rules are deployed.'
        : profileError instanceof Error
          ? profileError.message
          : 'Unable to verify your client profile.';
      setClientProfileError(msg);
    } else {
      setClientProfileError(null);
    }

    return loadedProfile;
  };

  useEffect(() => {
    let active = true;
    let authChangeId = 0;
    let adminUnsubscribe: Unsubscribe | null = null;
    let profileUnsubscribe: Unsubscribe | null = null;

    const cleanupDocListeners = () => {
      adminUnsubscribe?.();
      adminUnsubscribe = null;
      profileUnsubscribe?.();
      profileUnsubscribe = null;
    };

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const currentAuthChangeId = ++authChangeId;
      cleanupDocListeners();
      verificationInFlightRef.current = null;
      setFirebaseUser(user);
      if (!initialAuthResolvedRef.current) {
        setIsAuthLoading(true);
      }

      if (!user) {
        adminDocActiveRef.current = false;
        profileSuspendedRef.current = false;
        setIsPlatformAdmin(false);
        setClientProfile(null);
        setClientProfileError(null);
        setIsClientProfileLoading(false);
        setCurrentUser(INITIAL_PLATFORM_USER);
        setActiveModule('dashboard');
        if (appModeRef.current !== 'public') {
          persistAppMode('public');
        }
        if (active && currentAuthChangeId === authChangeId) {
          initialAuthResolvedRef.current = true;
          setIsAuthLoading(false);
        }
        return;
      }

      const startManualEpoch = manualAuthEpochRef.current;
      setIsClientProfileLoading(true);
      setClientProfileError(null);
      const {
        loadedProfile,
        isAdmin,
        isSuspended,
        adminError,
        profileError,
      } = await verifyAdminAndProfile(user);

      if (adminError && !isTransientOfflineError(adminError)) {
        console.warn(`Admin role verification denied or failed for admins/${user.uid}:`, adminError);
      }
      if (profileError && !isTransientOfflineError(profileError)) {
        console.warn(`Client profile verification denied or failed for clientProfiles/${user.uid}:`, profileError);
      }

      if (!active || currentAuthChangeId !== authChangeId) return;

      const staleAfterManualAuth =
        manualAuthFlowInFlightRef.current || manualAuthEpochRef.current !== startManualEpoch;
      const inAdminArea = appModeRef.current === 'workspace' || appModeRef.current === 'admin';
      const profilePermDenied = isFirestorePermissionError(profileError);

      if (!staleAfterManualAuth) {
        adminDocActiveRef.current = isAdmin;
        profileSuspendedRef.current = isSuspended;
        const effectiveAdmin = isAdmin && !isSuspended;
        setIsPlatformAdmin(effectiveAdmin);
        setClientProfile(loadedProfile);
        setClientProfileError(
          profilePermDenied
            ? 'Unable to access your client profile (Missing or insufficient permissions). Ensure updated firestore.rules are deployed.'
            : profileError
              ? profileError instanceof Error
                ? profileError.message
                : 'Unable to load your client profile.'
              : null
        );
        setIsClientProfileLoading(false);

        if (effectiveAdmin) {
          // Verified platform administrator must always enter Admin HQ ('workspace')
          if (appModeRef.current !== 'workspace') {
            persistAppMode('workspace');
          }
        } else {
          // Ordinary client accounts: ensure they do not stay in admin area
          if (inAdminArea) {
            persistAppMode('client');
            setActiveModule('dashboard');
          }
          if (profilePermDenied && appModeRef.current === 'client') {
            setAuthError(
              'Client profile access was denied by Firestore security rules (Missing or insufficient permissions). Ensure updated firestore.rules are deployed.'
            );
          }
        }
      }

      const liveUser: PlatformUser = {
        id: user.uid,
        name: loadedProfile?.displayName || user.displayName || 'Keedohub Member',
        email: user.email || loadedProfile?.email || 'user@keedohub.com',
        status: isSuspended ? 'Suspended' : 'Active',
        avatarUrl: user.photoURL || loadedProfile?.photoURL || undefined,
        createdAt: loadedProfile?.createdAt || new Date().toISOString(),
      };
      setCurrentUser(liveUser);

      // Attach live listeners so mid-session admin revocation or client suspension takes effect immediately
      adminUnsubscribe = onSnapshot(
        doc(db, 'admins', user.uid),
        (snapshot) => {
          if (!active || currentAuthChangeId !== authChangeId) return;
          const docActive = isAdminRecordActive(snapshot);
          adminDocActiveRef.current = docActive;
          const nextAdmin = docActive && !profileSuspendedRef.current;
          setIsPlatformAdmin(nextAdmin);
          if (!nextAdmin && !manualAuthFlowInFlightRef.current && (appModeRef.current === 'workspace' || appModeRef.current === 'admin')) {
            persistAppMode('public');
            setActiveModule('dashboard');
            setAuthError('Your administrator access has been revoked or suspended.');
          }
        },
        (error) => {
          if (!active || currentAuthChangeId !== authChangeId) return;
          console.warn('Admin status listener warning:', error);
          if (isFirestorePermissionError(error)) {
            adminDocActiveRef.current = false;
            setIsPlatformAdmin(false);
            if (!manualAuthFlowInFlightRef.current && (appModeRef.current === 'workspace' || appModeRef.current === 'admin')) {
              persistAppMode('public');
              setActiveModule('dashboard');
              setAuthError('Platform administrator verification failed: Missing or insufficient permissions.');
            }
          }
        },
      );

      profileUnsubscribe = onSnapshot(
        doc(db, 'clientProfiles', user.uid),
        (snapshot) => {
          if (!active || currentAuthChangeId !== authChangeId) return;
          if (auth.currentUser && auth.currentUser.uid !== user.uid) return;
          const nextProfile = snapshot.exists()
            ? ({ uid: user.uid, status: 'Active', ...snapshot.data() } as ClientProfile)
            : null;
          const nextSuspended = isSuspendedAccountStatus(nextProfile?.status);
          profileSuspendedRef.current = nextSuspended;
          setClientProfile(nextProfile);
          setClientProfileError(null);
          setIsClientProfileLoading(false);
          setCurrentUser((prev) => ({
            ...prev,
            id: user.uid,
            name: nextProfile?.displayName || user.displayName || 'Keedohub Member',
            email: user.email || nextProfile?.email || 'user@keedohub.com',
            status: nextSuspended ? 'Suspended' : 'Active',
            avatarUrl: user.photoURL || nextProfile?.photoURL || undefined,
            createdAt: nextProfile?.createdAt || prev.createdAt || new Date().toISOString(),
          }));
          const nextAdmin = adminDocActiveRef.current && !nextSuspended;
          setIsPlatformAdmin(nextAdmin);
          if (nextSuspended && !manualAuthFlowInFlightRef.current && (appModeRef.current === 'workspace' || appModeRef.current === 'admin')) {
            persistAppMode('public');
            setActiveModule('dashboard');
            setAuthError('This account has been suspended. Contact KeedoHub support for access.');
          }
        },
        (error) => {
          if (!active || currentAuthChangeId !== authChangeId) return;
          console.warn('Client profile listener warning:', error);
          if (isFirestorePermissionError(error)) {
            const msg = 'Unable to access your client profile (Missing or insufficient permissions). Ensure updated firestore.rules are deployed.';
            setClientProfileError(msg);
            if (!manualAuthFlowInFlightRef.current && (appModeRef.current === 'client' || appModeRef.current === 'workspace' || appModeRef.current === 'admin')) {
              setAuthError(msg);
            }
          }
        },
      );

      // Sync authenticated user document when registration is not managing creation
      if (!registrationInFlightRef.current) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const existingUser = await getDoc(userDocRef);
          if (!active || currentAuthChangeId !== authChangeId || registrationInFlightRef.current) return;
          const now = new Date().toISOString();
          if (existingUser.exists()) {
            await setDoc(userDocRef, {
              displayName: loadedProfile?.displayName || user.displayName || 'Keedohub Member',
              photoURL: user.photoURL || '',
              updatedAt: now,
            }, { merge: true });
          } else {
            await setDoc(userDocRef, {
              uid: user.uid,
              email: user.email || '',
              displayName: loadedProfile?.displayName || user.displayName || 'Keedohub Member',
              photoURL: user.photoURL || '',
              createdAt: now,
              updatedAt: now,
            });
          }
        } catch (err) {
          if (!isFirestorePermissionError(err) && !isTransientOfflineError(err)) {
            console.warn('Firestore user profile sync warning:', err);
          }
        }
      }

      if (active && currentAuthChangeId === authChangeId) {
        initialAuthResolvedRef.current = true;
        setIsAuthLoading(false);
      }
    });

    return () => {
      active = false;
      authChangeId += 1;
      cleanupDocListeners();
      unsubscribe();
    };
  }, []);

  const registerWithEmail = async ({
    fullName,
    email,
    password,
    accountType,
    organizationName,
    primaryGenre,
    primaryRole,
    industryVertical,
    businessType,
  }: RegisterWithEmailInput) => {
    setAuthError(null);
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedOrg = (organizationName || '').trim() || trimmedName;

    if (!trimmedName || trimmedName.length > 100) {
      throw new Error('Enter your full name (up to 100 characters).');
    }
    const emailIssue = validateEmailInput(trimmedEmail);
    if (emailIssue) {
      throw new Error(emailIssue);
    }
    const passwordIssue = validatePasswordInput(password);
    if (passwordIssue) {
      throw new Error(passwordIssue);
    }
    if (accountType !== 'Artist' && accountType !== 'Brand') {
      throw new Error('Choose Artist or Brand for your workspace experience.');
    }
    if (trimmedOrg.length > 100) {
      throw new Error('Workspace name must be 100 characters or fewer.');
    }

    registrationInFlightRef.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      const user = credential.user;
      await updateProfile(user, { displayName: trimmedName });

      const now = new Date().toISOString();
      const profilePayload: ClientProfile = {
        uid: user.uid,
        displayName: trimmedName,
        email: user.email || trimmedEmail,
        photoURL: user.photoURL || '',
        accountType,
        organizationName: trimmedOrg,
        onboardingComplete: true,
        memberId: deriveDeterministicMemberId(accountType, user.uid),
        memberSince: now,
        createdAt: now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'clientProfiles', user.uid), profilePayload);
      const workspace = await ensureClientWorkspace(user.uid, {
        primaryGenre,
        primaryRole,
        industryVertical,
        businessType,
      });
      void ensureClientMemberIdRemote(accountType, user.uid).catch(() => null);

      const userRef = doc(db, 'users', user.uid);
      const existingUser = await getDoc(userRef);
      if (existingUser.exists()) {
        await setDoc(userRef, {
          displayName: trimmedName,
          photoURL: user.photoURL || '',
          accountType,
          organizationName: trimmedOrg,
          onboardingComplete: true,
          updatedAt: now,
        }, { merge: true });
      } else {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email || trimmedEmail,
          displayName: trimmedName,
          photoURL: user.photoURL || '',
          accountType,
          organizationName: trimmedOrg,
          onboardingComplete: true,
          createdAt: now,
          updatedAt: now,
        });
      }

      adminDocActiveRef.current = false;
      profileSuspendedRef.current = false;
      setClientProfile({ ...profilePayload, workspaceId: workspace.id });
      setIsPlatformAdmin(false);
      setCurrentUser({
        id: user.uid,
        name: trimmedName,
        email: user.email || trimmedEmail,
        status: 'Active',
        avatarUrl: user.photoURL || undefined,
        createdAt: now,
      });
      clearPublicAuthHash();
      persistAppMode('client');
    } catch (error) {
      const message = friendlyFirebaseAuthError(error, 'Could not create your account. Please try again.');
      setAuthError(message);
      throw new Error(message);
    } finally {
      registrationInFlightRef.current = false;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    const trimmedEmail = email.trim();
    const emailIssue = validateEmailInput(trimmedEmail);
    if (emailIssue) {
      throw new Error(emailIssue);
    }
    if (!password) {
      throw new Error('Enter your password.');
    }

    manualAuthEpochRef.current += 1;
    manualAuthFlowInFlightRef.current = true;
    try {
      const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      await credential.user.getIdToken(true);
      const { loadedProfile, isAdmin, isSuspended, profileError } = await verifyAdminAndProfile(credential.user);

      if (isSuspended) {
        await firebaseSignOut(auth);
        adminDocActiveRef.current = false;
        profileSuspendedRef.current = true;
        setIsPlatformAdmin(false);
        setClientProfile(null);
        setClientProfileError(null);
        persistAppMode('public');
        const suspendedMessage = 'This client account is suspended. Contact KeedoHub support for access.';
        setAuthError(suspendedMessage);
        throw new Error(suspendedMessage);
      }

      if (profileError) {
        const permMsg = isFirestorePermissionError(profileError)
          ? 'Unable to access your client profile (Missing or insufficient permissions). Ensure updated firestore.rules are deployed.'
          : profileError instanceof Error
            ? profileError.message
            : 'Unable to load your client profile.';
        setClientProfileError(permMsg);
        if (!isAdmin) {
          setAuthError(permMsg);
        }
      } else {
        setClientProfileError(null);
      }

      const effectiveAdmin = isAdmin && !isSuspended;
      adminDocActiveRef.current = isAdmin;
      profileSuspendedRef.current = false;
      setIsPlatformAdmin(effectiveAdmin);
      setClientProfile(loadedProfile);
      clearPublicAuthHash();
      // Verified PlatformAdmin always enters Admin HQ ('workspace'); ordinary accounts enter 'client'
      persistAppMode(effectiveAdmin ? 'workspace' : 'client');
    } catch (error) {
      const message = friendlyFirebaseAuthError(error, 'Sign in failed. Please check your credentials.');
      setAuthError(message);
      throw new Error(message);
    } finally {
      manualAuthFlowInFlightRef.current = false;
    }
  };

  const loginAdminWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    const trimmedEmail = email.trim();
    const emailIssue = validateEmailInput(trimmedEmail);
    if (emailIssue) {
      throw new Error(emailIssue);
    }
    if (!password) {
      throw new Error('Enter your password.');
    }

    manualAuthEpochRef.current += 1;
    manualAuthFlowInFlightRef.current = true;
    try {
      const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      await credential.user.getIdToken(true);
      const {
        adminSnapshot,
        loadedProfile,
        isAdmin,
        isSuspended,
        adminError,
        profileError,
      } = await verifyAdminAndProfile(credential.user);

      if (adminError) {
        await firebaseSignOut(auth);
        adminDocActiveRef.current = false;
        setIsPlatformAdmin(false);
        setClientProfile(null);
        persistAppMode('public');
        const permMsg = 'Could not verify administrator permissions (Firestore rules denied /admins access). Deploy updated firestore.rules and verify the PlatformAdmin role.';
        setAuthError(permMsg);
        throw new Error(permMsg);
      }

      if (profileError) {
        await firebaseSignOut(auth);
        adminDocActiveRef.current = false;
        setIsPlatformAdmin(false);
        setClientProfile(null);
        persistAppMode('public');
        const profilePermMsg = 'Could not verify account status (Firestore rules denied /clientProfiles access). Deploy updated firestore.rules and try again.';
        setAuthError(profilePermMsg);
        throw new Error(profilePermMsg);
      }

      if (!isAdmin || isSuspended) {
        await firebaseSignOut(auth);
        adminDocActiveRef.current = false;
        profileSuspendedRef.current = isSuspended;
        setIsPlatformAdmin(false);
        setClientProfile(null);
        persistAppMode('public');
        const deniedMessage = adminSnapshot?.exists() || isSuspended
          ? 'Administrator access for this account has been revoked, suspended, or is missing the PlatformAdmin role.'
          : 'This account is not authorized to access KeedoHub Admin HQ.';
        setAuthError(deniedMessage);
        throw new Error(deniedMessage);
      }

      adminDocActiveRef.current = true;
      profileSuspendedRef.current = false;
      setIsPlatformAdmin(true);
      setClientProfile(loadedProfile);
      clearPublicAuthHash();
      persistAppMode('workspace');
    } catch (error) {
      const message = friendlyFirebaseAuthError(error, 'Administrator sign-in failed.');
      setAuthError(message);
      throw new Error(message);
    } finally {
      manualAuthFlowInFlightRef.current = false;
    }
  };

  const sendPasswordReset = async (email: string) => {
    setAuthError(null);
    const trimmedEmail = email.trim();
    const emailIssue = validateEmailInput(trimmedEmail);
    if (emailIssue) {
      throw new Error(emailIssue);
    }

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
    } catch (error: any) {
      // Do not reveal whether an account exists for a given email address
      if (error?.code === 'auth/user-not-found') {
        return;
      }
      const message = friendlyFirebaseAuthError(error, 'Could not send password reset instructions.');
      setAuthError(message);
      throw new Error(message);
    }
  };

  const loginWithGoogle = async (options?: GoogleLoginOptions) => {
    setAuthError(null);
    const intent = options?.intent === 'register' ? 'register' : 'login';
    if (intent === 'register') {
      registrationInFlightRef.current = true;
    }
    manualAuthEpochRef.current += 1;
    manualAuthFlowInFlightRef.current = true;
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res?.user) {
        await res.user.getIdToken(true);
        const {
          loadedProfile: existingProfile,
          isAdmin,
          isSuspended,
          adminError,
          profileError,
        } = await verifyAdminAndProfile(res.user);

        if (adminError) {
          console.warn(`Admin status check skipped or denied for admins/${res.user.uid}:`, adminError);
        }

        if (profileError) {
          console.warn(`Client profile read failed for clientProfiles/${res.user.uid}:`, profileError);
          if (adminError) {
            adminDocActiveRef.current = false;
            setIsPlatformAdmin(false);
            setAuthError('Could not verify platform access. Confirm Firestore rules are deployed for this database and try again.');
            clearPublicAuthHash();
            persistAppMode('client');
            return;
          }
          if (isFirestorePermissionError(profileError) && !isAdmin) {
            setAuthError('Could not load your client profile due to Firestore permissions. Confirm security rules are deployed and try again.');
          }
        }

        if (isSuspended) {
          await firebaseSignOut(auth);
          adminDocActiveRef.current = false;
          profileSuspendedRef.current = true;
          setIsPlatformAdmin(false);
          setClientProfile(null);
          persistAppMode('public');
          setAuthError('This client account is suspended. Contact KeedoHub support for access.');
          return;
        }

        let resolvedProfile: ClientProfile | null = existingProfile;

        if (intent === 'register' && (!existingProfile || existingProfile.onboardingComplete !== true)) {
          const accountType: 'Artist' | 'Brand' = options?.accountType === 'Brand' ? 'Brand' : 'Artist';
          const fallbackName = res.user.email?.split('@')[0] || 'Keedohub Member';
          const trimmedName = ((options?.fullName || res.user.displayName || fallbackName).trim() || fallbackName).slice(0, 100);
          const trimmedOrg = ((options?.organizationName || trimmedName).trim() || trimmedName).slice(0, 100);
          const now = new Date().toISOString();

          const profileRef = doc(db, 'clientProfiles', res.user.uid);
          if (existingProfile) {
            await setDoc(profileRef, {
              displayName: trimmedName,
              photoURL: res.user.photoURL || existingProfile.photoURL || '',
              accountType,
              organizationName: trimmedOrg,
              onboardingComplete: true,
              updatedAt: now,
            }, { merge: true });
          } else {
            await setDoc(profileRef, {
              uid: res.user.uid,
              displayName: trimmedName,
              email: res.user.email || '',
              photoURL: res.user.photoURL || '',
              accountType,
              organizationName: trimmedOrg,
              onboardingComplete: true,
              createdAt: now,
              updatedAt: now,
            });
          }

          const workspace = await ensureClientWorkspace(res.user.uid, {
            primaryGenre: options?.primaryGenre,
            primaryRole: options?.primaryRole,
            industryVertical: options?.industryVertical,
            businessType: options?.businessType,
          });

          const userRef = doc(db, 'users', res.user.uid);
          const existingUser = await getDoc(userRef);
          if (existingUser.exists()) {
            await setDoc(userRef, {
              displayName: trimmedName,
              photoURL: res.user.photoURL || '',
              accountType,
              organizationName: trimmedOrg,
              onboardingComplete: true,
              updatedAt: now,
            }, { merge: true });
          } else {
            await setDoc(userRef, {
              uid: res.user.uid,
              email: res.user.email || '',
              displayName: trimmedName,
              photoURL: res.user.photoURL || '',
              accountType,
              organizationName: trimmedOrg,
              onboardingComplete: true,
              createdAt: now,
              updatedAt: now,
            });
          }

          resolvedProfile = {
            uid: res.user.uid,
            displayName: trimmedName,
            email: res.user.email || existingProfile?.email || '',
            photoURL: res.user.photoURL || existingProfile?.photoURL || '',
            accountType,
            organizationName: trimmedOrg,
            onboardingComplete: true,
            workspaceId: workspace.id,
            createdAt: existingProfile?.createdAt || now,
            updatedAt: now,
          };
          setCurrentUser({
            id: res.user.uid,
            name: trimmedName,
            email: res.user.email || existingProfile?.email || 'user@keedohub.com',
            status: 'Active',
            avatarUrl: res.user.photoURL || undefined,
            createdAt: existingProfile?.createdAt || now,
          });
        } else if (!(intent === 'login' && isAdmin) && resolvedProfile && resolvedProfile.onboardingComplete === true) {
          // Returning Google client user: preserve existing accountType & organizationName and ensure workspace exists
          try {
            const workspace = await ensureClientWorkspace(res.user.uid);
            resolvedProfile = { ...resolvedProfile, workspaceId: workspace.id };
          } catch (workspaceErr) {
            console.warn('Returning client workspace check warning:', workspaceErr);
          }
        }

        const effectiveAdmin = isAdmin && !isSuspended;
        if (intent === 'login' && adminError && isFirestorePermissionError(adminError)) {
          setAuthError('Platform authorization verification failed on /admins/{uid} (Missing or insufficient permissions).');
        }
        profileSuspendedRef.current = false;
        adminDocActiveRef.current = isAdmin;
        setClientProfile(resolvedProfile);
        setIsPlatformAdmin(effectiveAdmin);
        clearPublicAuthHash();
        // A verified platform administrator always enters Admin HQ ('workspace'); ordinary users enter client workspace
        const nextMode = effectiveAdmin ? 'workspace' : 'client';
        persistAppMode(nextMode);
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        console.info('Google Sign-In popup closed or cancelled by user.');
        return;
      }
      const message = friendlyFirebaseAuthError(err, 'Google sign-in failed. Please try again.');
      console.error('Google Sign-In Error:', err);
      setAuthError(message);
    } finally {
      registrationInFlightRef.current = false;
      manualAuthFlowInFlightRef.current = false;
    }
  };

  const enterWorkspace = () => {
    if (!firebaseUser) {
      if (typeof window !== 'undefined') {
        window.location.hash = 'login';
      }
      persistAppMode('public');
      return;
    }
    clearPublicAuthHash();
    const isAdminUser = (isPlatformAdmin || adminDocActiveRef.current) && (clientProfile ? !isSuspendedAccountStatus(clientProfile.status) : true);
    const nextMode = isAdminUser ? 'workspace' : 'client';
    persistAppMode(nextMode);
  };

  const logout = async () => {
    try {
      await firebaseSignOut(auth);
      verificationInFlightRef.current = null;
      adminDocActiveRef.current = false;
      profileSuspendedRef.current = false;
      setIsPlatformAdmin(false);
      setClientProfile(null);
      setClientProfileError(null);
      setIsClientProfileLoading(false);
      setCurrentUser(INITIAL_PLATFORM_USER);
      setActiveModule('dashboard');
      setAuthError(null);
      persistAppMode('public');
    } catch (err) {
      console.error('Sign-Out Error:', err);
      setAuthError(friendlyFirebaseAuthError(err, 'Sign out failed. Please try again.'));
    }
  };

  const [workspaces, setWorkspaces] = useState<Workspace[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_workspaces`);
      return stored ? JSON.parse(stored) : INITIAL_WORKSPACES;
    } catch {
      return INITIAL_WORKSPACES;
    }
  });

  const [memberships] = useState<WorkspaceMembership[]>(INITIAL_MEMBERSHIPS);
  
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace>(() => {
    try {
      const storedId = localStorage.getItem(`${STORAGE_KEY}_activeWorkspaceId`);
      const ws = workspaces.find(w => w.id === storedId) || workspaces[0];
      return ws;
    } catch {
      return workspaces[0];
    }
  });

  // Migration logic for existing session data (guaranteeing exact workspace attribution)
  useEffect(() => {
    const defaultWsId = INITIAL_WORKSPACES[0].id;
    
    setArtists(prev => prev.map(a => a.workspaceId ? a : { ...a, workspaceId: defaultWsId }));
    setReleases(prev => prev.map(r => r.workspaceId ? r : { ...r, workspaceId: defaultWsId }));
    setCampaigns(prev => prev.map(c => c.workspaceId ? c : { ...c, workspaceId: defaultWsId }));
    setDocuments(prev => prev.map(d => d.workspaceId ? d : { ...d, workspaceId: defaultWsId }));
    setBrandAssets(prev => prev.map(b => b.workspaceId ? b : { ...b, workspaceId: defaultWsId }));
    setTasks(prev => prev.map(t => t.workspaceId ? t : { ...t, workspaceId: defaultWsId }));
    setPressReleases(prev => prev.map(p => p.workspaceId ? p : { ...p, workspaceId: defaultWsId }));
    setMediaContacts(prev => prev.map(m => m.workspaceId ? m : { ...m, workspaceId: defaultWsId }));

    // Ensure client sample workspaces and entities exist if starting from previously saved session
    setWorkspaces(prev => {
      const existingIds = new Set(prev.map(w => w.id));
      const missing = INITIAL_WORKSPACES.filter(w => !existingIds.has(w.id));
      return missing.length > 0 ? [...prev, ...missing] : prev;
    });

    setReleases(prev => {
      const existingIds = new Set(prev.map(r => r.id));
      const missing = INITIAL_RELEASES.filter(r => !existingIds.has(r.id));
      return missing.length > 0 ? [...prev, ...missing] : prev;
    });

    setDocuments(prev => {
      const existingIds = new Set(prev.map(d => d.id));
      const missing = INITIAL_DOCUMENTS.filter(d => !existingIds.has(d.id));
      return missing.length > 0 ? [...prev, ...missing] : prev;
    });

    setBrandAssets(prev => {
      const existingIds = new Set(prev.map(b => b.id));
      const missing = INITIAL_BRAND_ASSETS.filter(b => !existingIds.has(b.id));
      return missing.length > 0 ? [...prev, ...missing] : prev;
    });

    setTasks(prev => {
      const existingIds = new Set(prev.map(t => t.id));
      const missing = INITIAL_TASKS.filter(t => !existingIds.has(t.id));
      return missing.length > 0 ? [...prev, ...missing] : prev;
    });
  }, []);

  const switchWorkspace = (workspaceId: string) => {
    const ws = workspaces.find(w => w.id === workspaceId);
    if (ws) {
      setActiveWorkspace(ws);
      localStorage.setItem(`${STORAGE_KEY}_activeWorkspaceId`, workspaceId);
      logActivity('Switched Workspace', 'dashboard', `Moved to ${ws.name} workspace`);

      // Guard cross-category module exposure
      const cat = normalizeClientCategory(ws.clientCategory || ws.type);
      if (cat === 'artist' && ['documents', 'cards', 'blogger'].includes(activeModule)) {
        setActiveModule('dashboard');
      } else if (cat === 'brand' && ['artists', 'releases', 'celebration', 'promotion'].includes(activeModule)) {
        setActiveModule('dashboard');
      }
    }
  };

  const createWorkspace = (workspaceData: Omit<Workspace, 'id' | 'createdAt'>): Workspace => {
    const newWs: Workspace = {
      ...workspaceData,
      id: `ws-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString()
    };
    setWorkspaces(prev => [...prev, newWs]);
    setActiveWorkspace(newWs);
    setActiveModule('dashboard');
    try {
      localStorage.setItem(`${STORAGE_KEY}_activeWorkspaceId`, newWs.id);
    } catch {}
    logActivity('Created Workspace', 'dashboard', `Created new ${newWs.type} workspace: "${newWs.name}"`);
    return newWs;
  };

  const updateWorkspaceBrand = (workspaceId: string, updates: Partial<WorkspaceBrand>) => {
    setWorkspaces(prev => prev.map(w => {
      if (w.id === workspaceId) {
        const updated = {
          ...w,
          brand: { ...w.brand, ...updates }
        };
        if (activeWorkspace.id === workspaceId) {
          setActiveWorkspace(updated);
        }
        return updated;
      }
      return w;
    }));
    logActivity('Updated Workspace Brand', 'brand', `Modified brand parameters for workspace ${workspaceId}`);
  };

  const approveDeliverable = (releaseId: string) => {
    setReleases(prev => prev.map(r => {
      if (r.id === releaseId) {
        return {
          ...r,
          checklist: {
            ...r.checklist,
            artworkApproved: true
          }
        };
      }
      return r;
    }));

    logActivity('Approved Deliverable', 'releases', `Client signed off on artwork for release ${releaseId}`);
  };

  // Operator access check (Decoupled from ws-lyrical-ent workspace membership)
  const canAccessProductionCenter = isPlatformAdmin && !isSuspendedAccountStatus(clientProfile?.status);

  // Phase 4: Admin / Operator Access & Management (Decoupled from ws-lyrical-ent workspace membership)
  // Explicit null check for clientProfile to ensure admin center access works correctly
  // even when no client profile exists for the admin account
  const canAccessAdminCenter = isPlatformAdmin && (clientProfile ? !isSuspendedAccountStatus(clientProfile.status) : true);

  const addServicePackage = (pkgData: Omit<ServicePackage, 'id' | 'createdAt' | 'updatedAt'>): ServicePackage => {
    const newPkg: ServicePackage = {
      ...pkgData,
      id: `pkg-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setServicePackages(prev => [newPkg, ...prev]);
    logActivity('Created Service Package', 'admin', `Created package "${newPkg.name}" (${newPkg.category})`);
    return newPkg;
  };

  const updateServicePackage = (id: string, updates: Partial<ServicePackage>) => {
    setServicePackages(prev => prev.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p));
    logActivity('Updated Service Package', 'admin', `Modified package specs for ${id}`);
  };

  const deleteServicePackage = (id: string) => {
    setServicePackages(prev => prev.filter(p => p.id !== id));
    logActivity('Deleted Service Package', 'admin', `Removed service package ${id}`);
  };

  const toggleServicePackageActive = (id: string) => {
    setServicePackages(prev => prev.map(p => p.id === id ? { ...p, isActive: !p.isActive, updatedAt: new Date().toISOString() } : p));
    logActivity('Toggled Service Status', 'admin', `Toggled catalog status for package ${id}`);
  };

  const updateWorkspaceStatus = (workspaceId: string, status: 'Active' | 'Onboarding' | 'Paused' | 'Archived') => {
    setWorkspaces(prev => prev.map(w => {
      if (w.id === workspaceId) {
        const updated = { ...w, status, updatedAt: new Date().toISOString() };
        if (activeWorkspace.id === workspaceId) {
          setActiveWorkspace(updated);
        }
        return updated;
      }
      return w;
    }));
    logActivity('Updated Workspace Status', 'admin', `Workspace ${workspaceId} status updated to ${status}`);
  };

  const updateWorkspaceDetails = (workspaceId: string, updates: Partial<Workspace>) => {
    setWorkspaces(prev => prev.map(w => {
      if (w.id === workspaceId) {
        const updated = { ...w, ...updates, updatedAt: new Date().toISOString() };
        if (activeWorkspace.id === workspaceId) {
          setActiveWorkspace(updated);
        }
        return updated;
      }
      return w;
    }));
    logActivity('Updated Workspace Details', 'admin', `Updated configuration for workspace ${workspaceId}`);
  };

  const assignServicePackageToWorkspace = (workspaceId: string, packageId: string) => {
    setWorkspaces(prev => prev.map(w => {
      if (w.id === workspaceId) {
        const currentPackages = w.contractedPackageIds || [];
        if (currentPackages.includes(packageId)) return w;
        const updated = {
          ...w,
          contractedPackageIds: [...currentPackages, packageId],
          updatedAt: new Date().toISOString()
        };
        if (activeWorkspace.id === workspaceId) {
          setActiveWorkspace(updated);
        }
        return updated;
      }
      return w;
    }));
    logActivity('Assigned Service Package', 'admin', `Assigned package ${packageId} to client workspace ${workspaceId}`);
  };

  const removeServicePackageFromWorkspace = (workspaceId: string, packageId: string) => {
    setWorkspaces(prev => prev.map(w => {
      if (w.id === workspaceId) {
        const currentPackages = w.contractedPackageIds || [];
        const updated = {
          ...w,
          contractedPackageIds: currentPackages.filter(pid => pid !== packageId),
          updatedAt: new Date().toISOString()
        };
        if (activeWorkspace.id === workspaceId) {
          setActiveWorkspace(updated);
        }
        return updated;
      }
      return w;
    }));
    logActivity('Removed Service Package', 'admin', `Removed package ${packageId} from client workspace ${workspaceId}`);
  };

  const updateReleaseDeliverables = (releaseId: string, deliverables: ReleaseDeliverableItem[]) => {
    setReleases(prev => prev.map(r => r.id === releaseId ? { ...r, deliverables } : r));
    logActivity('Updated Release Deliverables', 'releases', `Updated deliverables checklist for release ${releaseId}`);
  };

  const updateDeliverableStage = (releaseId: string, deliverableId: string, stage: DeliverableWorkflowStage) => {
    setReleases(prev => prev.map(r => {
      if (r.id === releaseId) {
        const updatedDeliverables = (r.deliverables || []).map(d => 
          d.id === deliverableId ? { ...d, stage } : d
        );
        return { ...r, deliverables: updatedDeliverables };
      }
      return r;
    }));
    logActivity('Updated Deliverable Stage', 'releases', `Stage set to "${stage}" for deliverable ${deliverableId}`);
  };

  const publishDeliverableToClient = (releaseId: string, deliverableId: string, isPublished: boolean) => {
    setReleases(prev => prev.map(r => {
      if (r.id === releaseId) {
        const updatedDeliverables = (r.deliverables || []).map(d => 
          d.id === deliverableId ? { 
            ...d, 
            isClientPublished: isPublished, 
            publishedAt: isPublished ? new Date().toISOString() : undefined 
          } : d
        );
        return { ...r, deliverables: updatedDeliverables };
      }
      return r;
    }));
    logActivity('Published Deliverable', 'releases', `${isPublished ? 'Published' : 'Unpublished'} deliverable ${deliverableId} for client review`);
  };

  const clientApproveReleaseDeliverable = (releaseId: string, deliverableId: string, feedback?: string) => {
    setReleases(prev => prev.map(r => {
      if (r.id === releaseId) {
        const updatedDeliverables = (r.deliverables || []).map(d => 
          d.id === deliverableId ? { 
            ...d, 
            stage: 'Delivered' as const, 
            clientApproved: true, 
            approvedAt: new Date().toISOString(),
            clientFeedback: feedback || 'Approved by client'
          } : d
        );
        const allApproved = updatedDeliverables.length > 0 && updatedDeliverables.every(d => d.clientApproved);
        return { 
          ...r, 
          deliverables: updatedDeliverables,
          clientApprovalStatus: allApproved ? 'Approved' as const : r.clientApprovalStatus,
          clientApprovalDate: allApproved ? new Date().toISOString() : r.clientApprovalDate,
          checklist: {
            ...r.checklist,
            artworkApproved: true
          }
        };
      }
      return r;
    }));
    logActivity('Client Deliverable Signoff', 'releases', `Client approved deliverable ${deliverableId}`);
  };

  const clientRequestRevisionDeliverable = (releaseId: string, deliverableId: string, feedback: string) => {
    setReleases(prev => prev.map(r => {
      if (r.id === releaseId) {
        const updatedDeliverables = (r.deliverables || []).map(d => 
          d.id === deliverableId ? { 
            ...d, 
            stage: 'Revision Required' as const, 
            revisionCount: d.revisionCount + 1,
            clientFeedback: feedback 
          } : d
        );
        return { 
          ...r, 
          deliverables: updatedDeliverables,
          clientApprovalStatus: 'Revision Requested' as const
        };
      }
      return r;
    }));
    logActivity('Client Revision Request', 'releases', `Client requested revision on deliverable ${deliverableId}: "${feedback}"`);
  };

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_artists`, JSON.stringify(artists));
      localStorage.setItem(`${STORAGE_KEY}_releases`, JSON.stringify(releases));
      localStorage.setItem(`${STORAGE_KEY}_campaigns`, JSON.stringify(campaigns));
      localStorage.setItem(`${STORAGE_KEY}_brandAssets`, JSON.stringify(brandAssets));
      localStorage.setItem(`${STORAGE_KEY}_tasks`, JSON.stringify(tasks));
      localStorage.setItem(`${STORAGE_KEY}_activities`, JSON.stringify(activities));
      localStorage.setItem(`${STORAGE_KEY}_pressReleases`, JSON.stringify(pressReleases));
      localStorage.setItem(`${STORAGE_KEY}_mediaContacts`, JSON.stringify(mediaContacts));
      localStorage.setItem(`${STORAGE_KEY}_bloggerSettings`, JSON.stringify(bloggerSettings));
      localStorage.setItem(`${STORAGE_KEY}_brandGuidelines`, JSON.stringify(brandGuidelines));
      localStorage.setItem(`${STORAGE_KEY}_releaseProjects`, JSON.stringify(releaseProjects));
      localStorage.setItem(`${STORAGE_KEY}_campaignDesigns`, JSON.stringify(campaignDesigns));
      localStorage.setItem(`${STORAGE_KEY}_servicePackages`, JSON.stringify(servicePackages));
      localStorage.setItem(`${STORAGE_KEY}_productionProjects`, JSON.stringify(productionProjects));
      localStorage.setItem(`${STORAGE_KEY}_workspaces`, JSON.stringify(workspaces));
      localStorage.setItem(`${STORAGE_KEY}_activeWorkspaceId`, activeWorkspace.id);
    } catch (e) {
      console.warn('Storage sync error:', e);
    }
  }, [artists, releases, campaigns, documents, brandAssets, tasks, activities, pressReleases, mediaContacts, bloggerSettings, brandGuidelines, releaseProjects, campaignDesigns, servicePackages, workspaces, activeWorkspace.id, productionProjects]);

  const logActivity = (action: string, module: AppModule, details: string) => {
    const newLog: ActivityLog = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor: 'Ojo Abdulkareem',
      role: currentRole,
      action,
      module,
      details
    };
    setActivities(prev => [newLog, ...prev.slice(0, 49)]);
  };

  const addArtist = (artistData: Omit<Artist, 'id' | 'createdAt' | 'updatedAt'>): Artist => {
    const newArtist: Artist = {
      ...artistData,
      workspaceId: activeWorkspace.id,
      id: `art-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setArtists(prev => [newArtist, ...prev]);
    logActivity('Added Artist', 'artists', `Added artist profile for ${newArtist.name}`);
    return newArtist;
  };

  const updateArtist = (id: string, updates: Partial<Artist>) => {
    setArtists(prev => prev.map(a => a.id === id ? { ...a, ...updates, updatedAt: new Date().toISOString() } : a));
    logActivity('Updated Artist', 'artists', `Updated profile records for ID: ${id}`);
  };

  const deleteArtist = (id: string) => {
    const artist = artists.find(a => a.id === id);
    setArtists(prev => prev.filter(a => a.id !== id));
    logActivity('Deleted Artist', 'artists', `Removed artist profile ${artist?.name || id}`);
  };

  const addRelease = (releaseData: Omit<MusicRelease, 'id' | 'createdAt'>): MusicRelease => {
    const newRelease: MusicRelease = {
      ...releaseData,
      workspaceId: activeWorkspace.id,
      id: `rel-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString()
    };
    setReleases(prev => [newRelease, ...prev]);
    logActivity('Scheduled Release', 'releases', `Created release entry: "${newRelease.title}" (${newRelease.type})`);
    return newRelease;
  };

  const updateRelease = (id: string, updates: Partial<MusicRelease>) => {
    setReleases(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
    logActivity('Updated Release', 'releases', `Updated release record ID: ${id}`);
  };

  const deleteRelease = (id: string) => {
    const rel = releases.find(r => r.id === id);
    setReleases(prev => prev.filter(r => r.id !== id));
    logActivity('Deleted Release', 'releases', `Removed release "${rel?.title || id}"`);
  };

  const addCampaign = (campaignData: Omit<CreativeCampaign, 'id' | 'createdAt'>): CreativeCampaign => {
    const newCamp: CreativeCampaign = {
      ...campaignData,
      workspaceId: activeWorkspace.id,
      id: `camp-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString()
    };
    setCampaigns(prev => [newCamp, ...prev]);
    logActivity('Initiated Campaign', 'campaigns', `Launched campaign: "${newCamp.title}"`);
    return newCamp;
  };

  const updateCampaign = (id: string, updates: Partial<CreativeCampaign>) => {
    setCampaigns(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    logActivity('Updated Campaign', 'campaigns', `Updated campaign ID: ${id}`);
  };

  const deleteCampaign = (id: string) => {
    setCampaigns(prev => prev.filter(c => c.id !== id));
    logActivity('Deleted Campaign', 'campaigns', `Removed campaign ID: ${id}`);
  };

  const addDocument = (docData: Omit<CorporateDocument, 'id' | 'createdAt' | 'updatedAt'>): CorporateDocument => {
    const newDoc: CorporateDocument = {
      ...docData,
      workspaceId: activeWorkspace.id,
      id: `doc-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setDocuments(prev => [newDoc, ...prev]);
    logActivity('Generated Document', 'documents', `Created ${newDoc.type.toUpperCase()}: ${newDoc.title}`);
    return newDoc;
  };

  const updateDocument = (id: string, updates: Partial<CorporateDocument>) => {
    setDocuments(prev => prev.map(d => d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d));
    logActivity('Updated Document', 'documents', `Modified document reference: ${id}`);
  };

  const deleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
    logActivity('Deleted Document', 'documents', `Removed document ID: ${id}`);
  };

  const addBrandAsset = (assetData: Omit<BrandAsset, 'id' | 'uploadedAt'>): BrandAsset => {
    const newAsset: BrandAsset = {
      ...assetData,
      workspaceId: activeWorkspace.id,
      id: `brand-${Date.now().toString().slice(-5)}`,
      uploadedAt: new Date().toISOString()
    };
    setBrandAssets(prev => [newAsset, ...prev]);
    logActivity('Uploaded Brand Asset', 'brand', `Added ${newAsset.name} (${newAsset.version})`);
    return newAsset;
  };

  const updateBrandAsset = (id: string, updates: Partial<BrandAsset>) => {
    setBrandAssets(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
    logActivity('Updated Brand Asset', 'brand', `Updated asset metadata ID: ${id}`);
  };

  const deleteBrandAsset = (id: string) => {
    setBrandAssets(prev => prev.filter(b => b.id !== id));
    logActivity('Archived Asset', 'brand', `Archived brand asset ID: ${id}`);
  };

  const addTask = (taskData: Omit<OperationTask, 'id' | 'createdAt'>): OperationTask => {
    const newTask: OperationTask = {
      ...taskData,
      workspaceId: activeWorkspace.id,
      id: `tsk-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString()
    };
    setTasks(prev => [newTask, ...prev]);
    logActivity('Created Task', 'operations', `Assigned task: "${newTask.title}"`);
    return newTask;
  };

  const updateTask = (id: string, updates: Partial<OperationTask>) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const addPressRelease = (prData: Omit<PressRelease, 'id'>): PressRelease => {
    const newPr: PressRelease = {
      ...prData,
      workspaceId: activeWorkspace.id,
      id: `pr-${Date.now().toString().slice(-5)}`
    };
    setPressReleases(prev => [newPr, ...prev]);
    logActivity('Drafted Press Release', 'press', `Composed: "${newPr.title}"`);
    return newPr;
  };

  const updatePressRelease = (id: string, updates: Partial<PressRelease>) => {
    setPressReleases(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deletePressRelease = (id: string) => {
    setPressReleases(prev => prev.filter(p => p.id !== id));
  };

  const addMediaContact = (contactData: Omit<MediaContact, 'id'>): MediaContact => {
    const newContact: MediaContact = {
      ...contactData,
      workspaceId: activeWorkspace.id,
      id: `med-${Date.now().toString().slice(-5)}`
    };
    setMediaContacts(prev => [newContact, ...prev]);
    return newContact;
  };

  const updateMediaContact = (id: string, updates: Partial<MediaContact>) => {
    setMediaContacts(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  const deleteMediaContact = (id: string) => {
    setMediaContacts(prev => prev.filter(m => m.id !== id));
  };

  const addReleaseProject = (projectData: Omit<ReleaseProject, 'id' | 'createdAt' | 'updatedAt'>): ReleaseProject => {
    const newProject: ReleaseProject = {
      ...projectData,
      workspaceId: activeWorkspace.id,
      id: `proj-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setReleaseProjects(prev => [newProject, ...prev]);
    logActivity('Created Release Project', 'campaigns', `New campaign studio project: "${newProject.songTitle}"`);
    return newProject;
  };

  const updateReleaseProject = (id: string, updates: Partial<ReleaseProject>) => {
    setReleaseProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p));
  };

  const deleteReleaseProject = (id: string) => {
    setReleaseProjects(prev => prev.filter(p => p.id !== id));
    // Also cleanup associated designs
    setCampaignDesigns(prev => prev.filter(d => d.projectId !== id));
  };

  const addCampaignDesign = (designData: Omit<CampaignDesign, 'id' | 'createdAt' | 'updatedAt'>): CampaignDesign => {
    const newDesign: CampaignDesign = {
      ...designData,
      id: `cdes-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setCampaignDesigns(prev => [newDesign, ...prev]);
    return newDesign;
  };

  const updateCampaignDesign = (id: string, updates: Partial<CampaignDesign>) => {
    setCampaignDesigns(prev => prev.map(d => d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d));
  };

  const deleteCampaignDesign = (id: string) => {
    setCampaignDesigns(prev => prev.filter(d => d.id !== id));
  };

  const updateBloggerSettings = (updates: Partial<BloggerThemeSettings>) => {
    setBloggerSettings(prev => ({ ...prev, ...updates }));
    logActivity('Updated Blogger Theme', 'blogger', 'Adjusted XML theme layout configurations');
  };

  const updateBrandGuidelines = (updates: Partial<BrandGuidelinesData>) => {
    setBrandGuidelines(prev => ({ ...prev, ...updates }));
    logActivity('Updated Brand Guidelines', 'brand', 'Saved revisions to brand voice and usage rules');
  };

  const resetToSampleData = () => {
    setArtists(INITIAL_ARTISTS);
    setReleases(INITIAL_RELEASES);
    setCampaigns(INITIAL_CAMPAIGNS);
    setDocuments(INITIAL_DOCUMENTS);
    setBrandAssets(INITIAL_BRAND_ASSETS);
    setActivities(INITIAL_ACTIVITY);
    setPressReleases(INITIAL_PRESS_RELEASES);
    setMediaContacts(INITIAL_MEDIA_CONTACTS);
    setBloggerSettings(INITIAL_BLOGGER_SETTINGS);
    setBrandGuidelines(INITIAL_BRAND_GUIDELINES);
    setServicePackages(INITIAL_SERVICE_PACKAGES);
    logActivity('Reset Database', 'dashboard', 'Restored sample records while preserving existing tasks and production data');
  };

  const clearAllData = () => {
    setArtists([]);
    setReleases([]);
    setCampaigns([]);
    setDocuments([]);
    setBrandAssets([]);
    setActivities([]);
    setPressReleases([]);
    setMediaContacts([]);
    setServicePackages([]);
    logActivity('Cleared Database', 'dashboard', 'Cleared operational records while preserving existing tasks and production data');
  };

  const exportDatabaseJson = (): string => {
    const fullBackup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      label: 'LYRICAL ENT',
      artists,
      releases,
      campaigns,
      documents,
      brandAssets,
      tasks,
      activities,
      pressReleases,
      mediaContacts,
      bloggerSettings,
      brandGuidelines,
      servicePackages,
      motionProjects
    };
    return JSON.stringify(fullBackup, null, 2);
  };

  const importDatabaseJson = (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (Array.isArray(data.artists)) setArtists(data.artists);
      if (Array.isArray(data.releases)) setReleases(data.releases);
      if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);
      if (Array.isArray(data.documents)) setDocuments(data.documents);
      if (Array.isArray(data.brandAssets)) setBrandAssets(data.brandAssets);
      if (Array.isArray(data.tasks)) {
        setTasks(previous => {
          const existingIds = new Set(previous.map(task => task.id));
          return [...previous, ...data.tasks.filter((task: OperationTask) => !existingIds.has(task.id))];
        });
      }
      if (Array.isArray(data.activities)) setActivities(data.activities);
      if (Array.isArray(data.pressReleases)) setPressReleases(data.pressReleases);
      if (Array.isArray(data.mediaContacts)) setMediaContacts(data.mediaContacts);
      if (Array.isArray(data.servicePackages)) setServicePackages(data.servicePackages);
      if (data.bloggerSettings) setBloggerSettings(data.bloggerSettings);
      if (data.brandGuidelines) setBrandGuidelines(data.brandGuidelines);
      logActivity('Imported Database', 'export', 'Restored database snapshot from external file');
      return true;
    } catch (e) {
      console.error('Import failed:', e);
      return false;
    }
  };

  const openQuickAction = (target: 'release' | 'artist' | 'document' | 'campaign' | 'task' | 'releaseProject') => {
    setQuickActionTarget(target);
    setIsQuickActionOpen(true);
  };

  return (
    <AppContext.Provider
      value={{
        appMode,
        setAppMode: persistAppMode,
        enterWorkspace,
        exitToPublic,
        firebaseUser,
        clientProfile,
        isClientProfileLoading,
        clientProfileError,
        refreshClientProfile,
        isAuthenticated: !!firebaseUser,
        isAuthLoading,
        authError,
        clearAuthError,
        loginWithGoogle,
        registerWithEmail,
        loginWithEmail,
        loginAdminWithEmail,
        sendPasswordReset,
        logout,
        activeModule,
        setActiveModule,
        currentRole,
        setCurrentRole,
        searchQuery,
        setSearchQuery,
        artists,
        releases,
        campaigns,
        documents,
        brandAssets,
        tasks,
        activities,
        pressReleases,
        mediaContacts,
        bloggerSettings,
        brandGuidelines,
        releaseProjects,
        campaignDesigns,
        productionProjects,
        addArtist,
        updateArtist,
        deleteArtist,
        addRelease,
        updateRelease,
        deleteRelease,
        addCampaign,
        updateCampaign,
        deleteCampaign,
        addDocument,
        updateDocument,
        deleteDocument,
        addBrandAsset,
        updateBrandAsset,
        deleteBrandAsset,
        addTask,
        updateTask,
        deleteTask,
        addPressRelease,
        updatePressRelease,
        deletePressRelease,
        addMediaContact,
        updateMediaContact,
        deleteMediaContact,
        addReleaseProject,
        updateReleaseProject,
        deleteReleaseProject,
        addCampaignDesign,
        updateCampaignDesign,
        deleteCampaignDesign,
        updateBloggerSettings,
        updateBrandGuidelines,
        logActivity,
        resetToSampleData,
        clearAllData,
        exportDatabaseJson,
        importDatabaseJson,
        isQuickActionOpen,
        setIsQuickActionOpen,
        quickActionTarget,
        openQuickAction,
        currentUser,
        workspaces,
        memberships,
        activeWorkspace,
        setActiveWorkspace,
        switchWorkspace,
        createWorkspace,
        updateWorkspaceBrand,
        approveDeliverable,
        canAccessProductionCenter,
        // Phase 4: Admin / Operator Control Center
        servicePackages,
        canAccessAdminCenter,
        addServicePackage,
        updateServicePackage,
        deleteServicePackage,
        toggleServicePackageActive,
        updateWorkspaceStatus,
        updateWorkspaceDetails,
        assignServicePackageToWorkspace,
        removeServicePackageFromWorkspace,
        // Phase 5: Music Release & Motion Production
        motionProjects,
        updateReleaseDeliverables,
        updateDeliverableStage,
        publishDeliverableToClient,
        clientApproveReleaseDeliverable,
        clientRequestRevisionDeliverable
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
