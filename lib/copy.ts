// The site's own copy renderer: approved copy holds [label](/path/) links and
// **bold**. Printed bare, those brackets show on the page. Every page prints
// its copy through renderCopy, which turns them into real elements.
import type { ReactNode } from "react";
import { createElement, Fragment } from "react";

type Piece =
  | { kind: "text"; value: string }
  | { kind: "link"; label: string; href: string }
  | { kind: "bold"; value: string };

function parse(src: string): Piece[] {
  const out: Piece[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ kind: "text", value: buf });
    buf = "";
  };
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === "*" && src[i + 1] === "*") {
      const end = src.indexOf("**", i + 2);
      if (end !== -1) {
        flush();
        out.push({ kind: "bold", value: src.slice(i + 2, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === "[") {
      const close = src.indexOf("](", i + 1);
      if (close !== -1 && close > i + 1) {
        const paren = src.indexOf(")", close + 2);
        if (paren !== -1) {
          flush();
          out.push({ kind: "link", label: src.slice(i + 1, close), href: src.slice(close + 2, paren) });
          i = paren;
          continue;
        }
      }
    }
    buf += ch;
  }
  flush();
  return out;
}

export function renderCopy(src: string): ReactNode {
  if (!src) return null;
  const children: ReactNode[] = parse(src).map((piece, index) => {
    if (piece.kind === "link") {
      return createElement("a", { key: index, href: piece.href }, piece.label);
    }
    if (piece.kind === "bold") {
      return createElement("strong", { key: index }, piece.value);
    }
    return createElement(Fragment, { key: index }, piece.value);
  });
  return createElement(Fragment, null, ...children);
}
