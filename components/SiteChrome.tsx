import type { Config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import Link from "next/link";
import { AccountArea } from "./AccountArea";

const config = (await import("@/lib/site-config.json")).default as unknown as Config;

function isExternal(href: string) {
  return /^(https?:)?\/\//.test(href) || href.startsWith("mailto:") || href.startsWith("tel:");
}

function NavAnchor({
  href,
  current,
  children,
  onNavigate,
}: {
  href: string;
  current: boolean;
  children: React.ReactNode;
  onNavigate?: () => void;
}) {
  const className = `site-nav-link${current ? " is-current" : ""}`;
  const external = isExternal(href);
  if (external) {
    return (
      <a className={className} href={href} aria-current={current ? "page" : undefined} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link className={className} href={href} aria-current={current ? "page" : undefined} onClick={onNavigate}>
      {children}
    </Link>
  );
}

function groupIsCurrent(group: Config["footerGroups"][number], pathname: string): boolean {
  return group.links.some((link) => pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href)));
}

/* -------------------------------------------------------------------------- */
/*  Header                                                                     */
/* -------------------------------------------------------------------------- */

export function SiteHeader({ pathname, language }: { pathname: string; language: string }) {
  const t = uiStringsFor(language).header;
  const open = t.menuOpen;
  const close = t.menuClose;
  const nav = config.nav.slice(0, 4);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="site-brand" href="/" aria-label={config.brand}>
          <img className="site-brand-mark" src={config.brandLogo} alt="" width={26} height={26} />
          <span className="site-brand-word">{config.brand}</span>
        </Link>

        <nav className="site-nav" aria-label={t.primary}>
          {nav.map((link) => (
            <NavAnchor key={link.href} href={link.href} current={pathname === link.href}>
              {link.label}
            </NavAnchor>
          ))}
        </nav>

        <div className="site-header-end">
          <AccountArea />
          <button
            type="button"
            className="site-menu-button"
            aria-expanded="false"
            aria-controls="site-phone-menu"
            data-open-label={open}
            data-close-label={close}
          >
            <span className="site-menu-bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="site-menu-word">{open}</span>
          </button>
        </div>
      </div>

      <div className="site-phone-menu" id="site-phone-menu" hidden>
        <nav className="site-phone-nav" aria-label={t.primary}>
          {nav.map((link) => (
            <NavAnchor key={link.href} href={link.href} current={pathname === link.href}>
              {link.label}
            </NavAnchor>
          ))}
        </nav>
        <AccountArea layout="list" />
      </div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/*  Footer                                                                     */
/* -------------------------------------------------------------------------- */

export function SiteFooter({ language }: { language: string }) {
  const t = uiStringsFor(language).footer;
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-groups">
          {config.footerGroups.map((group) => {
            const headingId = `footer-group-${group.id}`;
            return (
              <section className="site-footer-group" key={group.id} aria-labelledby={headingId}>
                <h2 className="site-footer-heading" id={headingId}>
                  {group.label}
                </h2>
                <ul className="site-footer-list">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <NavAnchor href={link.href} current={false}>
                        {link.label}
                      </NavAnchor>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        <div className="site-footer-bottom">
          <p className="site-footer-note">{config.footerNote}</p>
          <p className="site-footer-legal">{t.legal}</p>
        </div>
      </div>
    </footer>
  );
}
