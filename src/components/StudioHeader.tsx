import React from 'react';
import { NAV_LINKS } from '../data/avisionPortfolio';
import PrismaticContactButton from './PrismaticContactButton';

export type StudioView = 'hero' | 'prices';

interface StudioHeaderProps {
  headerRef?: React.RefObject<HTMLElement | null>;
  activeView: StudioView;
  onHomeClick: () => void;
  onNavSelect: (key: string) => void;
}

export default function StudioHeader({
  headerRef,
  activeView,
  onHomeClick,
  onNavSelect,
}: StudioHeaderProps) {
  return (
    <header
      ref={headerRef}
      className="px-5 md:px-10 lg:px-[64px] py-5 flex items-center justify-between gap-4 md:gap-8 relative z-30"
    >
      <a
        href="#avision-hero"
        aria-label="Promptworks Studio Home"
        onClick={(e) => {
          e.preventDefault();
          onHomeClick();
        }}
        className="text-[21px] md:text-[24px] font-normal tracking-[-0.02em] text-[#111111] whitespace-nowrap shrink-0 leading-none md:-translate-y-[2px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40"
        style={{ fontFamily: "'Allura', cursive" }}
      >
        PW
      </a>

      <nav
        aria-label="Primary Navigation"
        className="hidden md:flex md:absolute md:left-1/2 md:-translate-x-1/2 md:-translate-y-[4px] items-center gap-8 lg:gap-[62px] text-[11px] font-medium tracking-[0.03em] text-[#111111]"
      >
        {NAV_LINKS.map((link) => {
          const isCurrent = activeView === 'prices' && link === 'PRICES';
          return (
            <button
              key={link}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => onNavSelect(link)}
              className={`relative uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40 ${
                isCurrent ? 'opacity-100' : 'hover:opacity-50'
              }`}
            >
              {link}
              {isCurrent && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[4px] h-[1px] bg-[#111111]"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-4 md:gap-5 md:-translate-y-[4px] text-[11px] font-medium tracking-[0.03em] text-[#111111] shrink-0">
        <button
          type="button"
          aria-current={activeView === 'prices' ? 'page' : undefined}
          onClick={() => onNavSelect('PRICES')}
          className={`md:hidden relative uppercase whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#111111]/40 ${
            activeView === 'prices' ? 'opacity-100' : 'hover:opacity-50'
          }`}
        >
          PRICES
          {activeView === 'prices' && (
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 -bottom-[4px] h-[1px] bg-[#111111]"
            />
          )}
        </button>
        <PrismaticContactButton onClick={() => onNavSelect('CONTACT')} />
      </div>
    </header>
  );
}
