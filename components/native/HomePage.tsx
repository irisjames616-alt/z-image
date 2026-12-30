"use client";
import { renderCopy } from "@/lib/copy";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Container, Section, Closing } from "@/components/Layout";
import { PromptTool } from "./PromptTool";
import { Faq } from "./Faq";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function HomePage({ route, content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");

  return (
    <>
      <SiteHeader config={config} content={content} />
      <main id="main">
        {/* Hero + tool on the first screen: headline, one sentence, tool */}
        {/* The section takes a name of its own: labelling it with the H1 gave
            it the same accessible name as the page's main landmark. */}
        <section className="hero-tool" aria-label={content.h1}>
          {/* keep the heading visible */}
          <Container>
            <div className="hero-tool__grid">
              <div className="hero-tool__copy">
                {/* The content's "hero" Section below carries the same title id,
                    so the title keeps a page-unique one here. */}
                <h1 id="hero-home-title">{content.h1}</h1>
                <p className="hero-tool__lede">{renderCopy(content.heroText)}</p>
                <PromptTool t={t} />
              </div>
            </div>
          </Container>
        </section>

        {/* Proof: what the tool actually produces */}
        {content.sections.map((section) => {
          const lead = section.body ? renderCopy(section.body) : undefined;
          const sectionHasLink = Boolean(lead && /\[[^\]]+\]\(\/pricing\/\)/.test(section.body));
          return (
          <Section
            key={section.id}
            id={section.id}
            title={renderCopy(section.title)}
            lead={sectionHasLink ? renderSectionLead(section, lead!) : lead}
          >
            {section.items ? (
              <ul className="feature-list">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}</strong>
                    <span>{renderCopy(item.body)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}

        <Faq items={content.faq} />

        <Closing
          title="Add a prompt first"
          line="Free, no watermark, no sign-in."
          action={
            <a className="btn btn--primary" href="#tool">
              Generate an image
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
