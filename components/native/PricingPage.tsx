"use client";
import { renderCopy } from "@/lib/copy";

import { useEffect, useRef, useState } from "react";
import content from "@/content/pricing.json";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container, Section, Closing } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import { Faq } from "./Faq";
import { getTiers, type Tier } from "@/lib/pricing";
import type { PageContent } from "@/lib/content";

/**
 * /pricing/ — a conventional, scannable pricing page: the tiers side by side
 * with a monthly/yearly toggle, one comparison table from the approved copy,
 * then the billing questions. Every price comes from the pricing contract via
 * lib/pricing, so the page can never disagree with the contract.
 *
 * Free-first launch: this page sells nothing yet. The paid cards carry their
 * contract prices as information with "Coming soon" where a buy button would
 * be — no checkout, no sign-in, no disabled purchase control.
 */

type Billing = "monthly" | "annual";

type PlanCopy = { title: string; body: string };

type CopyItems = { items?: PlanCopy[] };

type TableRow = { cells: string[]; sourceUrl?: string; observedAt?: string };

type CopyTable = {
  caption?: string;
  columns?: string[];
  rows?: TableRow[];
  lastCheckedAt?: string;
};

type CopySection = {
  id: string;
  title: string;
  body?: string;
  items?: PlanCopy[];
  table?: CopyTable;
};

type FaqEntry = { question: string; answer: string };

const ui = uiStringsFor("en");

/** Analytics: price_view fires once when the plans first enter the viewport. */
function usePriceView() {
  const seen = useRef(false);
  useEffect(() => {
    if (seen.current) return;
    const el = document.querySelector("[data-shipsite-price]");
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting) && !seen.current) {
        seen.current = true;
        io.disconnect();
        (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({
          event: "price_view",
          page: "/pricing/",
        });
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
}

export function PricingPage() {
  const [billing, setBilling] = useState<Billing>("monthly");
  usePriceView();

  // Free-first launch: no checkout and no sign-in on this page (the tier cards
  // below are informational, "Coming soon" where a buy button would be).
  const tiers = getTiers();
  const sections = (content.sections ?? []) as unknown as CopySection[];
  const faqItems = (content as unknown as { faq?: FaqEntry[] }).faq ?? [];

  const plansSection = sections.find((section) => section.id === "plans");
  const compareSection = sections.find((section) => section.id === "comparison");
  const faqSection = sections.find((section) => section.id === "faq");
  const table = compareSection?.table;
  const freeHref = content.ctas?.[0]?.href ?? "/";
  const freeLabel = content.ctas?.[0]?.label ?? ui.pricingPage.openTool;

  const planByTitle = (name: string): PlanCopy | undefined => {
    const item = plansSection?.items?.find((entry) => entry.title === title);
    return item ? { title: item.title, body: item.body } : undefined;
  };

  return (
    <>
      <SiteHeader config={siteConfig} content={content as unknown as PageContent} />
      <main id="main">
        <section className="page-hero" aria-labelledby="pricing-title">
          <Container>
            <h1 id="pricing-title">{content.h1}</h1>
            <p className="page-hero__lede">{renderCopy(content.heroText)}</p>
          </Container>
        </section>

        <Section id="plans" title={renderCopy(plansSection?.title ?? "")} lead={renderCopy(plansSection?.body ?? "")}>
          <div
            className="billing-toggle"
            role="group"
            aria-label={ui.pricingPage.billingLabel}
          >
            <button
              type="button"
              className="billing-toggle__option"
              aria-pressed={billing === "monthly"}
              data-billing="monthly"
              onClick={() => setBilling("monthly")}
            >
              {ui.pricingPage.billingMonthly}
            </button>
            <button
              type="button"
              className="billing-toggle__option"
              aria-pressed={billing === "annual"}
              data-billing="annual"
              onClick={() => setBilling("annual")}
            >
              {ui.pricingPage.billingAnnual}
            </button>
          </div>

          <ul className="plan-grid" data-billing={billing} data-shipsite-price>
            {tiers.map((tier) => (
              <PlanCard
                key={tier.id}
                tier={tier}
                billing={billing}
                freeHref={freeHref}
                freeLabel={freeLabel}
                copy={planByTitle(tier.name)}
              />
            ))}
          </ul>
        </Section>

        <Section
            id="comparison"
            title={renderCopy(compareSection?.title ?? "")}
          lead={renderCopy(compareSection?.body ?? "")}
        >
          {table && table.rows?.length ? (
            <>
              <div
                className="table-scroll"
                role="region"
                aria-label={table.caption ?? compareSection?.title ?? ui.pricingPage.tableScroll}
                tabIndex={0}
              >
                <table className="data-table">
                  {table.caption ? <caption>{table.caption}</caption> : null}
                  {table.columns?.length ? (
                    <thead>
                      <tr>
                        {table.columns.map((column) => (
                          <th key={column} scope="col">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                  ) : null}
                  <tbody>
                    {table.rows.map((row) => (
                      <tr key={row.cells[0] ?? row.observedAt}>
                        {row.cells.map((cell, index) =>
                          index === 0 ? (
                            <th key={index} scope="row">
                              {cell}
                            </th>
                          ) : (
                            <td key={index}>{cell}</td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {table.lastCheckedAt ? (
                <p className="table-checked">
                  {ui.pricingPage.lastChecked}{" "}
                  <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
                </p>
              ) : null}
            </>
          ) : null}
        </Section>

        {faqItems.length ? (
          <Section id="faq" title={renderCopy(faqSection?.title ?? "")} lead={renderCopy(faqSection?.body ?? "")}>
            <Faq items={faqItems} />
          </Section>
        ) : null}

        <Closing
          title={ui.pricingPage.ctaTitle}
          action={
            <a className="btn btn--secondary" href={freeHref}>
              {freeLabel}
            </a>
          }
        />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

/** One plan card: its own price is the price the visitor decides with, shown
    once and large; every other figure sits in small print beneath it. The
    copy block's body is the plan's own approved text and sits under the
    bullets; paid plans show no buy button on this free-first launch. */
function PlanCard({
  tier,
  billing,
  freeHref,
  freeLabel,
  copy,
}: {
  tier: Tier;
  billing: Billing;
  freeHref: string;
  freeLabel: string;
  copy?: PlanCopy;
}) {
  const annual = billing === "annual";
  const isFree = tier.priceMonthlyUsd === 0;

  const amount = annual
    ? tier.priceAnnualUsd === null
      ? 0
      : Math.round((tier.priceAnnualUsd / 12) * 100) / 100
    : tier.priceMonthlyUsd;

  const period = annual ? ui.pricingPage.perYear : ui.pricingPage.perMonth;

  const yearTotal = tier.priceAnnualUsd;
  const regularTotal = tier.priceMonthlyUsd * 12;
  const saves =
    yearTotal !== null && yearTotal < regularTotal ? regularTotal - yearTotal : 0;

  const terms = annual
    ? yearTotal === null
      ? ui.pricingPage.noCharge
      : `$${yearTotal} ${ui.pricingPage.yearTotal}`
    : ui.pricing.billedMonthly;

  const cta = isFree ? freeLabel : `${ui.pricingPage.choose} ${tier.name}`;

  const bullets = [
    isFree
      ? ui.pricingPage.noCount
      : `${tier.monthlyImages} ${ui.pricingPage.imagesPerMonth}`,
    isFree ? ui.pricingPage.runsOnDevice : ui.pricingPage.runsOnServer,
    ui.pricingPage.fullSize,
  ];

  return (
    <li className={`plan-card${isFree ? " plan-card--free" : ""}`}>
      <div className="plan-card__head">
        <h3>{tier.name}</h3>
      </div>

      <p className="plan-card__price" data-price={amount} data-price-yearly={tier.priceAnnualUsd ?? amount}>
        <span className="plan-card__amount">${amount}</span>
        <span className="plan-card__period">{period}</span>
      </p>

      <p className="plan-card__terms">{terms}</p>
      {annual && saves > 0 ? (
        <p className="plan-card__saves">
          {ui.pricingPage.saves} ${saves} {ui.pricingPage.yearTotal}
        </p>
      ) : null}

      <p className="plan-card__allowance">
        <strong>{isFree ? ui.pricingPage.noCount : tier.monthlyImages}</strong>
        {isFree ? null : ` ${ui.pricingPage.imagesPerMonth}`}
      </p>

      <ul className="plan-card__list">
        {bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>

      {copy?.body ? <p className="plan-card__copy">{renderCopy(copy.body)}</p> : null}

      {isFree ? (
        <a className="btn btn--secondary plan-card__cta" href={freeHref}>
          {cta}
        </a>
      ) : (
        <span className="plan-card__cta plan-card__cta--soon">Coming soon</span>
      )}
    </li>
  );
}

export default PricingPage;
