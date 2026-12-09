import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Container, Section } from "@/components/Layout";
import { Faq } from "./Faq";
import type { NativeRouteProps } from "./registry";

type PlanTier = "free" | "starter" | "pro";

const TIER_ORDER: PlanTier[] = ["free", "starter", "pro"];

function TierCard({
  id,
  name,
  tagline,
  price,
  period,
  billing,
  features,
  cta,
  href,
  highlight,
}: {
  id: PlanTier;
  name: string;
  tagline: string;
  price: number;
  period: string;
  billing: string;
  features: readonly string[];
  cta: string;
  href: string;
  highlight?: boolean;
}) {
  /* This site launches free first, so no tier has a checkout: a paid plan stays
     as information with one action, and nothing on this page buys anything yet. */
  const isPaid = id !== "free";
  void id;
  const link = href;
  return (
    <article
      className={`plan-card${highlight ? " plan-card--highlight" : ""}`}
      data-plan={id}
    >
      <header className="plan-card__head">
        <h3>{name}</h3>
        <p className="plan-card__tagline">{tagline}</p>
      </header>
      <div className="plan-card__price">
        <span className="plan-card__amount">${price}</span>
        <span className="plan-card__period">{period}</span>
      </div>
      <p className="plan-card__billing">{billing}</p>
      <ul className="plan-card__features">
        {features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {isPaid ? (
        /* No checkout yet: the paid plans are information until the payment
           platform is connected, and a paid plan stays on the page as
           "Coming soon" with nothing to buy today. */
        <a className="btn btn--secondary plan-card__cta" href={link} aria-disabled="true">
          {cta}
        </a>
      ) : (
        <a className="btn btn--secondary plan-card__cta" href={link}>
          {cta}
        </a>
      )}
    </article>
  );
}

export default function PricingPage({ route, content, config }: NativeRouteProps) {
  const contract = config.pricingContract;

  return (
    <>
      <SiteHeader config={config} content={content} />
      <main id="main">
        {/* Page hero */}
        <section className="page-hero" aria-labelledby="pricing-title">
          <Container>
            <h1 id="pricing-title">{content.h1}</h1>
            <p className="page-hero__lede">{content.heroText}</p>
            {content.ctas?.length ? (
              <div className="page-hero__actions">
                {content.ctas.map((cta) => (
                  <a
                    key={cta.label}
                    className={`btn ${cta.style === "primary" ? "btn--primary" : "btn--secondary"}`}
                    href={cta.href}
                  >
                    {cta.label}
                  </a>
                ))}
              </div>
            ) : null}
          </Container>
        </section>

        {/* Tier cards */}
        <Section id="plans" title="Choose a plan">
          <div className="plan-grid">
            {TIER_ORDER.map((tier) => {
              const entry = contract.tiers[tier];
              if (!entry) return null;
              return (
                <TierCard
                  key={tier}
                  id={tier}
                  name={entry.name}
                  tagline={entry.tagline}
                  price={entry.priceUsd}
                  period={entry.period}
                  billing={entry.billing}
                  features={entry.features}
                  cta={tier === "free" ? "Start free" : `Get ${entry.name}`}
                  href={tier === "free" ? "/" : "/pricing/"}
                  highlight={tier === "starter"}
                />
              );
            })}
          </div>
        </Section>

        {/* Comparison table */}
        <Section id="compare" title="What each plan includes">
          <div className="compare-wrap">
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col">Feature</th>
                  <th scope="col">Free</th>
                  <th scope="col">Starter</th>
                  <th scope="col">Pro</th>
                </tr>
              </thead>
              <tbody>
                {contract.tiers.free.features.map((feature, i) => (
                  <tr key={feature}>
                    <th scope="row">{feature}</th>
                    <td>{contract.tiers.free.features[i] ? "✓" : "—"}</td>
                    <td>{contract.tiers.starter.features[i] ? "✓" : "—"}</td>
                    <td>{contract.tiers.pro.features[i] ? "✓" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* FAQ */}
        <Faq items={content.faq} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
