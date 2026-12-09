import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Container, Section } from "@/components/Layout";
import { Faq } from "./Faq";
import type { NativeRouteProps } from "./registry";

function LegalBody({ sections }: { sections: { id: string; title: string; body: string }[] }) {
  return (
    <div className="prose">
      {sections.map((s) => (
        <section key={s.id} id={s.id}>
          <h2>{s.title}</h2>
          <p>{s.body}</p>
        </section>
      ))}
    </div>
  );
}

export default function PrivacyPage({ route, content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} content={content} />
      <main id="main">
        <section className="page-hero" aria-labelledby="privacy-title">
          <Container>
            <h1 id="privacy-title">{content.h1}</h1>
            <p className="page-hero__lede">{content.heroText}</p>
          </Container>
        </section>
        <Section>
          <Container>
            <LegalBody sections={content.sections} />
            <Faq items={content.faq} />
          </Container>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
