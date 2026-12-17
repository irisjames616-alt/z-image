"use client";

import content from "@/content/contact.json";
import { Container, Section } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { siteConfig } from "@/lib/site-config";
import { renderCopy } from "@/lib/copy";
import { uiStringsFor } from "@/lib/ui-strings";
import { Faq } from "./Faq";

import type { PageContent } from "@/lib/content";

/**
 * /contact/ — the page a visitor reaches when something went wrong or they
 * want to reach the person running the site. Its job is one form and one
 * address: the form first, the address beside it, the copy below answering
 * what to send and what happens next.
 */

type ContactSection = {
  id: string;
  title: string;
  body: string;
  items?: string[];
};

type FaqEntry = { question: string; answer: string };

export function ContactPage() {
  const ui = uiStringsFor("en");
  const sections = (content.sections ?? []) as unknown as ContactSection[];
  const faq = (content as unknown as { faq?: FaqEntry[] }).faq ?? [];
  const intro = sections[0];
  const rest = sections.slice(1);

  return (
    <>
      <SiteHeader config={siteConfig} content={content as unknown as PageContent} />
      <main id="main">
        <section className="page-hero" aria-labelledby="contact-title">
          <Container>
            <h1 id="contact-title">{content.h1}</h1>
            <p className="page-hero__lede">{renderCopy(content.heroText)}</p>
          </Container>
        </section>

        <Section id="write" title={renderCopy(ui.contact.heading)}>
          <div className="contact-grid">
            <div className="contact-form-card">
              <form
                className="contact-form"
                data-shipsite-contact
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = event.currentTarget;
                  const status = form.querySelector<HTMLElement>("[data-shipsite-status]");
                  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
                  const data = new FormData(form);
                  if (status) status.textContent = ui.contact.sending;
                  if (button) button.setAttribute("aria-busy", "true");
                  fetch("/api/contact", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                      name: String(data.get("name") ?? ""),
                      email: String(data.get("email") ?? ""),
                      message: String(data.get("message") ?? ""),
                    }),
                  })
                    .then(async (response) => {
                      const body = (await response.json().catch(() => ({}))) as { ok?: boolean };
                      if (!response.ok || body.ok === false) throw new Error("failed");
                      if (status) status.textContent = ui.contact.success;
                      form.reset();
                    })
                    .catch(() => {
                      if (status) status.textContent = ui.contact.error;
                    })
                    .finally(() => {
                      if (button) button.removeAttribute("aria-busy");
                    });
                }}
              >
                <label className="field">
                  <span>{ui.contact.name}</span>
                  <input type="text" name="name" autoComplete="name" />
                </label>
                <label className="field">
                  <span>{ui.contact.email}</span>
                  <input type="email" name="email" required autoComplete="email" />
                </label>
                <label className="field">
                  <span>{ui.contact.message}</span>
                  <textarea
                    name="message"
                    rows={6}
                    required
                    placeholder={ui.contact.messagePlaceholder}
                  />
                </label>
                <button className="btn btn--primary contact-form__submit" type="submit">
                  {ui.contact.send}
                </button>
                <p
                  className="contact-form__status"
                  data-shipsite-status
                  role="status"
                  aria-live="polite"
                />
              </form>
            </div>

            {intro ? (
              <aside className="contact-aside">
                <h2>{intro.title}</h2>
                <div className="page-section__body">{renderCopy(intro.body)}</div>
                {intro.items?.length ? (
                  <ul className="contact-aside__list">
                    {intro.items.map((item) => (
                      <li key={item}>{renderCopy(item)}</li>
                    ))}
                  </ul>
                ) : null}
                <p className="contact-aside__email">
                  <a href="mailto:hello@z-image.design">hello@z-image.design</a>
                </p>
              </aside>
            ) : null}
          </div>
        </Section>

        {rest.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body ? renderCopy(section.body) : undefined}>
            {section.items?.length ? (
              <ul className="page-list">
                {section.items.map((item) => (
                  <li key={item}>{renderCopy(item)}</li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}

        {faq.length ? (
          <Section id="faq" title={renderCopy(ui.contact.faqTitle)}>
            <Faq items={faq} />
          </Section>
        ) : null}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default ContactPage;
