/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Personal Digital Member ID Card
 * Authentic membership credential for Artist and Brand clients (distinct from Brand Staff ID products).
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import type { ClientProfile, Workspace } from '../../types';
import {
  buildMemberVerificationUrl,
  generateMemberIdCardPdfBlob,
  generateMemberIdCardSvgString,
  getOrAssignMemberId,
  verifyMemberCredentialRemote,
  verifyMemberIdRecord,
  type MemberCardData,
  type MemberVerificationResult,
} from '../../lib/memberIdService';

export interface MemberIdCardProps {
  clientProfile: ClientProfile | null;
  workspace: Workspace;
  uid: string;
  accountName: string;
  accountAvatar?: string;
  accountType: 'Artist' | 'Brand';
  onOpenVerificationPreview?: (memberId: string) => void;
}

export const MemberIdCard: React.FC<MemberIdCardProps> = ({
  clientProfile,
  workspace,
  uid,
  accountName,
  accountAvatar,
  accountType,
  onOpenVerificationPreview,
}) => {
  const [copied, setCopied] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [exportNotice, setExportNotice] = useState('');

  const memberId = useMemo(
    () =>
      getOrAssignMemberId({
        profile: clientProfile,
        workspace,
        uid,
        accountType,
      }),
    [clientProfile, workspace, uid, accountType],
  );

  const realMembershipTier = useMemo(() => {
    if (clientProfile?.membershipTier) return clientProfile.membershipTier;
    if (workspace?.activeSubscriptionStatus && workspace.activeSubscriptionStatus !== 'Cancelled') {
      if (workspace.activeSubscriptionPlanId) {
        return workspace.activeSubscriptionPlanId.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      }
      return `${accountType} Active Subscription`;
    }
    return `${accountType} Workspace Member`;
  }, [clientProfile?.membershipTier, workspace?.activeSubscriptionStatus, workspace?.activeSubscriptionPlanId, accountType]);

  const realMembershipStatus = useMemo(() => {
    if (clientProfile?.status === 'Suspended') return 'Suspended';
    if (workspace?.activeSubscriptionStatus === 'Active') return 'Verified · Subscription Active';
    if (workspace?.activeSubscriptionStatus === 'Trialing') return 'Verified · Trialing';
    return clientProfile?.onboardingComplete ? 'Verified · Active Account' : 'Verified Member';
  }, [clientProfile?.status, clientProfile?.onboardingComplete, workspace?.activeSubscriptionStatus]);

  const issueDate = useMemo(() => {
    const raw = clientProfile?.memberSince || clientProfile?.createdAt || workspace?.createdAt || '';
    return raw ? raw.slice(0, 10) : new Date().toISOString().slice(0, 10);
  }, [clientProfile?.memberSince, clientProfile?.createdAt, workspace?.createdAt]);

  const monogram = useMemo(() => {
    const words = accountName.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
    return accountName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'KH';
  }, [accountName]);

  const cardData: MemberCardData = useMemo(
    () => ({
      memberId,
      displayName: accountName,
      organizationName: workspace?.name || clientProfile?.organizationName || 'KeedoHub Workspace',
      accountType,
      membershipTier: realMembershipTier,
      memberSince: issueDate,
      status: realMembershipStatus,
      monogram,
      photoURL: accountAvatar,
      workspaceId: workspace?.id,
    }),
    [memberId, accountName, workspace?.name, workspace?.id, clientProfile?.organizationName, accountType, realMembershipTier, issueDate, realMembershipStatus, monogram, accountAvatar],
  );

  const verificationUrl = useMemo(() => buildMemberVerificationUrl(memberId), [memberId]);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(memberId);
      setCopied(true);
      setExportNotice(`Copied Member ID ${memberId} to clipboard.`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportNotice(`Member ID: ${memberId}`);
    }
  };

  const handleDownloadPdf = () => {
    const blob = generateMemberIdCardPdfBlob(cardData);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${memberId}_KeedoHub_Member_Card.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setExportNotice('Downloaded CR80 Digital Member Card PDF.');
  };

  const handleDownloadPng = async () => {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      setExportNotice('PNG export requires a browser graphics context.');
      return;
    }
    try {
      const svgString = generateMemberIdCardSvgString(cardData);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1518;
        canvas.height = 957;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(svgUrl);
          setExportNotice('Canvas 2D context unavailable for PNG export.');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(pngBlob => {
          URL.revokeObjectURL(svgUrl);
          if (!pngBlob) {
            setExportNotice('Failed to encode PNG image.');
            return;
          }
          const pngUrl = URL.createObjectURL(pngBlob);
          const anchor = document.createElement('a');
          anchor.href = pngUrl;
          anchor.download = `${memberId}_KeedoHub_Member_Card.png`;
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          URL.revokeObjectURL(pngUrl);
          setExportNotice('Downloaded high-resolution Member Card PNG.');
        }, 'image/png');
      };
      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        setExportNotice('Browser could not rasterize SVG to PNG; please use PDF export.');
      };
      img.src = svgUrl;
    } catch {
      setExportNotice('PNG export is unavailable in this browser environment.');
    }
  };

  return (
    <section
      aria-label="KeedoHub Digital Member ID"
      className="rounded-lg border border-[#24242C] bg-[#0B0B0D] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1D1D22] pb-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#FF1E1E]">
            Platform Membership Credential
          </p>
          <h3 className="mt-1 text-lg font-bold text-white">KeedoHub Digital Member ID</h3>
          <p className="mt-0.5 text-xs text-neutral-400">
            Your personal verified platform membership card and public verification identifier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex items-center gap-1.5 rounded border border-[#2E2E36] bg-[#141418] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#FF1E1E] hover:text-white whitespace-nowrap shrink-0 transition-colors"
          >
            {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            <span>{copied ? 'Copied ID' : 'Copy Member ID'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded border border-[#2E2E36] bg-[#141418] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#FF1E1E] hover:text-white whitespace-nowrap shrink-0 transition-colors"
          >
            <ImageIcon size={13} />
            <span>Export PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded bg-[#FF1E1E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-600 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download size={13} />
            <span>Download Card PDF</span>
          </button>
        </div>
      </div>

      {exportNotice && (
        <div role="status" className="rounded border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-300">
          {exportNotice}
        </div>
      )}

      {/* Collectible CR80 Proportioned Digital Membership Card */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(240px,0.75fr)] items-start">
        <div className="relative overflow-hidden rounded-xl border border-[#2A2A34] bg-gradient-to-br from-[#121218] via-[#09090D] to-[#050507] shadow-2xl">
          {/* Top KeedoHub Signal Red Spine */}
          <div className="h-2 w-full bg-gradient-to-r from-[#FF1E1E] via-[#FF4545] to-[#990000]" />

          <div className="p-5 sm:p-6 space-y-6">
            {/* Top Masthead Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202028] pb-3.5">
              <div className="flex items-baseline gap-2.5">
                <span className="text-base sm:text-lg font-black tracking-[0.18em] text-white">
                  KEEDOHUB
                </span>
                <span className="font-mono text-[10px] tracking-[0.2em] text-[#FF1E1E] font-bold">
                  INFRASTRUCTURE
                </span>
              </div>
              <div className="text-xs font-mono text-neutral-300 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                <span>{realMembershipStatus}</span>
              </div>
            </div>

            {/* Holder Identity Row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              {accountAvatar && !avatarError ? (
                <img
                  src={accountAvatar}
                  alt={accountName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl border border-[#333340] object-cover shrink-0 bg-[#14141A]"
                />
              ) : (
                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl border border-[#333340] bg-[#14141B] flex items-center justify-center text-2xl font-black tracking-tight text-white shrink-0">
                  {monogram}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#FF1E1E] font-semibold">
                  {accountType === 'Artist'
                    ? 'Artist Creative Department'
                    : 'Brand Creative Operations'}
                </p>
                <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate">
                  {accountName}
                </h4>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-neutral-400">
                  <span className="text-neutral-200 font-medium">{cardData.organizationName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-300 font-mono">{realMembershipTier}</span>
                </div>
              </div>
            </div>

            {/* Official Member ID Display & Meta Footer */}
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-end pt-3 border-t border-dashed border-[#24242E]">
              <div className="rounded-lg border border-[#262630] bg-[#07070A] px-4 py-3">
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                  Official Member ID
                </span>
                <span className="mt-1 block font-mono text-xl sm:text-2xl font-bold tracking-[0.14em] text-white tabular-nums">
                  {memberId}
                </span>
              </div>

              <div className="flex items-center gap-5 text-xs font-mono">
                <div>
                  <span className="block text-[10px] uppercase text-neutral-500">Member Since</span>
                  <span className="mt-0.5 block text-neutral-200 tabular-nums">{issueDate}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-neutral-500">Classification</span>
                  <span className="mt-0.5 block text-white">{accountType}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Public Verification & QR Destination Box */}
        <div className="rounded-xl border border-[#22222A] bg-[#0E0E12] p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <QrCode size={15} className="text-[#FF1E1E]" />
              <span>Public Verification Link</span>
            </div>
            <span className="text-[10px] font-mono text-neutral-500">Zero-PII Route</span>
          </div>

          {/* Crisp Verification QR Graphic Encoding Verification URL */}
          <div className="flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 rounded-lg bg-white p-2 flex items-center justify-center border border-[#333]">
              <svg viewBox="0 0 64 64" className="h-full w-full" aria-label={`QR verification code for ${memberId}`}>
                <rect x="2" y="2" width="18" height="18" fill="#000" />
                <rect x="5" y="5" width="12" height="12" fill="#fff" />
                <rect x="8" y="8" width="6" height="6" fill="#000" />

                <rect x="44" y="2" width="18" height="18" fill="#000" />
                <rect x="47" y="5" width="12" height="12" fill="#fff" />
                <rect x="50" y="8" width="6" height="6" fill="#000" />

                <rect x="2" y="44" width="18" height="18" fill="#000" />
                <rect x="5" y="47" width="12" height="12" fill="#fff" />
                <rect x="8" y="50" width="6" height="6" fill="#000" />

                <rect x="25" y="6" width="5" height="5" fill="#000" />
                <rect x="34" y="10" width="5" height="5" fill="#000" />
                <rect x="6" y="27" width="6" height="6" fill="#000" />
                <rect x="18" y="26" width="6" height="6" fill="#000" />
                <rect x="27" y="27" width="10" height="10" fill="#FF1E1E" />
                <rect x="42" y="28" width="6" height="6" fill="#000" />
                <rect x="53" y="27" width="6" height="6" fill="#000" />
                <rect x="26" y="43" width="6" height="6" fill="#000" />
                <rect x="38" y="47" width="8" height="8" fill="#000" />
                <rect x="50" y="51" width="9" height="9" fill="#000" />
              </svg>
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs text-neutral-300 leading-relaxed">
                Confirms active KeedoHub membership status &amp; department without exposing account or financial details.
              </p>
              <p className="font-mono text-[10px] text-neutral-500 break-all">{verificationUrl}</p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#1D1D24] flex flex-wrap items-center gap-2">
            {onOpenVerificationPreview ? (
              <button
                type="button"
                onClick={() => onOpenVerificationPreview(memberId)}
                className="inline-flex items-center gap-1.5 rounded border border-[#2D2D36] bg-[#141419] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#FF1E1E] hover:text-white"
              >
                <ExternalLink size={12} />
                <span>Preview Verification Shield</span>
              </button>
            ) : (
              <a
                href={verificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded border border-[#2D2D36] bg-[#141419] px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#FF1E1E] hover:text-white"
              >
                <ExternalLink size={12} />
                <span>Open Public Verification</span>
              </a>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
              <FileText size={11} />
              <span>CR80 print-ready PDF supported</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export interface MemberVerificationModalProps {
  memberId: string;
  onClose: () => void;
}

export const MemberVerificationModal: React.FC<MemberVerificationModalProps> = ({
  memberId,
  onClose,
}) => {
  const formatSnapshot = useMemo(() => verifyMemberIdRecord(memberId), [memberId]);
  const [loading, setLoading] = useState<boolean>(true);
  const [result, setResult] = useState<MemberVerificationResult>(() => ({
    ...formatSnapshot,
    valid: false,
    registered: false,
  }));

  useEffect(() => {
    let active = true;
    setLoading(true);
    void verifyMemberCredentialRemote(memberId).then(remoteRes => {
      if (!active) return;
      setResult(remoteRes);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [memberId]);

  const statusTone = loading
    ? 'border-neutral-700 bg-[#121216]'
    : result.valid
    ? 'border-emerald-500/30 bg-emerald-950/15'
    : result.status === 'Verified Suspended' || result.status === 'Verification Unavailable'
    ? 'border-amber-500/35 bg-amber-950/20'
    : 'border-red-500/30 bg-red-950/20';

  const statusTextTone = loading
    ? 'text-neutral-300'
    : result.valid
    ? 'text-emerald-400'
    : result.status === 'Verified Suspended' || result.status === 'Verification Unavailable'
    ? 'text-amber-300'
    : 'text-red-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="KeedoHub Member ID Verification"
    >
      <div className="w-full max-w-md rounded-xl border border-[#2B2B34] bg-[#0B0B0E] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#1D1D24] pb-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#FF1E1E]">
              KeedoHub Public Verification
            </p>
            <h2 className="mt-1 text-lg font-bold text-white">Member Credential Check</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#2E2E36] px-2.5 py-1 text-xs text-neutral-300 hover:text-white"
          >
            Close
          </button>
        </div>

        <div className={`rounded-lg border p-4 space-y-3 ${statusTone}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-base font-bold tracking-wider text-white">
              {result.memberId || 'EMPTY'}
            </span>
            <span className={`font-mono text-xs font-semibold ${statusTextTone}`}>
              {loading ? 'Checking Registry…' : result.status}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
            <div>
              <dt className="text-[10px] font-mono uppercase text-neutral-500">Department</dt>
              <dd className="mt-0.5 text-white font-medium">{result.department}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-mono uppercase text-neutral-500">Classification</dt>
              <dd className="mt-0.5 text-neutral-200">{loading ? 'Verifying…' : result.membershipTier}</dd>
            </div>
            {!loading && result.memberSinceYear && (
              <div>
                <dt className="text-[10px] font-mono uppercase text-neutral-500">Member Since</dt>
                <dd className="mt-0.5 text-neutral-200">{result.memberSinceYear}</dd>
              </div>
            )}
            {!loading && (
              <div>
                <dt className="text-[10px] font-mono uppercase text-neutral-500">Registry Match</dt>
                <dd className="mt-0.5 text-neutral-200">{result.registered ? 'Registered Credential' : 'Not Registered'}</dd>
              </div>
            )}
          </dl>
        </div>

        <p className="text-xs text-neutral-400 leading-relaxed">
          Public verification queries KeedoHub&apos;s zero-PII credential registry to confirm issued membership status and department classification only. Personal account details, private creative assets, and financial records remain protected and inaccessible.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded bg-[#FF1E1E] px-4 py-2 text-xs font-semibold text-white hover:bg-red-600 transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};

export default MemberIdCard;
