"use client";

import { useState } from "react";
import Link from "next/link";
import siteConfig from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Point } from "@/components/Layout";
import { OfferCard, PaywallMoments } from "@/components/Paywall";
import { Faq } from "./Faq";
import type { FaqItem } from "./Faq";

/* The pricing contract is the site's only source of numbers. lib/site-config.json carries the
   contract's tiers, its entry offer and the price a buyer is charged; nothing below types a
   price, an image count or a period the contract does not state. */
type Raw = {
  tiers?: unknown[];
  entryOffer?: Record<string, string | null> | null;
};

const pricingContract = siteConfig as unknown as Raw;

const formatUsd = (n: number): string => `$${n.toFixed(2)}`;

const priceOf = (p: unknown): number => {
  const raw = p as { usd?: number } | null;
  return typeof raw?.usd === "number" ? raw.usd : 0;
};

const periodOf = (p: unknown): "monthly" | "yearly" | "once" => {
  const raw = p as { period?: string } | null;
  return raw?.period === "yearly" || raw?.period === "once" ? raw.period : "monthly";
};

type Plan = {
  id: string;
  name: string;
  blurb: string;
  monthlyPrice: number;
  annualPrice: number;
  monthlyImages: number;
  extras: string[];
  cta: string;
  period: "monthly" | "yearly" | "once";
};

const PLANS: Plan[] = ((pricingContract.tiers ?? []) as Record<string, unknown>[])
  .map((tier) => {
    const id = String(tier.id ?? "free");
    const monthly = (tier.price ?? tier.monthly ?? null) as Record<string, unknown> | null;
    const yearly = (tier.yearly ?? tier.annual ?? null) as Record<string, unknown> | null;
    return {
      id,
      name: String(tier.name ?? id),
      blurb: String(tier.blurb ?? ""),
      monthlyPrice: priceOf(monthly),
      annualPrice: priceOf(yearly),
      monthlyImages: Number(tier.monthlyImages ?? 0),
      extras: Array.isArray(tier.extras) ? tier.extras.map((x) => String(x)) : [],
      cta: String(tier.cta ?? (id === "free" ? "Start generating" : "Buy this plan")),
      period: periodOf(monthly),
    };
  });

const ENTRY = pricingContract.entryOffer ?? {};
const ENTRY_TIER_ID = String(ENTRY.tierId ?? "standard");
const ENTRY_TIER = PLANS.find((p) => p.id === ENTRY_TIER_ID);
const ENTRY_PRICE = ENTRY_TIER ? priceOf(ENTRY.price) : 0;
const ENTRY_BUTTON = String(ENTRY.button ?? "");
const ENTRY_TERMS = String(ENTRY.terms ?? "");
const ENTRY_BULLETS = Array.isArray(ENTRY.bullets) ? ENTRY.bullets.map((b) => String(b)) : [];
const ENTRY_ID = String(ENTRY.id ?? "intro_standard");

const CHECKOUT = (id: string, period?: "monthly" | "yearly") =>
  period ? `/api/pay/checkout?plan=${id}&period=${period}` : `/api/pay/checkout?plan=${id}`;

type BillingPlan = "monthly" | "yearly";

function cardPrice(plan: Plan, period: BillingPlan): { figure: number; period: "monthly" | "yearly" | "once"; note: string } {
  if (plan.period === "once") return { figure: plan.monthlyPrice, period: "once", note: "One-time, never expires." };
  if (period === "yearly" && plan.annualPrice) {
    const perMonth = plan.annualPrice / 12;
    return { figure: perMonth, period: "monthly", note: `${formatUsd(plan.annualPrice)} a year, billed once.` };
  }
  return { figure: plan.monthlyPrice, period: "monthly", note: plan.id === ENTRY_TIER_ID && ENTRY_TERMS ? ENTRY_TERMS : "Billed monthly, cancel anytime." };
}

function priceLabel(period: "monthly" | "yearly" | "once"): string {
  if (period === "once") return "";
  return period === "monthly" ? "/mo" : "/yr";
}

export default function PricingPage() {
  const [billing, setBilling] = useState<BillingPlan>("monthly");
  const entry = ENTRY_TIER;
  const entryCard = entry ? cardPrice(entry, billing) : null;
  const regularMonthly = entry ? priceOf(entry.monthlyPrice) : 0;
  const entryFigure = entryCard ? entryCard.figure : 0;
  const showIntro = Boolean(entry && entry.id === ENTRY_TIER_ID && ENTRY_PRICE > 0 && entryCard);

  return (
    <>
      <SiteHeader />
      <SiteEvents />
      <main id="main" className="pricing-page">
        <section className="band pricing-hero">
          <div className="container">
            <h1>{siteConfig.pricing.h1}</h1>
            <p className="lede">{siteConfig.pricing.heroText}</p>
            <div className="cta-row">
              {siteConfig.pricing.ctas.map((cta: { label: string; href: string; action?: string; primary?: boolean }, i: number) => {
                const primary = i === 0;
                const plan = cta.action === "checkout" ? PLANS.find((p) => p.id === cta.href.replace("/api/pay/checkout?plan=", "").split("&")[0]) : undefined;
                const href = plan ? CHECKOUT(plan.id, plan.period === "once" ? undefined : "monthly") : cta.href;
                return primary ? (
                  <Link key={cta.label} href={href} className="btn btn-primary">{cta.label}</Link>
                ) : (
                  <a key={cta.label} href={href} className="btn btn-secondary" data-shipsite-checkout data-product={plan?.id ?? ""} data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={ENTRY_ID}>{cta.label}</a>
                );
              })}
            </div>
            <div className="billing-toggle" role="group" aria-label="Billing period">
              <button type="button" className={`toggle-btn${billing === "monthly" ? " is-on" : ""}`} aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>Monthly</button>
              <button type="button" className={`toggle-btn${billing === "yearly" ? " is-on" : ""}`} aria-pressed={billing === "yearly"} onClick={() => setBilling("yearly")}>Yearly</button>
            </div>
          </div>
        </section>

        <section className="band plans-band" aria-label="Plans">
          <div className="container">
            <div className="plans-grid">
              {PLANS.map((plan) => {
                const isEntry = plan.id === ENTRY_TIER_ID;
                const card = cardPrice(plan, billing);
                const checkout = plan.id === "free" ? "#tool" : CHECKOUT(plan.id, plan.period === "once" ? undefined : billing);
                const entryLead = showIntro && isEntry;
                return (
                  <article key={plan.id} className={`plan-card${isEntry ? " plan-featured" : ""}`}>
                    <h2 className="plan-name">{plan.name}</h2>
                    <p className="plan-blurb">{plan.blurb}</p>
                    <div className="plan-price">
                      <span className="plan-amount">
                        {entryLead ? <span className="plan-strike">{formatUsd(regularMonthly)}</span> : null}
                        {formatUsd(entryLead ? ENTRY_PRICE : card.figure)}
                        <span className="plan-period">{priceLabel(card.period)}</span>
                      </span>
                    </div>
                    <p className="plan-note">{entryLead ? ENTRY_TERMS : card.note}</p>
                    <p className="plan-allowance">{plan.monthlyImages > 0 ? `${plan.monthlyImages} images a month` : plan.period === "once" ? "One-time pack" : "Runs on your device"}</p>
                    {plan.extras.length > 0 && (
                      <ul className="plan-extras">
                        {plan.extras.map((extra) => <li key={extra}>{extra}</li>)}
                      </ul>
                    )}
                    {plan.id === "free" ? (
                      <Link href="#tool" className="btn btn-secondary plan-cta">{plan.cta}</Link>
                    ) : (
                      <a href={checkout} className={`btn ${isEntry ? "btn-primary" : "btn-secondary"} plan-cta`} data-shipsite-checkout data-product={plan.id} data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={ENTRY_ID}>{plan.cta}</a>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <PaywallMoments>
          {showIntro && entry && (
            <section className="band" aria-label="Intro offer">
              <div className="container">
                <OfferCard
                  variant="result"
                  title={String(ENTRY.title ?? "")}
                  bullets={ENTRY_BULLETS}
                  offer={{ id: ENTRY_ID, tierId: ENTRY_TIER_ID, button: ENTRY_BUTTON, terms: ENTRY_TERMS, href: CHECKOUT(ENTRY_TIER_ID) }}
                  experiment={{ id: "pricing-entry", variant: "control" }}
                />
              </div>
            </section>
          )}
        </PaywallMoments>

        {siteConfig.pricing.sections.map((section: { id: string; title: string; body?: string; table?: { caption: string; columns: string[]; rows: { cells: string[] }[] }; items?: { title: string; body: string }[] }, i: number) => (
          <Section key={section.id} id={section.id} title={section.title} tone={i % 2 ? "tint" : "paper"}>
            {section.body && <p className="section-body">{section.body}</p>}
            {section.items && (
              <ul className="section-points">
                {section.items.map((item) => (
                  <Point key={item.title} title={item.title}>{item.body}</Point>
                ))}
              </ul>
            )}
            {section.table && (
              <div className="ss-scroll">
                <table className="data-table">
                  <caption>{section.table.caption}</caption>
                  <thead>
                    <tr>{section.table.columns.map((col) => <th key={col} scope="col">{col}</th>)}</tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row) => (
                      <tr key={row.cells.join("|")}>{row.cells.map((cell, ci) => ci === 0 ? <th key={ci} scope="row">{cell}</th> : <td key={ci}>{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        ))}

        <Section id="faq" title="Questions" tone="paper">
          <Faq items={(siteConfig.pricing.faq ?? []) as FaqItem[]} />
        </Section>

        <Section id="closing" title={siteConfig.pricing.closing?.title} tone="tint">
          <p className="section-body">{siteConfig.pricing.closing?.body}</p>
          <div className="cta-row">
            <Link href="#tool" className="btn btn-primary">{siteConfig.pricing.closing?.cta ?? "Start generating"}</Link>
          </div>
        </Section>
      </main>
      <SiteFooter />
    </>
  );
}
