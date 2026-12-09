import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Container, Section } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} content={content} />
      <main id="main">
        <section className="page-hero" aria-labelledby="contact-title">
          <Container>
            <h1 id="contact-title">{content.h1}</h1>
            <p className="page-hero__lede">{content.heroText}</p>
          </Container>
        </section>

        <Section id="write" title="Send a message">
          <Container>
            <form className="contact-form" data-shipsite-contact>
              <div className="contact-form__row">
                <label htmlFor="contact-email">Your email</label>
                <input
                  type="email"
                  id="contact-email"
                  name="email"
                  required
                  placeholder="you@example.com"
                  className="input"
                />
              </div>
              <div className="contact-form__row">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  rows={6}
                  placeholder="Tell us what you need."
                  className="textarea"
                />
              </div>
              <button type="submit" className="btn btn--primary">
                Send message
              </button>
              <p
                data-shipsite-status
                role="status"
                aria-live="polite"
                className="contact-form__status"
              >
                {""}
              </p>
            </form>
          </Container>
        </Section>

        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
            {section.items ? (
              <ul className="feature-list">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}</strong>
                    <span>{item.body}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
