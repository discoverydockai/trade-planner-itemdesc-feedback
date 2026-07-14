"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ChevronDown, Menu, FileText, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { FedExLogo } from "@/components/layout/fedex-logo";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const navItems = ["Shipping", "Tracking", "Design & Print", "Locations", "Support"];

interface HeaderProps {
  providerToggle?: ReactNode;
  tweaksToggle?: ReactNode;
  learnToggle?: ReactNode;
  /** Slim mode for authenticated app pages: hides the center nav links and the
   *  mobile menu button (navigation lives in the left sidebar instead). */
  hideNav?: boolean;
}

const AccountIcon = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-6 w-6"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
  >
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="10" r="3.2" />
    <path d="M5.5 19.2a7 7 0 0 1 13 0" />
  </svg>
);

function firstNameOf(user: { name?: string; email: string }): string {
  if (user.name && user.name.trim()) return user.name.trim().split(/\s+/)[0];
  return user.email.split("@")[0];
}

export function Header({
  providerToggle,
  tweaksToggle,
  learnToggle,
  hideNav,
}: HeaderProps = {}) {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const handleSignOut = () => {
    signOut();
    router.push("/");
  };
  return (
    <header className="w-full bg-fedex-purple">
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-6">
          <FedExLogo className="text-white" />

          {/* Nav — hidden in slim/app mode (sidebar carries navigation) */}
          {!hideNav && (
            <nav className="hidden md:flex items-center gap-6">
              {navItems.map((item) => (
                <button
                  key={item}
                  className="flex items-center gap-1 text-sm text-white/90 hover:text-white transition-colors"
                >
                  {item}
                  <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                </button>
              ))}
            </nav>
          )}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3 sm:gap-4">
          {providerToggle}
          {tweaksToggle}
          {learnToggle}
          {user ? (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  aria-label="Account menu"
                  className="flex items-center gap-2 text-white/90 hover:text-white transition-colors"
                >
                  <span className="text-sm hidden sm:inline">
                    Hi, {firstNameOf(user)}
                  </span>
                  <AccountIcon />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-60 p-0">
                <div className="px-4 py-3 border-b border-surface-border">
                  <p className="text-sm font-semibold text-text-primary truncate">
                    {user.name || firstNameOf(user)}
                  </p>
                  <p className="text-xs text-text-secondary truncate">
                    {user.email}
                  </p>
                  {user.company && (
                    <p className="text-xs text-text-muted truncate">
                      {user.company}
                    </p>
                  )}
                </div>
                <div className="p-1">
                  <Link
                    href="/estimate"
                    className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-text-primary hover:bg-surface-secondary transition-colors"
                  >
                    <FileText className="h-4 w-4 text-text-secondary" />
                    Duty &amp; Tax estimator
                  </Link>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-text-primary hover:bg-surface-secondary transition-colors text-left"
                  >
                    <LogOut className="h-4 w-4 text-text-secondary" />
                    Sign out
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          ) : (
            // Decorative, like the rest of the fedex.com chrome — goes nowhere.
            <button
              type="button"
              className="hidden sm:flex items-center gap-2 text-sm text-white/90 hover:text-white transition-colors"
            >
              Sign up or Log In
              <AccountIcon />
            </button>
          )}
          <button
            aria-label="Search"
            className="text-white/90 hover:text-white transition-colors hidden sm:block"
          >
            <Search className="h-5 w-5" />
          </button>
          {!hideNav && (
            <button
              aria-label="Menu"
              className="text-white/90 hover:text-white transition-colors md:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
