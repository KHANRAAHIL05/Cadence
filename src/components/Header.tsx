/**
 * Top glass header bar with the Cadence wordmark.
 * - Mobile (compact): crisp 44x44 Search icon button on the right.
 * - Desktop: signed-in Account pill shortcut on the right.
 */

import React from 'react';
import { Search, Shield, User } from 'lucide-react';

interface HeaderProps {
  compact?: boolean;
  userName?: string;
  isAdmin?: boolean;
  onOpenAccount?: () => void;
  accountActive?: boolean;
  onOpenSearch?: () => void;
  searchActive?: boolean;
}

export function Header({
  compact = false,
  userName,
  isAdmin = false,
  onOpenAccount,
  accountActive = false,
  onOpenSearch,
  searchActive = false,
}: HeaderProps) {
  return (
    <header
      className={`flex shrink-0 items-center justify-between gap-4 ${
        compact ? 'h-14 px-4 pt-1' : 'h-16 px-5'
      }`}
    >
      <a
        href="#home"
        onClick={(e) => e.preventDefault()}
        className="font-display text-2xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
      >
        Cadence
      </a>

      {compact && onOpenSearch && (
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search library"
          aria-current={searchActive ? 'page' : undefined}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
            searchActive
              ? 'bg-white text-black shadow-sm'
              : 'glass-pill text-white hover:bg-white/15'
          }`}
        >
          <Search className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      )}

      {!compact && onOpenAccount && (
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label="Open account and settings"
            aria-current={accountActive ? 'page' : undefined}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              accountActive
                ? 'bg-white text-black shadow-sm'
                : 'glass-pill text-ink hover:text-white'
            }`}
          >
            {isAdmin ? (
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <User className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{userName || 'Account'}</span>
          </button>
        </div>
      )}
    </header>
  );
}
