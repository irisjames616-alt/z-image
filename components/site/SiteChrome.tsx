/* The site's chrome: skip link, header, footer.

   Two rules this file has to keep, and they are the whole contract:

   1. The nav and the footer groups come from lib/site-config.json — never
      from a list written here — so a page the owner adds to the config shows
      up without a code change, and every published page is reachable.
   2. The words come from lib/ui-strings.ts, so a language change is one edit.

   The chrome is also where the site's shared state lives: whether the visitor
   is signed in, which plan they are on, and the funnel events the selling
   rules ask for. Pages read it through useAccount(); nothing is written into
   a page by hand.

   Note on `language`: this build has one language, so `language` is the site's
   own name string ("en") and the locale code config.siteLocale when set. */
"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";

/* ---------------------------------------------------------------- state */
export type PlanTier = "free" | "starter" | "pro";
export type AccountStatus = "anonymous" | "pending" | "signed-in" | "error";

export type AccountState = {
  status: AccountStatus;
  name: string | null;
  plan: PlanTier;
  remaining: number | null;
};

const ANONYMOUS: AccountState = { status: "anonymous", name: null, plan: "free", remaining: null };

type AccountContextValue = {
  state: AccountState;
  /** Re-reads /api/auth/me and /api/quota after a sign-in or a purchase. */
  refresh: () => void;
  /** The funnel id this page load carries into every event. */
  attemptId: string;
};

const AccountContext = createContext<AccountContextValue | null>(null);

function newAttemptId(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function planFrom(value: unknown): PlanTier {
  return value === "starter" || value === "pro" ? value : "free";
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AccountState>(ANONYMOUS);
  const attemptId = useRef<string>(newAttemptId()).current;

  const refresh = useCallback(() => {
    let cancelled = false;
    setState((current) => (current.status === "anonymous" ? { ...current, status: "pending" } : current));
    (async () => {
      try {
        const me = await fetch("/api/auth/me", { credentials: "same-origin" });
        if (!me.ok) {
          if (!cancelled) setState(ANONYMOUS);
          return;
        }
        const account = (await me.json()) as { signedIn?: boolean; name?: string | null; plan?: string };
        if (cancelled) return;
        if (!account?.signedIn) {
          setState(ANONYMOUS);
          return;
        }
        const plan = planFrom(account.plan);
        setState({ status: "signed-in", name: account.name ?? null, plan, remaining: null });
        if (plan !== "free") {
          try {
            const quota = await fetch("/api/quota", { credentials: "same-origin" });
            if (quota.ok) {
              const body = (await quota.json()) as { remaining?: number | null; plan?: string };
              if (!cancelled) {
                setState((current) => ({
                  ...current,
                  plan: planFrom(body.plan ?? plan),
                  remaining: typeof body.remaining === "number" ? body.remaining : null,
                }));
              }
            }
          } catch {
            /* quota is a read; a failure leaves the plan we already know */
          }
        }
      } catch {
        if (!cancelled) setState(ANONYMOUS);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ state, refresh, attemptId }), [state, refresh, attemptId]);
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): AccountContextValue {
  const value = useContext(AccountContext);
  return value ?? { state: ANONYMOUS, refresh: () => {}, attemptId: "no-attempt" };
}

const TRACKED_EVENTS = new Set([
  "price_view",
  "paywall_shown",
  "cta_click",
  "first_paid_use",
]);

/** POSTs a funnel event. The Worker owns checkout_started, checkout_completed,
 *  purchase and refund — those are written by the webhook only. */
export function trackEvent(
  name: string,
  detail: Record<string, unknown> = {},
): void {
  if (!TRACKED_EVENTS.has(name)) return;
  if (typeof navigator === "undefined" || !navigator.sendBeacon) return;
  try {
    navigator.sendBeacon(
      "/api/events",
      new Blob([JSON.stringify({ name, ...detail })], { type: "application/json" }),
    );
  } catch {
    /* analytics is never worth breaking a page for */
  }
}

/** Fires price_view once per page load, the moment the prices are on screen. */
export function usePriceView(tierIds: string[]): void {
  const fired = useRef(false);
  const attemptId = useAccount().attemptId;
  useEffect(() => {
    if (fired.current || tierIds.length === 0) return;
    const node = document.querySelector<HTMLElement>("[data-price-view]");
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !fired.current) {
            fired.current = true;
            trackEvent("price_view", { tierIds, attemptId });
            observer.disconnect();
          }
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [tierIds, attemptId]);
}

/* --------------------------------------------------------------- account */
/** The header's account slot. This site launches free first: free use needs no
 *  account and stays on the visitor's device, so the chrome carries no sign-in
 *  control at all — not even a disabled one. The slot renders nothing until the
 *  owner turns sign-in on, and the header keeps its shape. */
function AccountArea({ layout = "row" }: { s?: ReturnType<typeof uiStringsFor>; layout?: "row" | "list" }) {
  void layout;
  return null;
}

async function signOut(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
  } catch {
    /* a failed sign-out still leaves the page working */
  }
  window.location.reload();
}

/* ---------------------------------------------------------------- brand */
function BrandMark({ config, compact = false }: { config: SiteConfig; compact?: boolean }) {
  const size = compact ? 28 : 32;
  return (
    <span className="brand">
      {config.brandLogo ? (
        <Image src={config.brandLogo} alt="" width={size} height={size} className="brand-mark" priority={false} />
      ) : (
        <span className="brand-mark brand-mark-fallback" aria-hidden="true">
          Z
        </span>
      )}
      <span className="brand-name">{config.brandName}</span>
    </span>
  );
}

/* ---------------------------------------------------------------- header */
export type SiteHeaderProps = { config: SiteConfig; content?: PageContent; currentPath?: string };

function matchRoute(
  routes: SiteConfig["routes"],
  currentPath: string | undefined,
  contentKey: string | undefined,
  pathname: string,
) {
  return routes.find((r) => {
    if (currentPath !== undefined && r.path === currentPath) return true;
    if (contentKey !== undefined && r.contentKey === contentKey) return true;
    return pathname === r.path;
  });
}

export function SiteHeader({ config, content, currentPath }: SiteHeaderProps) {
  const s = uiStringsFor(config.language || "en");
  /* aria-current never depends on a page passing its path: the header reads the
     pathname itself, and an optional currentPath still wins when a caller gives one. */
  const pathname = usePathname() ?? "";
  const route = matchRoute(config.routes, currentPath, content?.title, pathname);
  const homeHref = config.routes.find((r) => r.index)?.path ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, closeMenu]);

  useEffect(() => {
    if (!menuOpen || !drawerRef.current) return;
    const first = drawerRef.current.querySelector<HTMLElement>("a, button");
    first?.focus();
  }, [menuOpen]);

  /* The header is one row: the tool and at most four links. */
  const nav = config.nav.slice(0, 4);

  return (
    <>
      <a className="skip-link" href="#main">
        {s.skipLink}
      </a>
      <header className="site-header" data-chrome="site">
        <div className="site-header-inner container-x">
          <Link className="brand-link" href={homeHref} aria-label={`${config.brandName} — ${s.header.home}`}>
            <BrandMark config={config} />
          </Link>

          <nav className="site-nav" aria-label={s.landmarks.nav}>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="site-nav-link"
                aria-current={route?.path === item.href ? "page" : undefined}
                data-shipsite-nav={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="site-header-end">
            <AccountArea s={s} />
            <button
              ref={menuButtonRef}
              type="button"
              className="menu-button"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? s.menu.close : s.menu.open}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span aria-hidden="true" className="menu-glyph" />
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div id="site-menu" ref={drawerRef} className="menu-drawer" role="dialog" aria-modal="true" aria-label={s.landmarks.menu}>
            <div className="menu-drawer-inner container-x">
              <nav aria-label={s.landmarks.menu}>
                {config.nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="menu-drawer-link"
                    aria-current={route?.path === item.href ? "page" : undefined}
                    data-shipsite-nav={item.href}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <AccountArea s={s} layout="list" />
              <button type="button" className="btn btn--secondary menu-close" onClick={closeMenu}>
                {s.menu.close}
              </button>
            </div>
          </div>
        ) : null}
      </header>
    </>
  );
}

/* ---------------------------------------------------------------- footer */
export type SiteFooterProps = { config: SiteConfig };

export function SiteFooter({ config }: SiteFooterProps) {
  const s = uiStringsFor(config.language || "en");
  return (
    <footer className="site-footer">
      <div className="container-x site-footer-inner">
        <div className="site-footer-brand">
          <BrandMark config={config} compact />
          <p className="site-footer-note">{config.footerNote}</p>
        </div>
        {(config.footerGroups ?? []).map((group) => (
          <nav key={group.title} className="footer-group" aria-label={group.title}>
            <h2 className="footer-group-title">{group.title}</h2>
            <ul className="footer-group-links">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container-x site-footer-small">
        <p className="footer-smallprint">{s.footer.legal}</p>
      </div>
    </footer>
  );
}

export function SiteChrome({ config, content, children }: { config: SiteConfig; content?: PageContent; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader config={config} content={content} />
      {children}
      <SiteFooter config={config} />
    </>
  );
}
