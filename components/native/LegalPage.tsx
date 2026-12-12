import { renderCopy } from "@/lib/copy";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Container } from "@/components/Layout";
import { Faq } from "./Faq";
import type { NativeRouteProps } from "./registry";

/**
 * A legal page (privacy, terms, cookies, refunds) is a document, not a marketing
 * page: the visitor came to read one policy. It carries the page's own hero,
 * then the sections in the order the copy gives them, each answering its title
 * once, with the list, steps or table the section's copy names under its prose.
 * A section whose table carries a last-checked date prints that date once,
 * beside the table. Everything reads in one column on the page's own ground —
 * the system's surface, not a second frame drawn around the document.
 */
type LegalSection = {
  id: string;
  title: string;
  body: string;
  items?: { title: string; body: string }[];
  steps?: { title?: string; body: string }[];
  table?: {
    head?: string[];
    rows?: (string | null)[][];
    caption?: string;
    lastCheckedAt?: string;
  };
};

function lastChecked(label: string | undefined, date: string | undefined) {
  if (!date) return null;
  return (
    <p className="legal-checked">
      {label ?? "Last checked"}{" "}
      <time dateTime={date}>
        {new Date(date).toLocaleDateString("en-GB", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </time>
    </p>
  );
}

function LegalSectionBlock({ section }: { section: LegalSection }) {
  const table = section.table;
  return (
    <section className="legal-section" id={section.id} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`}>{renderCopy(section.title)}</h2>
      {section.body ? <p>{renderCopy(section.body)}</p> : null}

      {section.items && section.items.length ? (
        <ul className="legal-list">
          {section.items.map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong>
              <span>{renderCopy(item.body)}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {section.steps && section.steps.length ? (
        <ol className="legal-steps">
          {section.steps.map((step, i) => (
            <li key={step.title ?? i}>
              {step.title ? <strong>{step.title}</strong> : null}
              <span>{renderCopy(step.body)}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {table && table.rows?.length ? (
        <>
          <div className="legal-table-wrap" tabIndex={0} role="region" aria-label={table.caption ?? section.title}>
            <table className="legal-table">
              {table.caption ? <caption>{table.caption}</caption> : null}
              {table.head?.length ? (
                <thead>
                  <tr>
                    {table.head.map((cell) => (
                      <th key={cell} scope="col">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
              ) : null}
              <tbody>
                {table.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) =>
                      j === 0 ? (
                        <th key={j} scope="row">
                          {cell}
                        </th>
                      ) : (
                        <td key={j}>{cell}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {lastChecked("Last checked", table.lastCheckedAt)}
        </>
      ) : null}
    </section>
  );
}

export default function LegalPage({ content, config }: NativeRouteProps) {
  const sections = (content.sections ?? []) as LegalSection[];

  return (
    <>
      <SiteHeader config={config} content={content} />
      <main id="main">
        <section className="page-hero" aria-labelledby="legal-title">
          <Container>
            <h1 id="legal-title">{content.h1}</h1>
            <p className="page-hero__lede">{renderCopy(content.heroText)}</p>
          </Container>
        </section>

        <div className="legal-doc">
          <Container>
            <div className="prose legal-prose">
              {sections.map((section) => (
                <LegalSectionBlock key={section.id} section={section} />
              ))}
            </div>
            {content.faq?.length ? <Faq items={content.faq} /> : null}
          </Container>
        </div>

        {/* A related-page link written into this page's copy */}
        {content.relatedLink && (
          <Container>
            <div className="ss-block prose">
              <h2 id={`${content.relatedLink.id ?? "related"}-title`}>
                {content.relatedLink.title}
              </h2>
              <div>{renderCopy(content.relatedLink.body)}</div>
            </div>
          </Container>
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}