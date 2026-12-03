/**
 * KEEDOHUB — Unified Public Agency Footer
 */
import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PublicRoute } from './PublicHeader';
import { useWebsiteCms } from '../../context/WebsiteCmsContext';
import { DEFAULT_SITE_NAVIGATION, DEFAULT_SITE_SETTINGS, safeExternalUrl } from '../../lib/websiteCms';
import keedohubMarkTransparent from '../../assets/images/keedohub_mark_transparent.png';

interface PublicFooterProps {
  navigate: (route: PublicRoute, param?: string) => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ navigate }) => {
  const { siteNavigation, siteSettings } = useWebsiteCms();

  const go = (r: PublicRoute) => {
    navigate(r);
    window.scrollTo(0, 0);
  };

  const logoMark = siteSettings?.markDarkSurfaceUrl || keedohubMarkTransparent;
  const brandName = siteSettings?.siteName || 'KEEDOHUB';
  const bio =
    siteSettings?.footerBio ||
    'Creative direction, brand identity, music visual worlds, and structured creative production for artists, labels, and modern companies.';
  const locations = siteSettings?.studioLocations || 'Lagos · London · Remote Global Studio';
  const copyright =
    siteSettings?.copyrightText ||
    `© ${new Date().getFullYear()} KeedoHub Creative Agency & Production OS. All rights reserved.`;
  const contactEmail = siteSettings?.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail;
  const socialLinks = (siteSettings?.socialLinks && siteSettings.socialLinks.length > 0
    ? siteSettings.socialLinks
    : DEFAULT_SITE_SETTINGS.socialLinks
  ).filter(s => s.url && s.platform);

  const footerCols =
    siteNavigation?.footerColumns && siteNavigation.footerColumns.length > 0
      ? siteNavigation.footerColumns
      : DEFAULT_SITE_NAVIGATION.footerColumns;

  return (
    <footer className="bg-[#060606] border-t border-[#1D1D1D] mt-auto">
      {/* Subtle architectural top accent */}
      <div className="h-px w-full bg-gradient-to-r from-[#FF1E1E]/60 via-[#222222] to-transparent" />

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 sm:pt-14 sm:pb-10 space-y-8 sm:space-y-11">
        {/* 5-col Desktop Grid | Tablet Brand + 4-col | Mobile Brand + 2x2 Link Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_repeat(4,minmax(0,1fr))] gap-8 lg:gap-8">
          {/* Column 1: Brand, Studio Bio & Social Links */}
          <div className="space-y-4 border-b border-[#181818] pb-6 lg:border-b-0 lg:pb-0 lg:pr-6">
            <button
              type="button"
              onClick={() => go('home')}
              className="inline-flex items-center gap-2.5 text-left focus-visible:outline-none"
            >
              <img
                src={logoMark}
                alt={`${brandName} Logo`}
                referrerPolicy="no-referrer"
                className="h-9 w-9 object-contain bg-transparent shrink-0"
              />
              <span className="text-lg font-black text-white tracking-tighter uppercase">
                {brandName}
              </span>
            </button>

            <p className="text-neutral-400 leading-relaxed text-xs sm:text-[13px] max-w-sm">
              {bio}
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
              <button
                type="button"
                onClick={() => go('contact')}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white border-b border-[#FF1E1E] pb-1 hover:text-[#FF1E1E] transition-colors"
              >
                <span>Start a Project Brief</span>
                <ArrowUpRight size={13} />
              </button>
              <a
                href={safeExternalUrl(`mailto:${contactEmail}`)}
                className="font-mono text-[11px] text-neutral-400 hover:text-white transition-colors"
              >
                {contactEmail}
              </a>
            </div>

            {socialLinks.length > 0 && (
              <nav aria-label="Social profiles" className="pt-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-neutral-500 mb-2">
                  Channels
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {socialLinks.map(item => (
                    <a
                      key={item.id}
                      href={safeExternalUrl(item.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-[#FF1E1E] transition-colors"
                    >
                      <span>{item.platform}</span>
                      <ArrowUpRight size={11} />
                    </a>
                  ))}
                </div>
              </nav>
            )}
          </div>

          {/* Columns 2–5: Explore, Services, Support, Legal (2-col grid on mobile, 4-col on tablet, promoted into 5-col grid on lg) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:contents gap-x-6 gap-y-8">
            {footerCols.map(col => (
              <div key={col.id} className="space-y-3">
                <h2 className="text-white font-mono uppercase tracking-[0.2em] text-[10px] font-bold pb-1.5 border-b border-[#181818]">
                  {col.title}
                </h2>
                <ul className="space-y-2 text-xs text-neutral-400">
                  {col.items
                    .filter(i => i.visible !== false)
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                    .map(item => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => go(item.route)}
                          className="text-left hover:text-white transition-colors leading-snug"
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Copyright & Location Bar */}
        <div className="pt-6 border-t border-[#181818] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-mono text-[11px] text-neutral-500">
          <p>{copyright}</p>
          <p className="uppercase tracking-[0.18em] text-neutral-400">{locations}</p>
        </div>
      </div>
    </footer>
  );
};


