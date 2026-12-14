import { useEffect, useRef, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import type {
  FeedCommunity,
  FeedMode,
} from "../../feed/types/feed.types";
import { LeftSidebar } from "./LeftSidebar";
import { Navbar } from "./Navbar";
import { RightSidebar } from "./RightSidebar";

interface AppLayoutProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeMode: FeedMode;
  selectedCommunity: string | null;
  communities: FeedCommunity[];
  joinedIds: Record<string, boolean>;
  postCount: number;
  onSelectMode: (mode: FeedMode) => void;
  onSelectCommunity: (normalizedName: string | null) => void;
  onToggleJoin: (communityId: string) => void;
  children: ReactNode;
}

export function AppLayout({
  searchQuery,
  onSearchChange,
  activeMode,
  selectedCommunity,
  communities,
  joinedIds,
  postCount,
  onSelectMode,
  onSelectCommunity,
  onToggleJoin,
  children,
}: AppLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileNavOpen) return;

    closeButton.current?.focus();
    const mobile = window.matchMedia("(max-width: 767px)");
    function closeOnDesktop() {
      if (!mobile.matches) setMobileNavOpen(false);
    }
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, [mobileNavOpen]);

  function closeMobileNav() {
    if (!mobileNavOpen) return;
    setMobileNavOpen(false);
    menuButton.current?.focus();
  }

  return (
    <div className="nexus-shell" onKeyDown={(event) => {
      if (event.key === "Escape") closeMobileNav();
    }}>
      {mobileNavOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Dismiss navigation menu"
          className="nexus-nav-backdrop"
          onClick={closeMobileNav}
        />
      )}

      <div id="nexus-primary-navigation" className={mobileNavOpen ? "nexus-sidebar is-open" : "nexus-sidebar"}>
        <button
          type="button"
          ref={closeButton}
          aria-label="Close navigation menu"
          className="nexus-mobile-menu-btn nexus-drawer-close"
          onClick={closeMobileNav}
        >
          <X size={18} />
        </button>
        <LeftSidebar
          activeMode={activeMode}
          selectedCommunity={selectedCommunity}
          communities={communities}
          onSelectMode={(mode) => {
            onSelectCommunity(null);
            onSelectMode(mode);
            closeMobileNav();
          }}
          onSelectCommunity={(name) => {
            onSelectCommunity(name);
            closeMobileNav();
          }}
        />
      </div>

      <main className="nexus-main">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <button
            type="button"
            ref={menuButton}
            aria-label="Open navigation menu"
            aria-controls="nexus-primary-navigation"
            aria-expanded={mobileNavOpen}
            className="nexus-mobile-menu-btn"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu size={18} />
          </button>

          <div style={{ flex: 1, minWidth: 0 }}>
            <Navbar
              searchQuery={searchQuery}
              onSearchChange={onSearchChange}
            />
          </div>
        </div>

        <div style={{ display: "grid", gap: "1rem" }}>{children}</div>
      </main>

      <RightSidebar
        communities={communities}
        joinedIds={joinedIds}
        postCount={postCount}
        onToggleJoin={onToggleJoin}
        onSelectCommunity={(name) => onSelectCommunity(name)}
      />
    </div>
  );
}
