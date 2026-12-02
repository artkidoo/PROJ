import crypto from 'node:crypto';

export const MEMBER_ID_REGEX = /^KH-(ART|BRD)-[A-Z0-9]{6}$/;

export type MemberVerificationStatus =
  | 'Verified Active'
  | 'Verified Suspended'
  | 'Unregistered Member ID'
  | 'Invalid Member ID';

export interface MemberCredentialRecord {
  memberId: string;
  uid: string;
  department: 'Artist' | 'Brand';
  status: 'Active' | 'Suspended';
  membershipTier: string;
  memberSince: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicMemberVerificationResponse {
  valid: boolean;
  registered: boolean;
  memberId: string;
  department: 'Artist' | 'Brand' | 'Unknown';
  membershipTier: string;
  status: MemberVerificationStatus;
  memberSinceYear: string;
  verifiedAt: string;
}

function hashString(str: string, seed = 0x811c9dc5): number {
  let hVal = seed;
  for (let i = 0; i < str.length; i += 1) {
    hVal ^= str.charCodeAt(i);
    hVal = Math.imul(hVal, 0x01000193);
    hVal >>>= 0;
  }
  return hVal;
}

const MEMBER_ID_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a deterministic Member ID candidate for attempt === 0, and collision-retry
 * candidates for attempt > 0 (or CSPRNG salt after repeated collisions).
 */
export function deriveCandidateMemberId(
  accountType: string,
  uid: string,
  attempt: number = 0,
  extraEntropy?: string,
): string {
  const isArtist = String(accountType || '').trim().toLowerCase().includes('art');
  const prefix = isArtist ? 'KH-ART-' : 'KH-BRD-';
  const cleanUid = String(uid || 'guest-user').trim();

  const attemptSuffix =
    attempt > 0
      ? `:retry:${attempt}${extraEntropy ? `:${extraEntropy}` : ''}`
      : '';

  const salt1 = 'keedohub:membership:v1';
  const salt2 = 'keedohub:creative-infrastructure';

  const h1 = hashString(`${salt1}:${cleanUid}:${accountType}${attemptSuffix}`);
  const h2 = hashString(`${salt2}:${cleanUid}:${h1}${attemptSuffix}`);

  let n1 = (h1 ^ (h2 << 5)) >>> 0;
  let n2 = (h2 ^ (h1 << 3)) >>> 0;

  let code = '';
  for (let i = 0; i < 3; i += 1) {
    code += MEMBER_ID_CHARSET[n1 % MEMBER_ID_CHARSET.length];
    n1 = Math.floor(n1 / MEMBER_ID_CHARSET.length);
  }
  for (let i = 0; i < 3; i += 1) {
    code += MEMBER_ID_CHARSET[n2 % MEMBER_ID_CHARSET.length];
    n2 = Math.floor(n2 / MEMBER_ID_CHARSET.length);
  }

  return `${prefix}${code}`;
}

export function normalizeDepartmentFromAccountType(accountType: unknown): 'Artist' | 'Brand' {
  return String(accountType || '').trim().toLowerCase().includes('art') ? 'Artist' : 'Brand';
}

export function isValidMemberIdFormat(rawId: unknown): boolean {
  if (typeof rawId !== 'string') return false;
  return MEMBER_ID_REGEX.test(rawId.trim().toUpperCase());
}

/**
 * Allocates a guaranteed unused Member ID against a lookup predicate (e.g., inside a
 * Firestore transaction inspecting `memberCredentials/{candidate}`).
 */
export async function allocateUniqueMemberId(params: {
  uid: string;
  accountType: string;
  preferredExistingId?: string | null;
  checkCandidateOwner: (candidateId: string) => Promise<{ exists: boolean; ownerUid?: string }>;
  maxAttempts?: number;
}): Promise<string> {
  const {
    uid,
    accountType,
    preferredExistingId,
    checkCandidateOwner,
    maxAttempts = 32,
  } = params;

  const cleanPreferred = typeof preferredExistingId === 'string' ? preferredExistingId.trim().toUpperCase() : '';
  if (cleanPreferred && isValidMemberIdFormat(cleanPreferred)) {
    const existing = await checkCandidateOwner(cleanPreferred);
    if (!existing.exists || existing.ownerUid === uid) {
      return cleanPreferred;
    }
  }

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const entropy = attempt >= 8 ? crypto.randomBytes(6).toString('hex') : undefined;
    const candidate = deriveCandidateMemberId(accountType, uid, attempt, entropy);
    const existing = await checkCandidateOwner(candidate);
    if (!existing.exists || existing.ownerUid === uid) {
      return candidate;
    }
  }

  throw new Error('Unable to reserve a unique Member ID after maximum collision-resolution attempts.');
}

/**
 * Produces strictly zero-PII public verification payload from the server credential registry.
 */
export function buildSanitizedPublicVerificationResponse(params: {
  rawMemberId: unknown;
  credential?: Partial<MemberCredentialRecord> | null;
  liveStatus?: unknown;
  liveDepartment?: unknown;
  liveMembershipTier?: unknown;
}): PublicMemberVerificationResponse {
  const cleanId = String(params.rawMemberId || '').trim().toUpperCase();
  const verifiedAt = new Date().toISOString();

  if (!isValidMemberIdFormat(cleanId)) {
    return {
      valid: false,
      registered: false,
      memberId: cleanId,
      department: 'Unknown',
      membershipTier: 'Unverified',
      status: 'Invalid Member ID',
      memberSinceYear: '',
      verifiedAt,
    };
  }

  const inferredDept: 'Artist' | 'Brand' = cleanId.startsWith('KH-ART-') ? 'Artist' : 'Brand';
  const cred = params.credential;

  if (!cred) {
    return {
      valid: false,
      registered: false,
      memberId: cleanId,
      department: inferredDept,
      membershipTier: 'Unregistered',
      status: 'Unregistered Member ID',
      memberSinceYear: '',
      verifiedAt,
    };
  }

  const deptSource = params.liveDepartment || cred.department || inferredDept;
  const department = normalizeDepartmentFromAccountType(deptSource);

  const rawStatus = String(params.liveStatus || cred.status || 'Active').trim().toLowerCase();
  const isSuspended = ['suspended', 'revoked', 'disabled'].includes(rawStatus);

  const tierText =
    typeof params.liveMembershipTier === 'string' && params.liveMembershipTier.trim()
      ? params.liveMembershipTier.trim()
      : typeof cred.membershipTier === 'string' && cred.membershipTier.trim()
        ? cred.membershipTier.trim()
        : department === 'Artist'
          ? 'Artist Creative Department'
          : 'Brand Creative Operations';

  const rawSince = String(cred.memberSince || cred.createdAt || '').trim();
  const yearMatch = rawSince.match(/^(\d{4})/);
  const memberSinceYear = yearMatch ? yearMatch[1] : new Date().getFullYear().toString();

  return {
    valid: !isSuspended,
    registered: true,
    memberId: cleanId,
    department,
    membershipTier: tierText,
    status: isSuspended ? 'Verified Suspended' : 'Verified Active',
    memberSinceYear,
    verifiedAt,
  };
}
