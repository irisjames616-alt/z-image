import { Container, Faq, Section, type SectionProps } from "../Layout";
import type { PageContent, PageSection } from "../../lib/content";
import type { NativeRouteProps } from "./registry";

// A content guide: the copy agent's words, composed with the site's layout
// kit (same family as ComparePage). Nothing is invented here — every string
// comes from content/guides-how-to-prompt-z-image.json. Sections with a
// three- or four-item gallery render as equal-width Cards; the rest read in
// the Section's own column.

function sectionProps(section: PageSection): SectionProps {
  return { id: section.id, title: section.title, lead: section.body || undefined };
}

function bodyOf(section: PageSection): React.ReactNode {
  const items = section.items ?? [];
  if (items.length >= 3 && items.length <= 4) {
    // Equal-width Cards, one row: each item is a Card with its own title.
    return (
      <div className="ss-cards" data-columns={String(items.length === 4 ? 2 : items.length)}>
        {items.map((item, index) => (
          <div key={item.title + index} className="ss-card">
            <strong className="ss-card-title">{item.title}</strong>
            <p>{item.body}</p>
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
              <span>{item.body}</span>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  return section.body || null;
}

export default function GuidePage({ content }: NativeRouteProps) {
  const guide = content as PageContent;
  return (
    <main id="main" className="ss-page">
      <Container>
        <header className="ss-head">
          <h1 id="page-title">{guide.h1}</h1>
          {guide.heroText ? <p className="lead">{guide.heroText}</p> : null}
        </header>

        {guide.sections.map((section) => (
          <Section key={section.id} {...sectionProps(section)}>
            {bodyOf(section)}
          </Section>
        ))}

        {guide.faq?.length ? (
          <Section id="faq" title="Prompting questions">
            <Faq items={guide.faq.map((entry) => ({ question: entry.question, answer: entry.answer }))} />
          </Section>
        ) : null}
      </Container>
    </main>
  );
}
