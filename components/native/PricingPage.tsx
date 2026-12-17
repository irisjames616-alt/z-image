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
  offerIdFor,
  getTiers,
} from "@/lib/pricing";
import type { Tier, Billing } from "@/lib/pricing";

/* ── helpers ──────────────────────────────────────────────────────────── */

const tierById = (id: string) => getTiers().find((t) => t.id === id);

/** The plan a visitor pays for first: the entry offer's own tier. */
const leadTier = (): Tier | null =>
  tierById(ENTRY_OFFER.tierId) ??
  getTiers().find((t) => t.id !== "free" && !t.pack) ??
  null;

/** Every paid tier's own checkout href for one billing cycle. */
const checkoutFor = (tier: Tier, billing: Billing) => checkoutHref(tier.id, billing);

/* ── page ─────────────────────────────────────────────────────────────── */

export function PricingPage({ content }: NativeRouteProps) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const asBilling = (): Billing => (billing === "yearly" ? "annual" : "monthly");

  // price_view fires once when pricing is rendered — the moment a buyer sees a
  // price. Never re-fires on a billing switch or state change.
  const priceViewed = useRef(false);
  if (typeof window !== "undefined" && !priceViewed.current) {
    priceViewed.current = true;
    track("price_view", { path: "/pricing/", props: { billing } });
  }

  const tiers = getTiers();
  const lead = leadTier();
  const leadOfferId = lead
    ? offerIdFor(lead, asBilling())
    : null;

  return (
    <>
      <SiteHeader config={siteConfig} content={content} />
      <main id="main">
        {/* First screen: the entry offer, the price today, the one path in. */}
        <section className="price-hero" aria-labelledby="pricing-title">
          <Container>
            <div className="price-hero__inner">
              <div className="price-hero__copy">
                <h1 id="pricing-title">{renderCopy(content.h1)}</h1>
                <p className="price-hero__lede">
                  {renderCopy(content.heroText)}
                </p>
              </div>

              <div className="price-hero__card price-card price-card--lead">
                <div className="price-card__head">
                  <span className="price-card__tier">{lead?.name}</span>
                  {lead?.featured ? (
                    <span className="price-card__badge">Most popular</span>
                  ) : null}
                </div>

                <div className="price-card__price">
                  <span className="price-card__amount">
                    {lead
                      ? formatUsd(
                          billing === "yearly"
                            ? lead.annualPerMonthUsd ?? lead.priceMonthlyUsd
                            : lead.introUsd ?? lead.priceMonthlyUsd
                        )
                      : "$0"}
                  </span>
                  <span className="price-card__cycle">/mo</span>
                </div>

                {billing === "monthly" &&
                lead &&
                lead.introUsd != null &&
                lead.introUsd < lead.priceMonthlyUsd ? (
                  <p className="price-card__intro">
                    {formatUsd(lead.introUsd)} first month, then{" "}
                    {formatUsd(lead.priceMonthlyUsd)}/month. Intro offer for
                    new customers.
                  </p>
                ) : null}

                <p className="price-card__terms">
                  {lead
                    ? lead.pack
                      ? `${formatUsd(lead.priceMonthlyUsd)} one-time · ${lead.packImages} generations that never expire`
                      : `${formatUsd(lead.priceMonthlyUsd)}/month · ${lead.imagesPerMonth} images a month`
                    : "Runs free in your browser."}
                </p>

                {lead && leadOfferId ? (
                  <a
                    className="btn btn--primary price-card__cta"
                    href={checkoutFor(lead, asBilling())}
                    data-shipsite-checkout=""
                    data-product={lead.id}
                    data-shipsite-cta=""
                    data-shipsite-moment="page"
                    data-shipsite-offer={leadOfferId}
                  >
                    {renderCopy(lead.cta)}
                  </a>
                ) : null}
              </div>
            </div>
          </Container>
        </section>

        {/* Billing switch: both sets of tiers stay in the HTML; the switch
            only changes which set is visible. */}
        <section className="price-billing" aria-label="Billing period">
          <Container>
            <div
              className="billing-switch"
              role="group"
              aria-label="Billing period"
            >
              <button
                type="button"
                className={`billing-switch__opt${billing === "monthly" ? " is-active" : ""}`}
                aria-pressed={billing === "monthly"}
                onClick={() => setBilling("monthly")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`billing-switch__opt${billing === "yearly" ? " is-active" : ""}`}
                aria-pressed={billing === "yearly"}
                onClick={() => setBilling("yearly")}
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
              const offerId = offerIdFor(
                tier,
                asBilling()
              );
              const isLead = lead?.id === tier.id;
              const yearly = billing === "yearly";
              const amount = yearly
                ? tier.annualPerMonthUsd ?? tier.priceMonthlyUsd
                : tier.introUsd ?? tier.priceMonthlyUsd;
              return (
                <li
                  key={tier.id}
                  className={`price-card${isLead ? " price-card--lead" : ""}${tier.featured ? " price-card--badge" : ""}`}
                  data-tier={tier.id}
                >
                  <div className="price-card__head">
                    <span className="price-card__tier">{tier.name}</span>
                    {tier.featured ? (
                      <span className="price-card__badge">Most popular</span>
                    ) : null}
                  </div>

                  <div className="price-card__price">
                    <span className="price-card__amount">{formatUsd(amount)}</span>
                    <span className="price-card__cycle">/mo</span>
                  </div>

                  {!yearly &&
                  tier.introUsd != null &&
                  tier.introUsd < tier.priceMonthlyUsd ? (
                    <p className="price-card__intro">
                      First month, then {formatUsd(tier.priceMonthlyUsd)}/month.
                    </p>
                  ) : null}

                  <p className="price-card__terms">
                    {tier.pack
                      ? `${formatUsd(tier.priceMonthlyUsd)} one-time · ${tier.packImages} generations, never expire`
                      : yearly && tier.priceAnnualUsd != null
                        ? `Billed ${formatUsd(tier.priceAnnualUsd)} a year · ${tier.imagesPerMonth} images a month`
                        : `${formatUsd(tier.priceMonthlyUsd)}/month · ${tier.imagesPerMonth} images a month`}
                  </p>

                  <Points
                    items={tier.features.map((f) => ({ text: f }))}
                    className="price-card__points"
                  />

                  <a
                    className={`btn ${isLead ? "btn--primary" : "btn--secondary"} price-card__cta`}
                    href={checkoutFor(tier, asBilling())}
                    data-shipsite-checkout=""
                    data-product={tier.id}
                    data-shipsite-cta=""
                    data-shipsite-moment="page"
                    data-shipsite-offer={offerId || undefined}
                  >
                    {renderCopy(tier.cta)}
                  </a>
                </li>
              );
            })}
          </ul>
        </Section>

        {/* One comparison table: every tier's numbers side by side. */}
        <Section id="compare" title={renderCopy(content.sections[1]?.title ?? "What each plan adds")}>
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
                    `${formatUsd(ENTRY_OFFER.price)} first month, then $9.90 a month`,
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
            Checked <time dateTime="2026-12-17">2026-12-17</time>. Plan
            comparison; every row is what checkout charges.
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
