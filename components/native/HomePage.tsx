import { Container, Section, Closing } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { renderCopy } from "@/lib/copy";
import { uiStringsFor } from "@/lib/ui-strings";
import { Faq } from "./Faq";
import { PromptTool } from "./PromptTool";
import type { NativeRouteProps } from "./types";

/* The home page: the tool dominates the first screen, and everything below it
   either shows what the tool makes or answers a question about it. The FAQ is
   the last content block (an anchor on every screen, and the depth lives
   there), and the page ends back at the tool: the closing action links to
   #tool, never away from it. */
export default function HomePage({ route, content }: NativeRouteProps) {
  const [hero, ...rest] = content.sections;
  const ui = uiStringsFor("en");
  const eyebrow = content.eyebrow;

  return (
    <>
      <SiteHeader config={siteConfig} content={content} />
      <main id="main">
        {/* Hero + tool on the first screen: headline, one sentence, tool */}
        <section className="hero-tool" aria-label={content.h1}>
          <Container>
            <div className="hero-tool__copy">
              {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
              <h1 id="hero-home-title">{content.h1}</h1>
              <p className="lede">{renderCopy(content.heroText)}</p>
              {(content.ctas ?? []).length ? (
                <p className="page-hero__actions">
                  {content.ctas.map((cta) => (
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
            </div>
            <div className="hero-tool__tool" id="tool">
              <PromptTool t={ui} />
            </div>
          </Container>
        </section>

        {/* Everything below the fold: what the tool produces, then how it
            compares. sections[0] is this page's own hero copy (h1, lede,
            CTAs), already rendered above — never a second time. */}
        {rest.map((section) => (
          <Section
            key={section.id}
            id={section.id}
            title={renderCopy(section.title)}
            lead={renderCopy(section.body ?? "")}
          >
            {section.items ? (
              <div className="z-proof">
                {section.items.map((item) => (
                  <div key={item.title} className="z-proof__item">
                    <h3 className="z-proof__t">{renderCopy(item.title)}</h3>
                    <p>{renderCopy(item.body)}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </Section>
        ))}

        {/* The FAQ is late in the page — the questions a visitor is left with
            after reading — and carries the page's depth. */}
        {/* The page ends where the visitor's job ends: back at the tool. */}
        <Closing
          title="Generate your first image"
          line="Free, no watermark, no sign-in."
          action={
            <a className="btn btn--primary" href="#tool">
              {ui.tool.ready}
            </a>
          }
        />
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}
