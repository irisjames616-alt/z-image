import { renderCopy } from "@/lib/copy";
import Link from "next/link";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Closing, Container, Faq, Section, type SectionProps } from "@/components/Layout";
import { PromptTool } from "./PromptTool";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "@/lib/content";

/**
 * /what-is-z-image/ — the definitional guide, in the same family as
 * /guides/how-to-prompt-z-image/: the site's own header and footer, the shared
 * Section rhythm, equal-width Cards for the item galleries, the FAQ, one
 * closing band.
 *
 * The copy asks for one real generation on this page ("The prompt box below is
 * already filled with a working example"), so the section with id "example"
 * renders the site's own generator — the same PromptTool the home page uses,
 * no new tool and no new look.
 *
 * PRD page matrix: Article + FAQPage structured data for the definitional
 * query, with dates taken from the copy (never the build clock).
 */

function sectionProps(section: PageSection): SectionProps {
  return { id: section.id, title: section.title, lead: section.body || undefined };
}

function bodyOf(section: PageSection): React.ReactNode {
  const items = section.items ?? [];
  if (items.length >= 2 && items.length <= 4) {
    // Equal-width Cards: each item is a Card with its own title, and the grid
    // handles the last row (odd counts take the last card full width).
    return (
      <div className="ss-cards" data-columns={items.length === 3 ? "3" : "2"}>
        {items.map((item, index) => (
          <div key={item.title + index} className="ss-card">
            <strong className="ss-card-title">{item.title}</strong>
            <p>{renderCopy(item.body)}</p>
          </div>
        ))}
      </div>
    );
  }
  if (items.length > 0) {
    return (
      <ul className="ss-points" data-columns="1">
        {items.map((item, index) => (
          <li key={item.title + index}>
            <div className="ss-point">
              <strong className="ss-point-title">{item.title}</strong>
              <span>{renderCopy(item.body)}</span>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  return section.body || null;
}

// Bare route paths in the copy ("/z-image-vs-flux/") become real internal links.
function withRouteLinks(value: string): string {
  return value.replace(
    /(^|[\s(])\/(z-image-vs-flux|guides\/how-to-prompt-z-image)\//g,
    (_match, lead: string, route: string) => `${lead}[/${route}/](/${route}/)`,
  );
}

type JsonLd = Record<string, unknown>;

function jsonLdHtml(payload: JsonLd): string {
  return JSON.stringify(payload)
    .replace(/&/g, "\\u0026")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export default function WhatIsPage({ content, config, route }: NativeRouteProps) {
  const page = content as PageContent;
  const t = uiStringsFor(config.language || "en");

  const faqItems = Array.isArray(page.faq) ? page.faq : [];

  // The route's lastModified in site-config.json — the copy's own date —
  // never the build clock.
  const modified =
    route.lastModified ??
    (typeof page.schema?.dateModified === "string" ? page.schema.dateModified : undefined);

  const articleLd: JsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.h1,
    description: page.description ?? page.heroText,
    ...(modified ? { dateModified: modified } : {}),
    mainEntityOfPage: "/what-is-z-image/",
    publisher: { "@type": "Organization", name: "Z Image" },
  };

  const faqLd: JsonLd | null =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }
      : null;

  return (
    <>
      <SiteHeader config={config} content={page} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(articleLd) }}
      />
      {faqLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(faqLd) }}
        />
      ) : null}

      <main id="main" className="ss-page">
        <Container>
          <header className="ss-head">
            {page.eyebrow ? <p className="ss-eyebrow">{renderCopy(page.eyebrow)}</p> : null}
            <h1 id="page-title">{renderCopy(page.h1)}</h1>
            {page.heroText ? <p className="lead">{renderCopy(page.heroText)}</p> : null}
            {page.ctas && page.ctas.length > 0 ? (
              <div className="ss-ctas">
                {page.ctas.map((cta) => (
                  <Link
                    key={cta.href + cta.label}
                    href={cta.href}
                    className={cta.primary ? "ss-btn ss-btn--primary" : "ss-btn ss-btn--quiet"}
                  >
                    {cta.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </header>

          {page.sections.map((section) => (
            <Section key={section.id ?? section.title} {...sectionProps(section)}>
              {/* The copy's live example: the site's own generator, filled
                  with the working example the section describes. */}
              {section.id === "example" ? (
                <div className="ss-demo" data-product-demo="public-sample">
                  <p className="ss-demo__lede">
                    {renderCopy(withRouteLinks(section.body))}
                  </p>
                  <PromptTool t={t} />
                </div>
              ) : null}

              {section.id === "example" ? null : bodyOf(section)}
            </Section>
          ))}

          {page.relatedLink ? (
            <Section
              id={page.relatedLink.id ?? "related"}
              title={page.relatedLink.title}
              lead={page.relatedLink.body || undefined}
            />
          ) : null}

          {faqItems.length > 0 ? (
            <Section id="faq" title="Questions">
              <Faq
                items={faqItems.map((entry) => ({
                  question: entry.question,
                  answer: renderCopy(withRouteLinks(entry.answer)),
                }))}
              />
            </Section>
          ) : null}

          <Closing
            title="Ready to see it?"
            line="The generator is one click away, and the prompt the worked example uses is already in it."
            action={
              <Link href="/" className="ss-btn ss-btn--primary">
                Open the generator
              </Link>
            }
          />
        </Container>
      </main>

      <SiteFooter config={config} />
    </>
  );
}
