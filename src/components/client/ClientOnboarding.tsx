import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { ensureClientWorkspace } from '../../lib/clientWorkspace';
import {
  deriveDeterministicMemberId,
  ensureClientMemberIdRemote,
  isValidMemberId,
} from '../../lib/memberIdService';
import {
  ARTIST_CREATIVE_ROLES,
  ARTIST_GENRES,
  BRAND_BUSINESS_TYPES,
  BRAND_INDUSTRY_VERTICALS,
} from '../../lib/industryTaxonomy';

export interface ClientProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  accountType: 'Artist' | 'Brand';
  organizationName: string;
  onboardingComplete: boolean;
  memberId?: string;
  memberSince?: string;
  status?: 'Active' | 'Suspended';
  createdAt: string;
  updatedAt: string;
}

interface ClientOnboardingProps {
  onComplete: () => void;
}

export const ClientOnboarding: React.FC<ClientOnboardingProps> = ({ onComplete }) => {
  const { firebaseUser } = useApp();
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName || '');
  const [accountType, setAccountType] = useState<'Artist' | 'Brand'>('Artist');
  const [organizationName, setOrganizationName] = useState('');
  const [primaryGenre, setPrimaryGenre] = useState<string>('Afrobeats');
  const [primaryRole, setPrimaryRole] = useState<string>('Recording Artist');
  const [industryVertical, setIndustryVertical] = useState<string>('Corporate & Professional Services');
  const [businessType, setBusinessType] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!displayName.trim() || !organizationName.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const now = new Date().toISOString();
      const profileRef = doc(db, 'clientProfiles', firebaseUser.uid);
      const existingProfile = await getDoc(profileRef);
      const profile = {
        displayName: displayName.trim(),
        photoURL: firebaseUser.photoURL || '',
        accountType,
        organizationName: organizationName.trim(),
        onboardingComplete: true,
        updatedAt: now,
      };
      if (existingProfile.exists()) {
        const existingData = existingProfile.data() || {};
        const needsMemberId = !isValidMemberId(existingData.memberId);
        await setDoc(
          profileRef,
          {
            ...profile,
            ...(needsMemberId ? { memberId: deriveDeterministicMemberId(accountType, firebaseUser.uid) } : {}),
            ...(!existingData.memberSince ? { memberSince: existingData.createdAt || now } : {}),
          },
          { merge: true },
        );
      } else {
        await setDoc(profileRef, {
          ...profile,
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          memberId: deriveDeterministicMemberId(accountType, firebaseUser.uid),
          memberSince: now,
          createdAt: now,
        });
      }
      await ensureClientWorkspace(firebaseUser.uid, {
        ...(accountType === 'Artist'
          ? { primaryGenre, primaryRole }
          : { industryVertical, businessType: businessType || undefined }),
      });
      void ensureClientMemberIdRemote(accountType, firebaseUser.uid).catch(() => null);

      const userRef = doc(db, 'users', firebaseUser.uid);
      const existingUser = await getDoc(userRef);
      if (existingUser.exists()) {
        await setDoc(userRef, {
          ...profile,
          updatedAt: now,
        }, { merge: true });
      } else {
        await setDoc(userRef, {
          ...profile,
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          createdAt: now,
        });
      }
      onComplete();
    } catch (err: any) {
      console.error('Onboarding error:', err);
      setError(err?.message || 'Failed to save profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg border border-[#222] border-t-2 border-t-[#FF1E1E] bg-[#0B0B0B] p-6 sm:p-8">
        <div className="mb-8 border-b border-[#1A1A1A] pb-6">
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-[#FF1E1E] block mb-3">Welcome to KeedoHub</span>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white mb-2">Complete Your Profile</h1>
          <p className="text-neutral-400 text-sm leading-relaxed">Tell us about yourself so we can tailor your workspace experience.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3">{error}</div>}
          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Full Name *</label>
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full bg-[#111] border border-[#252525] text-white px-4 py-3 text-sm focus:border-[#FF1E1E] focus:outline-none transition-colors" placeholder="Your full name" required />
          </div>
          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Email Address</label>
            <input type="email" value={firebaseUser?.email || ''} disabled className="w-full bg-[#090909] border border-[#1E1E1E] text-neutral-500 px-4 py-3 text-sm cursor-not-allowed" />
            <p className="text-[10px] text-neutral-600 mt-1 font-mono">From your authenticated account</p>
          </div>
          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Account Type *</label>
            <div className="grid grid-cols-2 gap-3">
              {(['Artist', 'Brand'] as const).map((type) => (
                <button key={type} type="button" onClick={() => setAccountType(type)} className={`px-4 py-3 text-xs font-mono uppercase tracking-[0.14em] font-semibold transition-colors border ${accountType === type ? 'bg-[#FF1E1E] text-white border-[#FF1E1E]' : 'bg-[#111] text-neutral-400 border-[#252525] hover:border-[#FF1E1E]/50 hover:text-white'}`}>{type}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">
              {accountType === 'Artist' ? 'Artist / Stage Name' : 'Brand / Organization Name'} *
            </label>
            <input type="text" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} className="w-full bg-[#111] border border-[#252525] text-white px-4 py-3 text-sm focus:border-[#FF1E1E] focus:outline-none transition-colors" placeholder={`Your ${accountType.toLowerCase()} name`} required />
          </div>
          {accountType === 'Artist' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Primary Genre *</label>
                <select value={primaryGenre} onChange={(e) => setPrimaryGenre(e.target.value)} className="w-full bg-[#111] border border-[#252525] text-white px-3.5 py-3 text-sm focus:border-[#FF1E1E] focus:outline-none">
                  {ARTIST_GENRES.map(genre => (
                    <option key={genre} value={genre}>{genre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Creative Role</label>
                <select value={primaryRole} onChange={(e) => setPrimaryRole(e.target.value)} className="w-full bg-[#111] border border-[#252525] text-white px-3.5 py-3 text-sm focus:border-[#FF1E1E] focus:outline-none">
                  {ARTIST_CREATIVE_ROLES.map(role => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Industry Vertical *</label>
                <select value={industryVertical} onChange={(e) => setIndustryVertical(e.target.value)} className="w-full bg-[#111] border border-[#252525] text-white px-3.5 py-3 text-sm focus:border-[#FF1E1E] focus:outline-none">
                  {BRAND_INDUSTRY_VERTICALS.map(vertical => (
                    <option key={vertical} value={vertical}>{vertical}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-neutral-500 mb-2">Organization Type</label>
                <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} className="w-full bg-[#111] border border-[#252525] text-white px-3.5 py-3 text-sm focus:border-[#FF1E1E] focus:outline-none">
                  <option value="">Select type…</option>
                  {BRAND_BUSINESS_TYPES.map(bType => (
                    <option key={bType} value={bType}>{bType}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <div className="pt-4">
            <button type="submit" disabled={isSubmitting} className="w-full bg-[#FF1E1E] hover:bg-red-600 text-white px-6 py-3.5 text-xs font-mono uppercase tracking-[0.18em] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting ? 'Saving...' : 'Complete Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ClientOnboarding;
