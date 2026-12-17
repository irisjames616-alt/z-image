"use client";

import { useRef, useState } from "react";

import { Container, Points, Section } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Faq } from "./Faq";
import { renderCopy } from "@/lib/copy";
import { track } from "@/lib/shipsite-events";
import type { NativeRouteProps } from "./registry";
import { siteConfig } from "@/lib/site-config";
import {
  ENTRY_OFFER,
  checkoutHref,
  formatUsd,
  getTiers,
  offerIdFor,
} from "@/lib/pricing";
import type { Tier, Billing } from "@/lib/pricing";

/* ── helpers ──────────────────────────────────────────────────────────── */

const tierById = (id: string) => getTiers().find((t) => t.id === id);

/** The plan a visitor pays for first: the entry offer's own tier. */
const leadTier = (): Tier | null =>
  tierById(ENTRY_OFFER.tierId) ??
  getTiers().find((t) => t.id !== "free" && !t.pack) ??
  null;

/** A one-time cloud pack has no monthly/annual choice. */
const hasPeriod = (t: Tier) => !t.pack;

/* ── page ─────────────────────────────────────────────────────────────── */

export function PricingPage({ content }: NativeRouteProps) {
  const [billing, setBilling] = useState<Billing>("monthly");
  const yearly = billing === "annual";

  // price_view fires once when pricing is rendered — the moment a buyer sees a
  // price. Never re-fires on a billing switch or state change.
  const priceViewed = useRef(false);
  if (typeof window !== "undefined" && !priceViewed.current) {
    priceViewed.current = true;
    track("price_view", { billing }, { path: "/pricing/" });
  }

  const tiers = getTiers();
  const lead = leadTier();

  /** The big number on a card: the intro price first, the annual plan per month. */
  const cardAmount = (t: Tier) =>
    yearly && t.priceAnnualUsd != null && t.annualPerMonthUsd != null
      ? t.annualPerMonthUsd
      : !yearly && t.introUsd != null
        ? t.introUsd
        : t.priceMonthlyUsd;

  return (
    <>
      <SiteHeader config={siteConfig} content={content} />
      <main id="main">
        {/* First screen: the free browser tool is the way in, the entry
            offer beside it. A paid tier's CTA is that tier's own checkout. */}
        <section className="price-hero" aria-labelledby="pricing-title">
          <Container>
            <div className="price-hero__inner">
              <div className="price-hero__copy">
                <h1 id="pricing-title">{renderCopy(content.h1)}</h1>
                <p className="price-hero__lede">
                  {renderCopy(content.heroText)}
                </p>
                <p className="price-hero__free">
                  The browser tool is free — no sign-up, no count.
                </p>
              </div>

              {lead ? (
                <div
                  className="price-card price-card--lead"
                  data-shipsite-paywall="pricing"
                >
                  <div className="price-card__head">
                    <span className="price-card__tier">{lead.name}</span>
                    {lead.featured ? (
                      <span className="price-card__badge">Most popular</span>
                    ) : null}
                  </div>

                  <div className="price-card__price">
                    <span className="price-card__amount">
                      {formatUsd(ENTRY_OFFER.price)}
                    </span>
                    <span className="price-card__cycle">first month</span>
                  </div>

                  <p className="price-card__intro">
                    Then {formatUsd(ENTRY_OFFER.regular)}/month for{" "}
                    {lead.imagesPerMonth ?? 0} images.
                  </p>

                  <p className="price-card__terms">{ENTRY_OFFER.terms}</p>

                  <a
                    className="btn btn--primary price-card__cta"
                    href={ENTRY_OFFER.href}
                    data-shipsite-checkout
                    data-product={ENTRY_OFFER.tierId}
                    data-shipsite-cta
                    data-shipsite-moment="page"
                    data-shipsite-offer={ENTRY_OFFER.id}
                  >
                    {ENTRY_OFFER.button}
                  </a>
                  <p className="price-card__terms">
                    Intro offer for new customers. Cancel anytime from your
                    account.
                  </p>
                </div>
              ) : null}
            </div>
          </Container>
        </section>

        {/* Billing switch: both sets of tiers stay in the HTML; the switch
            only changes which set is visible. The pack has no period. */}
        <section className="price-billing" aria-label="Billing period">
          <Container>
            <div
              className="billing-switch"
              role="group"
              aria-label="Billing period"
              data-state={yearly ? "annual" : "monthly"}
            >
              <button
                type="button"
                className={`billing-switch__opt${!yearly ? " is-active" : ""}`}
                aria-pressed={!yearly}
                onClick={() => setBilling("monthly")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`billing-switch__opt${yearly ? " is-active" : ""}`}
                aria-pressed={yearly}
                onClick={() => setBilling("annual")}
              >
                Yearly
              </button>
            </div>
          </Container>
        </section>

        {/* All tiers side by side: name, price, what it includes, one CTA. */}
        <Section id="plans" title={renderCopy(content.sections[0]?.title ?? "Plans")}>
          <ul className="price-tiers__grid">
            {tiers.map((tier) => {
              const isFree = tier.id === "free";
              const amount = cardAmount(tier);

              return (
                <li
                  key={tier.id}
                  className={`price-card${tier.id === lead?.id ? " price-card--lead" : ""}${tier.featured ? " price-card--badge" : ""}`}
                  data-tier={tier.id}
                >
                  <div className="price-card__head">
                    <span className="price-card__tier">{tier.name}</span>
                    {tier.featured ? (
                      <span className="price-card__badge">Most popular</span>
                    ) : null}
                  </div>

                  <div className="price-card__price">
                    <span className="price-card__amount">
                      {tier.pack ? formatUsd(tier.priceMonthlyUsd) : formatUsd(amount)}
                    </span>
                    <span className="price-card__cycle">
                      {tier.pack ? " one-time" : "/mo"}
                    </span>
                  </div>

                  {!yearly && !tier.pack && tier.introUsd != null ? (
                    <p className="price-card__intro">
                      First month {formatUsd(tier.introUsd)}, then{" "}
                      {formatUsd(tier.priceMonthlyUsd)}/month.
                    </p>
                  ) : null}

                  {yearly && !tier.pack && tier.priceAnnualUsd != null ? (
                    <p className="price-card__intro">
                      Billed {formatUsd(tier.priceAnnualUsd)} a year.
                    </p>
                  ) : null}

                  <p className="price-card__terms">
                    {tier.pack
                      ? `${tier.packImages} generations, never expire`
                      : tier.unlimited
                        ? "No monthly image count"
                        : `${tier.monthlyImages ?? 0} images a month`}
                  </p>

                  <Points
                    items={tier.features.map((f) => ({ text: f }))}
                    className="price-card__points"
                  />

                  {isFree ? (
                    <a className="btn btn--secondary price-card__cta" href="/">
                      Use the free tool
                    </a>
                  ) : (
                    <a
                      className="btn btn--primary price-card__cta"
                      href={checkoutHref(tier.id, hasPeriod(tier) ? billing : "monthly")}
                      data-shipsite-checkout
                      data-product={tier.id}
                      data-shipsite-cta
                      data-shipsite-moment="page"
                      data-shipsite-offer={offerIdFor(tier, billing)}
                    >
                      {tier.cta || `Choose ${tier.name}`}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>

        {/* One comparison table: every tier's numbers side by side. */}
        <Section id="comparison" title={renderCopy(content.sections[1]?.title ?? "What each plan adds")}>
          <div className="ss-scroll">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Plan</th>
                  <th scope="col">Price</th>
                  <th scope="col">Generations</th>
                  <th scope="col">Billing</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Free", "$0", "No cloud generations", "Runs on your device"],
                  [
                    "Standard",
                    `${formatUsd(ENTRY_OFFER.price)} first month, then ${formatUsd(ENTRY_OFFER.regular)} a month`,
                    "110 a month",
                    "Monthly",
                  ],
                  ["Standard (yearly)", "$99 a year", "110 a month", "Yearly"],
                  ["Pro", "$39 a month", "480 a month", "Monthly"],
                  ["Pro (yearly)", "$390 a year", "480 a month", "Yearly"],
                  ["Cloud pack", "$19 once", "200, never expire", "One-time"],
                ].map((row) => (
                  <tr key={row[0]}>
                    <th scope="row">{row[0]}</th>
                    <td>{row[1]}</td>
                    <td>{row[2]}</td>
                    <td>{row[3]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="compare-note">
            Prices and plan limits from the pricing contract, last checked{" "}
            <time dateTime="2026-12-17">2026-12-17</time>. Paid cloud plans
            open soon; nothing is for sale today.
          </p>
        </Section>

        {/* FAQ: the questions a buyer asks before paying. */}
        <Section id="faq" title={renderCopy(content.sections[2]?.title ?? "Billing questions")}>
          <Faq items={content.faq} id="pricing-faq" />
        </Section>
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default PricingPage;
