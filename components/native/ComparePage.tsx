import { Container, Section } from "@/components/Layout";
import { renderCopy } from "@/lib/copy";
import type { PageContent } from "@/lib/content";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import content from "@/content/z-image-vs-flux.json";
import { Faq } from "./Faq";
import type { NativeRouteProps } from "./registry";

type SectionCopy = {
  id: string;
  title: string;
  body?: string;
  items?: readonly { title: string; body: string }[];
};

/**
 * The Z-Image vs Flux comparison page. Every word here is the approved copy in
 * content/z-image-vs-flux.json, rendered through the site's own sections: one
 * Section per copy section, the item lists as points, the FAQ through the
 * shared Faq block, and the hero CTAs in the lede exactly as written.
 */
export default function ComparePage({ route, content: pageContent }: NativeRouteProps) {
  const sections = (pageContent.sections ?? []) as unknown as SectionCopy[];
  const faq = (pageContent.faq ?? []) as readonly { question: string; answer: string }[];

  return (
    <>
      <SiteHeader config={siteConfig} content={pageContent} />
      <main id="main">
        <section className="page-hero" aria-labelledby="compare-title">
          <Container>
            <h1 id="compare-title">{pageContent.h1}</h1>
            <p className="page-hero__lede">{renderCopy(pageContent.heroText)}</p>
            {(pageContent.ctas ?? []).length ? (
              <p className="page-hero__actions">
                {(pageContent.ctas ?? []).map((cta) => (
                  <a
                    key={cta.href}
                    className={`btn ${cta.primary ? "btn--primary" : "btn--secondary"}`}
                    href={cta.href}
                  >
                    {cta.label}
                  </a>
                ))}
              </p>
            ) : null}
          </Container>
        </section>

        {sections.map((section) => (
          <Section
            key={section.id}
            id={section.id}
            title={renderCopy(section.title)}
            lead={renderCopy(section.body ?? "")}
          >
            {section.items?.length ? (
              <ul className="ss-points">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <div className="ss-point">
                      <strong className="ss-point-title">{renderCopy(item.title)}</strong>
                      <span>{renderCopy(item.body)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}

        {/* The copy's own "faq" section above carries this block's id, so the
            FAQ heading keeps a page-unique one. */}
        {faq.length ? (
          <Section id="faq-questions" title="Questions">
            <Faq items={faq} />
          </Section>
        ) : null}

        {/* A related-page link written into this page's own copy */}
        {pageContent.relatedLink ? (
          <Container>
            <div className="ss-block prose">
              <h2 id={`${pageContent.relatedLink.id ?? "related"}-title`}>
                {pageContent.relatedLink.title}
              </h2>
              <div>{renderCopy(pageContent.relatedLink.body)}</div>
            </div>
          </Container>
        ) : null}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
