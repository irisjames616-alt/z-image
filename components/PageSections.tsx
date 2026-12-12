import type { ReactNode } from "react";
import { Container, Section } from "./Layout";
import { renderCopy } from "@/lib/copy";

/**
 * The site's long-copy band: the sections of one page's approved copy
 * rendered in the order the copy agent wrote them, each as its own
 * section with the body set at reading measure.
 *
 * Every paragraph goes through `renderCopy`, so approved copy may carry
 * `[a link](/path/)` and `**emphasis**` and they render as the markup
 * the site's own styles shape. Legal pages and the guide pages share
 * this band; nothing about a legal document is drawn by hand here.
 */

type TableSrc = {
  caption?: string;
  columns?: string[];
  rows?: { cells: string[]; sourceUrl?: string; observedAt?: string }[];
  lastCheckedAt?: string;
};

export type LongSection = {
  id?: string;
  title?: string;
  body?: string;
  items?: { title: string; body: string }[];
  steps?: { title?: string; body: string }[];
  table?: TableSrc;
};

function LongTable({ table }: { table: TableSrc }) {
  if (!table.rows || table.rows.length === 0) return null;
  return (
    <>
      <div className="table-scroll" role="region" aria-label={table.caption ?? "Table"} tabIndex={0}>
        <table className="data-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          {table.columns && table.columns.length ? (
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
          ) : null}
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={row.observedAt ?? rowIndex}>
                {row.cells.map((cell, cellIndex) =>
                  cellIndex === 0 ? (
                    <th key={cellIndex} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={cellIndex}>{cell}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {table.lastCheckedAt ? (
        <p className="table-checked">
          Last checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </p>
      ) : null}
    </>
  );
}

export function PageSections({
  sections,
  children,
}: {
  sections: readonly LongSection[];
  children?: ReactNode;
}) {
  return (
    <>
      {sections.map((section, index) => (
        <Section key={section.id ?? index} id={section.id} title={renderCopy(section.title ?? "")} lead={section.body ? renderCopy(section.body) : undefined}>
          {section.items && section.items.length ? (
            <ul className="long-list">
              {section.items.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                    <span>{renderCopy(item.body)}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {section.steps && section.steps.length ? (
            <ol className="long-steps">
              {section.steps.map((step, stepIndex) => (
                <li key={step.title ?? stepIndex}>
                  {step.title ? <strong>{step.title}</strong> : null}
                  <span>{renderCopy(step.body)}</span>
                </li>
              ))}
            </ol>
          ) : null}

          {section.table ? <LongTable table={section.table} /> : null}
          {children}
        </Section>
      ))}
    </>
  );
}

/** One page's shell: its hero, then its long-copy band. */
export function PageFrame({
  h1,
  lede,
  children,
}: {
  h1: string;
  lede?: string;
  children?: ReactNode;
}) {
  return (
    <main id="main">
      <section className="page-hero" aria-labelledby="page-title">
        <Container>
          <h1 id="page-title">{h1}</h1>
          {lede ? <p className="page-hero__lede">{renderCopy(lede)}</p> : null}
        </Container>
      </section>
      <div className="legal-doc">
        <Container>{children}</Container>
      </div>
    </main>
  );
}

export default PageSections;
