/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * KEEDOHUB — Root Application Shell
 */

import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { PublicSite } from './components/public/PublicSite';
import { ClientWorkspace } from './components/client/ClientWorkspace';
import { AdminHQ } from './components/admin/AdminHQ';
import { MemberVerificationModal } from './components/client/MemberIdCard';

const AppContent: React.FC = () => {
  const { appMode, firebaseUser, isAuthLoading, canAccessAdminCenter } = useApp();
  const [verifyMemberId, setVerifyMemberId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('verifyMember');
    return param ? param.trim() : null;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const param = new URLSearchParams(window.location.search).get('verifyMember');
      setVerifyMemberId(param ? param.trim() : null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const closeVerificationModal = () => {
    setVerifyMemberId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('verifyMember')) {
        url.searchParams.delete('verifyMember');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    }
  };

  if (isAuthLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080808] text-sm text-neutral-400">
        Loading KeedoHub…
      </main>
    );
  }

  let screen: React.ReactNode;
  if (appMode === 'public' || !firebaseUser) {
    screen = <PublicSite />;
  } else if (canAccessAdminCenter) {
    // Verified PlatformAdmin enters Admin HQ directly
    screen = <AdminHQ key={firebaseUser.uid} />;
  } else if (appMode === 'client' || appMode === 'workspace' || appMode === 'admin') {
    screen = <ClientWorkspace key={firebaseUser.uid} />;
  } else {
    screen = <PublicSite />;
  }

  return (
    <>
      {screen}
      {verifyMemberId && (
        <MemberVerificationModal
          memberId={verifyMemberId}
          onClose={closeVerificationModal}
        />
      )}
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
