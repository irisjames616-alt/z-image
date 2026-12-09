/* Every FAQ block on the site renders through this one component, so a question and its answer
   look the same wherever they appear: the same measure, the same step of scale, the same amount
   of room between them.

   There is no accordion. A visitor scanning the page should be able to read every answer where
   it sits, which is also how the page keeps an anchor on every screen. */

import type { PageContent } from "@/lib/content";
import { renderCopy } from "@/lib/copy";

export type FaqItem = { question: string; answer: string };

export function Faq({ items, id }: { items?: readonly FaqItem[]; id?: string }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="z-faq" id={id}>
      {items.map((item) => (
        <div className="z-faq__item" key={item.question}>
          <h3 className="z-faq__q">{item.question}</h3>
          <p className="z-faq__a">{renderCopy(item.answer)}</p>
        </div>
      ))}
    </div>
  );
}

export default Faq;

/** The FAQ of a content key, already the shape Faq takes. */
export function faqOf(content: PageContent | undefined): readonly FaqItem[] {
  return (content?.faq ?? []) as readonly FaqItem[];
}
