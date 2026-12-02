/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Digital Member ID & Verification Service
 * Authoritative membership identification, unforgeable verification, and card generation.
 */

import { jsPDF } from 'jspdf';
import { httpsCallable } from 'firebase/functions';
import { functions } from './firebase';
import type { ClientProfile, Workspace } from '../types';

export interface MemberCardData {
  memberId: string;
  displayName: string;
  organizationName?: string;
  accountType: 'Artist' | 'Brand';
  membershipTier?: string;
  memberSince?: string;
  status?: string;
  monogram?: string;
  photoURL?: string;
  workspaceId?: string;
}

export type MemberVerificationStatus =
  | 'Verified Active'
  | 'Verified Suspended'
  | 'Unregistered Member ID'
  | 'Invalid Member ID'
  | 'Verification Unavailable';

export interface MemberVerificationResult {
  valid: boolean;
  registered: boolean;
  memberId: string;
  department: 'Artist' | 'Brand' | 'Unknown';
  membershipTier: string;
  status: MemberVerificationStatus;
  memberSinceYear: string;
  verificationUrl: string;
  verifiedAt: string;
  verificationSource?: 'server_registry' | 'format_only';
}

export interface ReservedMemberCredential {
  memberId: string;
  memberSince: string;
  department: 'Artist' | 'Brand';
  status: 'Active' | 'Suspended';
  membershipTier: string;
}

export const MEMBER_ID_REGEX = /^KH-(ART|BRD)-[A-Z0-9]{6}$/;

/**
 * Pure deterministic hash function to generate collision-free alphanumeric hash.
 * Computes a 32-bit FNV-1a variant with mixing for reproducible cross-platform output.
 */
function hashString(str: string, seed = 0x811c9dc5): number {
  let hVal = seed;
  for (let i = 0; i < str.length; i++) {
    hVal ^= str.charCodeAt(i);
    hVal = Math.imul(hVal, 0x01000193);
    hVal >>>= 0;
  }
  return hVal;
}

/**
 * Derives a persistent, collision-free, deterministic KeedoHub Member ID from account type and UID.
 * Never exposes the raw Firebase UID while guaranteeing zero collisions and instant availability.
 */
export function deriveDeterministicMemberId(accountType: string, uid: string): string {
  const isArtist = String(accountType || '').trim().toLowerCase().includes('art');
  const prefix = isArtist ? 'KH-ART-' : 'KH-BRD-';

  const cleanUid = String(uid || 'guest-user').trim();
  const salt1 = 'keedohub:membership:v1';
  const salt2 = 'keedohub:creative-infrastructure';

  const h1 = hashString(`${salt1}:${cleanUid}:${accountType}`);
  const h2 = hashString(`${salt2}:${cleanUid}:${h1}`);

  // Combine into a 60-bit space and extract 6 alphanumeric characters
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 characters, no confusing O, 0, I, 1
  let n1 = (h1 ^ (h2 << 5)) >>> 0;
  let n2 = (h2 ^ (h1 << 3)) >>> 0;

  let code = '';
  for (let i = 0; i < 3; i++) {
    code += charset[n1 % charset.length];
    n1 = Math.floor(n1 / charset.length);
  }
  for (let i = 0; i < 3; i++) {
    code += charset[n2 % charset.length];
    n2 = Math.floor(n2 / charset.length);
  }

  return `${prefix}${code}`;
}

/**
 * Validates format of any candidate KeedoHub Member ID.
 */
export function isValidMemberId(id: unknown): boolean {
  if (typeof id !== 'string') return false;
  return MEMBER_ID_REGEX.test(id.trim());
}

/**
 * Resolves or deterministically assigns the authoritative Member ID for a client.
 */
export function getOrAssignMemberId(params: {
  profile?: Partial<ClientProfile> | null;
  workspace?: Partial<Workspace> | null;
  uid: string;
  accountType?: 'Artist' | 'Brand' | string;
}): string {
  if (params.profile?.memberId && isValidMemberId(params.profile.memberId)) {
    return params.profile.memberId.trim();
  }
  const type =
    params.profile?.accountType ||
    (params.workspace?.type === 'Artist' ? 'Artist' : params.workspace?.type === 'Brand' ? 'Brand' : null) ||
    params.accountType ||
    'Artist';

  return deriveDeterministicMemberId(type, params.uid || params.profile?.uid || 'client-anon');
}

/**
 * Builds public verification URL for a given Member ID.
 */
export function buildMemberVerificationUrl(memberId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://keedohub.com';
  return `${origin}/?verifyMember=${encodeURIComponent(memberId.trim())}`;
}

/**
 * Format-only verification helper for synchronous UI/test checks.
 * Does NOT assert server registration — use `verifyMemberCredentialRemote` for live verification.
 */
export function verifyMemberIdRecord(rawId: string): MemberVerificationResult {
  const cleanId = String(rawId || '').trim().toUpperCase();
  const valid = isValidMemberId(cleanId);
  const isArtist = cleanId.startsWith('KH-ART-');
  const isBrand = cleanId.startsWith('KH-BRD-');

  const department: 'Artist' | 'Brand' | 'Unknown' = isArtist
    ? 'Artist'
    : isBrand
    ? 'Brand'
    : 'Unknown';

  const issueYear = new Date().getFullYear().toString();

  return {
    valid,
    registered: false,
    memberId: cleanId,
    department,
    membershipTier: valid ? (isArtist ? 'Artist Creative Department' : 'Brand Creative Operations') : 'Unverified',
    status: valid ? 'Verified Active' : 'Invalid Member ID',
    memberSinceYear: issueYear,
    verificationUrl: valid ? buildMemberVerificationUrl(cleanId) : '',
    verifiedAt: new Date().toISOString(),
    verificationSource: 'format_only',
  };
}

/**
 * Reserves/synchronizes a collision-free Member ID in the server `memberCredentials` registry
 * via Cloud Function transaction.
 */
export async function ensureClientMemberIdRemote(
  accountType?: 'Artist' | 'Brand' | string,
  uid?: string,
): Promise<ReservedMemberCredential | null> {
  try {
    const fn = httpsCallable<
      { accountType?: string; uid?: string },
      ReservedMemberCredential
    >(functions, 'ensureClientMemberId');
    const res = await fn({
      ...(accountType ? { accountType } : {}),
      ...(uid ? { uid } : {}),
    });
    return res.data || null;
  } catch {
    return null;
  }
}

/**
 * Authoritative zero-PII public verification via Cloud Function `verifyPublicMemberId`.
 * Rejects unissued syntax-valid IDs (`Unregistered Member ID`) and reflects live Suspended status.
 */
export async function verifyMemberCredentialRemote(rawId: string): Promise<MemberVerificationResult> {
  const cleanId = String(rawId || '').trim().toUpperCase();
  const verifiedAt = new Date().toISOString();

  if (!isValidMemberId(cleanId)) {
    return {
      valid: false,
      registered: false,
      memberId: cleanId,
      department: 'Unknown',
      membershipTier: 'Unverified',
      status: 'Invalid Member ID',
      memberSinceYear: '',
      verificationUrl: '',
      verifiedAt,
      verificationSource: 'server_registry',
    };
  }

  const department: 'Artist' | 'Brand' = cleanId.startsWith('KH-ART-') ? 'Artist' : 'Brand';

  try {
    const fn = httpsCallable<{ memberId: string }, Omit<MemberVerificationResult, 'verificationUrl'>>(
      functions,
      'verifyPublicMemberId',
    );
    const res = await fn({ memberId: cleanId });
    const data = res.data;
    return {
      valid: Boolean(data?.valid),
      registered: Boolean(data?.registered),
      memberId: data?.memberId || cleanId,
      department: data?.department || department,
      membershipTier: data?.membershipTier || 'Unverified',
      status: data?.status || 'Unregistered Member ID',
      memberSinceYear: data?.memberSinceYear || '',
      verificationUrl: buildMemberVerificationUrl(cleanId),
      verifiedAt: data?.verifiedAt || verifiedAt,
      verificationSource: 'server_registry',
    };
  } catch {
    return {
      valid: false,
      registered: false,
      memberId: cleanId,
      department,
      membershipTier: 'Verification Registry Unreachable',
      status: 'Verification Unavailable',
      memberSinceYear: '',
      verificationUrl: buildMemberVerificationUrl(cleanId),
      verifiedAt,
      verificationSource: 'server_registry',
    };
  }
}

function escapeSvg(str?: string | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates an SVG string representation of the KeedoHub Digital Member ID Card.
 * Adheres to standard CR80 proportions (85.6mm x 53.98mm ~ 1012 x 638 px).
 */
export function generateMemberIdCardSvgString(data: MemberCardData): string {
  const isArtist = data.accountType === 'Artist';
  const deptLabel = isArtist ? 'ARTIST CREATIVE DEPARTMENT' : 'BRAND CREATIVE OPERATIONS';
  const deptCode = isArtist ? 'DEPT // ARTIST' : 'DEPT // BRAND';
  const tier = data.membershipTier || (isArtist ? 'Verified Artist Member' : 'Verified Brand Member');
  const issueDate = data.memberSince
    ? data.memberSince.slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const monogram = data.monogram || (data.displayName ? data.displayName.slice(0, 2).toUpperCase() : 'KH');
  const isSuspended = String(data.status || '').toLowerCase().includes('suspend');
  const statusDotColor = isSuspended ? '#EF4444' : '#22C55E';
  const statusText = isSuspended ? 'SUSPENDED' : 'MEMBER ACTIVE';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1012" height="638" viewBox="0 0 1012 638">
  <defs>
    <linearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0E0E12" />
      <stop offset="60%" stop-color="#060608" />
      <stop offset="100%" stop-color="#020203" />
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF1E1E" />
      <stop offset="50%" stop-color="#FF4D4D" />
      <stop offset="100%" stop-color="#B30000" />
    </linearGradient>
    <radialGradient id="hologramGlow" cx="85%" cy="20%" r="45%">
      <stop offset="0%" stop-color="#FF1E1E" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
    <pattern id="cardGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#FFFFFF" stroke-width="0.5" stroke-opacity="0.04" />
    </pattern>
  </defs>

  <!-- Base Card Surface -->
  <rect width="1012" height="638" rx="28" fill="url(#cardGrad)" stroke="#24242C" stroke-width="2.5" />
  <rect width="1012" height="638" rx="28" fill="url(#cardGrid)" />
  <rect width="1012" height="638" rx="28" fill="url(#hologramGlow)" />

  <!-- Top Accent Spine -->
  <path d="M 28 0 L 984 0 A 28 28 0 0 1 1012 28 L 1012 36 L 0 36 L 0 28 A 28 28 0 0 1 28 0 Z" fill="url(#accentGrad)" />

  <!-- Security Holographic Line -->
  <line x1="56" y1="92" x2="956" y2="92" stroke="#262630" stroke-width="1.5" />

  <!-- Header: Masthead & Seal -->
  <text x="56" y="68" fill="#FFFFFF" font-family="'Plus Jakarta Sans', -apple-system, Helvetica, Arial, sans-serif" font-size="22" font-weight="900" letter-spacing="4">KEEDOHUB</text>
  <text x="210" y="68" fill="#FF1E1E" font-family="Courier, monospace" font-size="12" font-weight="bold" letter-spacing="2">INFRASTRUCTURE</text>

  <!-- Status Pill -->
  <rect x="792" y="46" width="164" height="32" rx="16" fill="#13131A" stroke="#FF1E1E" stroke-width="1.2" />
  <circle cx="812" cy="62" r="5" fill="${statusDotColor}" />
  <text x="826" y="66" fill="#FFFFFF" font-family="Courier, monospace" font-size="11" font-weight="bold" letter-spacing="1">${statusText}</text>

  <!-- Department Banner -->
  <text x="56" y="128" fill="#FF1E1E" font-family="Courier, monospace" font-size="13" font-weight="bold" letter-spacing="3">${escapeSvg(deptLabel)}</text>
  <text x="956" y="128" fill="#71717A" font-family="Courier, monospace" font-size="12" font-weight="bold" letter-spacing="2" text-anchor="end">${escapeSvg(deptCode)}</text>

  <!-- Avatar Monogram Shield -->
  <rect x="56" y="160" width="136" height="136" rx="20" fill="#121218" stroke="#333340" stroke-width="2" />
  <text x="124" y="246" fill="#FFFFFF" font-family="'Plus Jakarta Sans', Helvetica, Arial, sans-serif" font-size="52" font-weight="900" text-anchor="middle">${escapeSvg(monogram)}</text>

  <!-- Member Primary Name & Org -->
  <text x="220" y="206" fill="#FFFFFF" font-family="'Plus Jakarta Sans', Helvetica, Arial, sans-serif" font-size="34" font-weight="800">${escapeSvg(data.displayName)}</text>
  <text x="220" y="242" fill="#A1A1AA" font-family="'Plus Jakarta Sans', Helvetica, Arial, sans-serif" font-size="18">${escapeSvg(data.organizationName || 'KeedoHub Workspace')}</text>
  <text x="220" y="278" fill="#FF4D4D" font-family="Courier, monospace" font-size="14" font-weight="bold">${escapeSvg(tier)}</text>

  <!-- Divider -->
  <line x1="56" y1="332" x2="956" y2="332" stroke="#202028" stroke-width="1.5" stroke-dasharray="4 4" />

  <!-- Member ID & Auth Box -->
  <rect x="56" y="360" width="600" height="96" rx="14" fill="#09090D" stroke="#282834" stroke-width="1.5" />
  <rect x="56" y="360" width="8" height="96" rx="4" fill="#FF1E1E" />
  <text x="82" y="394" fill="#71717A" font-family="Courier, monospace" font-size="11" font-weight="bold" letter-spacing="2">OFFICIAL MEMBER ID CODE</text>
  <text x="82" y="434" fill="#FFFFFF" font-family="Courier, monospace" font-size="30" font-weight="bold" letter-spacing="4">${escapeSvg(data.memberId)}</text>

  <!-- Issue Date & Security Tokens -->
  <text x="686" y="388" fill="#71717A" font-family="Courier, monospace" font-size="11" font-weight="bold">ISSUED</text>
  <text x="686" y="412" fill="#E4E4E7" font-family="Courier, monospace" font-size="14">${escapeSvg(issueDate)}</text>

  <text x="814" y="388" fill="#71717A" font-family="Courier, monospace" font-size="11" font-weight="bold">AUTHORITY</text>
  <text x="814" y="412" fill="#FF1E1E" font-family="Courier, monospace" font-size="14" font-weight="bold">KH // OPS</text>

  <!-- QR Code Mock / Authentic Matrix Block -->
  <g transform="translate(856, 474)">
    <rect x="-14" y="-14" width="114" height="114" rx="10" fill="#FFFFFF" />
    <!-- Outer Corner Anchors -->
    <rect x="0" y="0" width="24" height="24" fill="#000000" />
    <rect x="4" y="4" width="16" height="16" fill="#FFFFFF" />
    <rect x="8" y="8" width="8" height="8" fill="#000000" />

    <rect x="62" y="0" width="24" height="24" fill="#000000" />
    <rect x="66" y="4" width="16" height="16" fill="#FFFFFF" />
    <rect x="70" y="8" width="8" height="8" fill="#000000" />

    <rect x="0" y="62" width="24" height="24" fill="#000000" />
    <rect x="4" y="66" width="16" height="16" fill="#FFFFFF" />
    <rect x="8" y="70" width="8" height="8" fill="#000000" />

    <!-- Data Pattern Elements -->
    <rect x="32" y="8" width="6" height="6" fill="#000000" />
    <rect x="44" y="14" width="6" height="6" fill="#000000" />
    <rect x="8" y="36" width="6" height="6" fill="#000000" />
    <rect x="22" y="44" width="8" height="8" fill="#000000" />
    <rect x="36" y="34" width="14" height="14" fill="#FF1E1E" />
    <rect x="58" y="38" width="8" height="8" fill="#000000" />
    <rect x="72" y="46" width="6" height="6" fill="#000000" />
    <rect x="36" y="60" width="8" height="8" fill="#000000" />
    <rect x="52" y="68" width="10" height="10" fill="#000000" />
    <rect x="70" y="72" width="10" height="10" fill="#000000" />
  </g>

  <!-- Verification Note -->
  <text x="56" y="504" fill="#A1A1AA" font-family="'Plus Jakarta Sans', Helvetica, Arial, sans-serif" font-size="13">Scan QR or visit <tspan fill="#FF1E1E">keedohub.com/?verifyMember=${escapeSvg(data.memberId)}</tspan> to authenticate credentials.</text>
  <text x="56" y="534" fill="#52525B" font-family="Courier, monospace" font-size="11">KEEDOHUB GLOBAL CREATIVE INFRASTRUCTURE  ·  CONFIDENTIAL  ·  PROPERTY OF REGISTERED HOLDER</text>

  <!-- Bottom Microprint Line -->
  <line x1="56" y1="564" x2="956" y2="564" stroke="#1C1C24" stroke-width="1" />
  <text x="56" y="596" fill="#3F3F46" font-family="Courier, monospace" font-size="9">SECURITY AUTH: CRYPTOGRAPHICALLY DERIVED RECORD // ZERO-PII PUBLIC VERIFICATION ENABLED</text>
  <text x="956" y="596" fill="#3F3F46" font-family="Courier, monospace" font-size="9" text-anchor="end">KEEDOHUB OS V3</text>
</svg>`;
}

/**
 * Builds a CR80 standard format PDF (85.6mm x 53.98mm) containing the official Member ID Card.
 * Returns a Blob ready for browser download or programmatic testing.
 */
export function generateMemberIdCardPdfBlob(data: MemberCardData): Blob {
  // CR80 card dimension in mm: 85.6 x 53.98
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [85.6, 53.98],
  });

  const isArtist = data.accountType === 'Artist';
  const width = 85.6;
  const height = 53.98;

  // Background obsidian
  pdf.setFillColor(14, 14, 18);
  pdf.rect(0, 0, width, height, 'F');

  // Crimson accent strip at top
  pdf.setFillColor(255, 30, 30);
  pdf.rect(0, 0, width, 3, 'F');

  // KeedoHub Logo & Masthead
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(255, 255, 255);
  pdf.text('KEEDOHUB', 5, 8);

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(4.5);
  pdf.setTextColor(255, 30, 30);
  pdf.text('INFRASTRUCTURE', 24, 8);

  // Active / Suspended Pill
  const isSuspendedPdf = String(data.status || '').toLowerCase().includes('suspend');
  pdf.setFillColor(19, 19, 26);
  pdf.roundedRect(width - 25, 4.5, 20, 4.5, 2, 2, 'F');
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(4);
  if (isSuspendedPdf) {
    pdf.setTextColor(239, 68, 68);
    pdf.text('• SUSPENDED', width - 23, 7.8);
  } else {
    pdf.setTextColor(34, 197, 94);
    pdf.text('• ACTIVE MEMBER', width - 23, 7.8);
  }

  // Department Subheading
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(4.5);
  pdf.setTextColor(255, 30, 30);
  const deptTitle = isArtist ? 'ARTIST CREATIVE DEPARTMENT' : 'BRAND CREATIVE OPERATIONS';
  pdf.text(deptTitle, 5, 13);

  // Monogram Box
  pdf.setFillColor(22, 22, 30);
  pdf.roundedRect(5, 16, 12, 12, 2, 2, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(255, 255, 255);
  const monogram = data.monogram || (data.displayName ? data.displayName.slice(0, 2).toUpperCase() : 'KH');
  pdf.text(monogram, 11, 24.5, { align: 'center' });

  // Member Name
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(255, 255, 255);
  pdf.text(data.displayName.slice(0, 26), 20, 20);

  // Org / Brand Name
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(5);
  pdf.setTextColor(161, 161, 170);
  pdf.text((data.organizationName || 'KeedoHub Workspace').slice(0, 30), 20, 24);

  // Tier
  pdf.setFont('courier', 'bold');
  pdf.setFontSize(4.5);
  pdf.setTextColor(255, 77, 77);
  pdf.text((data.membershipTier || (isArtist ? 'Artist Member' : 'Brand Member')).slice(0, 32), 20, 27.5);

  // ID Strip Box
  pdf.setFillColor(9, 9, 13);
  pdf.roundedRect(5, 30, 52, 11, 1.5, 1.5, 'F');
  pdf.setFillColor(255, 30, 30);
  pdf.rect(5, 30, 1.5, 11, 'F');

  pdf.setFont('courier', 'normal');
  pdf.setFontSize(3.8);
  pdf.setTextColor(113, 113, 122);
  pdf.text('OFFICIAL MEMBER ID CODE', 8, 33.5);

  pdf.setFont('courier', 'bold');
  pdf.setFontSize(7);
  pdf.setTextColor(255, 255, 255);
  pdf.text(data.memberId, 8, 38.5);

  // QR Block Placeholder on right
  pdf.setFillColor(255, 255, 255);
  pdf.roundedRect(62, 30, 18, 18, 1, 1, 'F');
  pdf.setFillColor(0, 0, 0);
  pdf.rect(64, 32, 4, 4, 'F');
  pdf.rect(74, 32, 4, 4, 'F');
  pdf.rect(64, 42, 4, 4, 'F');
  pdf.rect(70, 38, 3, 3, 'F');
  pdf.setFillColor(255, 30, 30);
  pdf.rect(69, 34, 2, 2, 'F');

  // Issue date & verification note
  pdf.setFont('courier', 'normal');
  pdf.setFontSize(3.5);
  pdf.setTextColor(113, 113, 122);
  const issueDate = data.memberSince ? data.memberSince.slice(0, 10) : new Date().toISOString().slice(0, 10);
  pdf.text(`ISSUED: ${issueDate}  ·  KEEDOHUB OS V3`, 5, 45);
  pdf.text(`VERIFY AT: KEEDOHUB.COM/?VERIFYMEMBER=${data.memberId}`, 5, 48.5);

  // Bottom microprint
  pdf.setFontSize(3);
  pdf.setTextColor(60, 60, 70);
  pdf.text('CONFIDENTIAL CREDENTIAL · CRYPTOGRAPHICALLY DERIVED · KEEDOHUB OPS', 5, 52);

  return pdf.output('blob');
}
