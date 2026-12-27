// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>;
// the platform ships no stylesheet of its own, so the site's look is this
// recipe and the styles its engineer writes.
//
// Everything the page looks like — identity tokens, the type scale, the page
// shell, the header, the footer, the tool and every component state — is
// written here, in one place, so it ships with every page regardless of how a
// page is rendered.
export const recipeStyles: string = `
:root{
  /* Identity (design direction: a working generator, dark ground, warm paper) */
  --background:#f6f1e7;
  --ground:#141210;
  --surface:#f6f1e7;
  --surface-2:#efe8db;
  --surface-3:#e4dbc9;
  /* Ink is the body ink on paper (15.7:1 on --surface). --text used to sit
     in the dark-ground palette (#1b1815) while --background was the paper, so
     the --text/--background pair failed contrast at 1.06:1; it now shares the
     paper ink. The dark ground carries its own pair (--on-ground / --ground). */
  --text:#1b1815;
  --ink:#1b1815;
  --text-on-ground:#f6f1e7;
  --ink-2:#4b4339;
  --ink-3:#63594e;
  --accent:#e8501f;
  --accent-dark:#a8340e;
  --accent-soft:rgba(232,80,31,0.14);
  --on-accent:#1b1815;
  --secondary:#6b6157;
  --on-dark:#f6f1e7;
  --on-ground:#f6f1e7;
  --on-ground-2:#c9bfae;
  --on-ground-3:#b3a797;
  --dim:#c3b8a8;
  --line:#d8cfbd;
  --line-dark:#3a342d;
  --line:#a99d89;
  --line-soft:rgba(246,241,231,0.16);

  --radius:14px;
  --radius-sm:10px;
  --radius-lg:22px;
  --radius-panel:14px;
  --radius-control:10px;
  --space-related:12px;
  --space-group:28px;
  --space-section:88px;

  /* Type: one display face, one text face. */
  --font-display:'Familjen Grotesk','Space Grotesk',ui-sans-serif,system-ui,sans-serif;
  --font-text:'Space Grotesk',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;

  /* One size per level, site-wide. */
  --type-display:clamp(2.375rem,5.4vw,3.5rem);
  --type-h1:clamp(2.125rem,4.4vw,3rem);
  --type-h2:clamp(1.5rem,2.4vw,1.875rem);
  --type-h3:1.125rem;
  --type-lede:clamp(1.125rem,1.5vw,1.25rem);
  --type-body:1.0625rem;
  --type-small:0.8125rem;

  --measure:68ch;
  --content:1140px;
  --gutter:24px;
}
@media (max-width:900px){:root{--space-section:64px;--gutter:20px}}

*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;background:var(--background)}
body{
  margin:0;
  background:var(--surface);
  color:var(--text);
  font-family:var(--font-text);
  font-size:var(--type-body);
  line-height:1.6;
  -webkit-font-smoothing:antialiased;
  text-wrap:pretty;
}
h1,h2,h3,h4{font-family:var(--font-display);font-weight:600;letter-spacing:-0.01em;line-height:1.12;text-wrap:balance;margin:0}
p{margin:0;text-wrap:pretty}
a{color:inherit;text-decoration-thickness:1px;text-underline-offset:3px}
img,svg,video{max-width:100%;height:auto}
button,input,select,textarea{font:inherit;color:inherit}
::selection{background:var(--accent);color:var(--on-accent)}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}

.container-x{width:100%;max-width:var(--content);margin-inline:auto;padding-inline:var(--gutter)}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}

.skip-link{position:absolute;left:var(--gutter);top:-60px;z-index:60;background:var(--accent);color:var(--on-accent);
  padding:10px 18px;border-radius:0 0 var(--radius-sm) var(--radius-sm);font-weight:600;font-size:var(--type-small);text-decoration:none}
.skip-link:focus{top:0}

/* ------------------------------------------------------------------ header */
.site-header{position:sticky;top:0;z-index:40;background:var(--ground);color:var(--on-dark)}
.site-header__inner{display:flex;align-items:center;gap:var(--space-group);min-height:68px}
.site-brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-family:var(--font-display);
  font-weight:600;font-size:1.0625rem;letter-spacing:-0.01em;flex:0 0 auto}
.site-brand__logo{width:26px;height:26px;flex:0 0 auto}
.site-nav{display:flex;align-items:center;gap:4px;flex:1 1 auto;min-width:0}
.site-nav a{display:inline-flex;align-items:center;min-height:40px;padding:8px 14px;border-radius:var(--radius-sm);
  color:var(--on-ground-2);text-decoration:none;font-size:0.9375rem;transition:background-color 140ms ease,color 140ms ease}
.site-nav a:hover{background:rgba(246,241,231,0.08);color:var(--on-ground)}
.site-nav a[aria-current="page"]{color:var(--on-ground);background:rgba(246,241,231,0.1)}
.site-header__actions{display:flex;align-items:center;gap:10px;flex:0 0 auto}
.site-menu{position:relative}
.site-menu__summary{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:8px 14px;border:1px solid var(--line-dark);
  border-radius:var(--radius-sm);color:var(--on-ground);cursor:pointer;font-size:0.9375rem;list-style:none}
.site-menu__summary::-webkit-details-marker{display:none}
.site-menu__summary:hover{background:rgba(246,241,231,0.08)}
.site-menu__panel{position:absolute;right:0;top:calc(100% + 8px);min-width:220px;background:#1d1a17;
  border:1px solid var(--line-dark);border-radius:var(--radius);padding:8px;display:flex;flex-direction:column;gap:2px;
  box-shadow:0 12px 28px rgba(0,0,0,0.35)}
.site-menu__panel a{display:flex;align-items:center;min-height:40px;padding:8px 12px;border-radius:var(--radius-sm);
  color:var(--on-ground-2);text-decoration:none;font-size:0.9375rem}
.site-menu__panel a:hover{background:rgba(246,241,231,0.08);color:var(--on-ground)}
.site-menu__panel a[aria-current="page"]{color:var(--on-ground);background:rgba(246,241,231,0.1)}

@media (max-width:820px){
  .site-nav{display:none}
  .site-header__inner{min-height:60px;gap:var(--space-related)}
}

/* ------------------------------------------------------------------ footer */
.site-footer{background:var(--ground);color:var(--on-ground-2);margin-top:var(--space-section)}
.site-footer__inner{padding-block:var(--space-section) var(--space-group);display:grid;
  grid-template-columns:minmax(240px,1.2fr) repeat(auto-fit,minmax(150px,1fr));gap:var(--space-group)}
.site-footer__brand{display:flex;align-items:center;gap:10px;color:var(--on-ground);text-decoration:none;
  font-family:var(--font-display);font-weight:600;font-size:1.0625rem}
.site-footer__note{margin-top:var(--space-related);font-size:var(--type-small);color:var(--on-ground-3);max-width:44ch;line-height:1.55}
.site-footer__group h2{font-family:var(--font-text);font-size:var(--type-small);font-weight:600;color:var(--on-ground);
  letter-spacing:0.04em;text-transform:uppercase;margin:0 0 var(--space-related)}
.site-footer__group ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.site-footer__group a{display:inline-flex;align-items:center;min-height:24px;font-size:0.9375rem;color:var(--on-ground-2);text-decoration:none}
.site-footer__group a:hover{color:var(--on-ground);text-decoration:underline}
.site-footer__bottom{border-top:1px solid var(--line-dark);padding-block:var(--space-related);
  display:flex;flex-wrap:wrap;gap:var(--space-related);align-items:center;justify-content:space-between;
  font-size:var(--type-small);color:var(--on-ground-3)}
@media (max-width:820px){.site-footer__inner{grid-template-columns:1fr 1fr}}

/* ---------------------------------------------------------------- sections */
.section{padding-block:var(--space-section)}
.section--tight{padding-block:calc(var(--space-section) * 0.6)}
.section--toned{background:var(--surface-2)}
.section--dark{background:var(--ground);color:var(--on-ground)}
.page-title{font-size:var(--type-h1);max-width:24ch}
.lede{font-size:var(--type-lede);line-height:1.5;color:var(--ink-2);max-width:62ch;margin-top:var(--space-group)}
.section-head{max-width:62ch}
.section-head h2{font-size:var(--type-h2)}
.section-head p{margin-top:var(--space-related);color:var(--ink-2)}
.section--dark .section-head p{color:var(--on-ground-2)}
.eyebrow{font-size:var(--type-small);font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:var(--ink-3)}

/* ---------------------------------------------------------------- buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:12px 22px;
  border-radius:var(--radius-control);font-family:var(--font-text);font-size:0.9375rem;font-weight:600;
  text-decoration:none;cursor:pointer;border:1px solid transparent;
  transition:background-color 140ms ease,border-color 140ms ease,color 140ms ease,transform 90ms ease}
.btn:active{transform:translateY(1px)}
.btn--primary{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.btn--primary:hover{background:var(--accent-dark);border-color:var(--accent-dark)}
/* Before any input the primary action is filled with the accent at its resting
   strength — never a pale wash that blends into the panel — so the one main
   button reads as the thing to press. It just cannot run yet, so it keeps the
   not-allowed cursor. */
.btn--primary[aria-disabled="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent);cursor:not-allowed}
.btn--primary[aria-disabled="true"]:hover{background:var(--accent-dark);border-color:var(--accent-dark);color:var(--on-accent)}
/* The one outline button, wherever it sits: it carries the ink of the ground
   behind it (the theme's own --ink), so its label and its rule stay readable
   on every paper the site paints. It never fills, so the accent button beside
   it stays the page's only accent-filled control. */
.btn--secondary{background:transparent;color:var(--ink);border-color:var(--line-strong)}
.btn--secondary:hover{background:var(--surface-3)}
/* The same button inside a dark band, which paints --ground: there the ink is
   the light one, and the rule is the dark band's own. */
.btn--on-dark .btn--secondary,
.section--dark .btn--secondary{color:var(--on-ground);border-color:var(--line-dark)}
.btn--on-dark .btn--secondary:hover,
.section--dark .btn--secondary:hover{background:rgba(246,241,231,0.08)}
.btn--ghost{background:transparent;color:var(--ink-2);border-color:transparent;text-decoration:underline;
  text-underline-offset:3px;padding-inline:10px;min-height:44px}
.btn--ghost:hover{color:var(--text-on-ground)}
.btn--dark{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
.btn--dark:hover{background:var(--accent-dark);border-color:var(--accent-dark)}
.btn--on-dark{background:transparent;color:var(--on-ground);border-color:var(--line-dark)}
.btn--on-dark:hover{background:rgba(246,241,231,0.08);border-color:var(--on-ground-3)}
.btn[aria-disabled="true"]{cursor:not-allowed}

/* ------------------------------------------------------------- the tool */
.tool{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--space-group);align-items:start;
  background:var(--surface-2);border:1px solid var(--line);border-radius:var(--radius-lg);padding:var(--space-group)}
.tool__label{display:block;font-size:var(--type-small);font-weight:600;color:var(--ink-2);margin-bottom:6px}
.tool__hint{font-size:var(--type-small);color:var(--ink-3);margin-top:8px}
.tool__textarea{width:100%;min-height:132px;resize:vertical;padding:12px 14px;background:#fffdf9;color:var(--text);
  border:1px solid var(--line-strong);border-radius:var(--radius-control);line-height:1.55}
.tool__textarea:hover{border-color:var(--ink-3)}
.tool__textarea:focus-visible{border-color:var(--accent);outline:3px solid var(--accent-soft);outline-offset:0}
.tool__ratios{border:0;padding:0;margin:var(--space-group) 0 0}
.tool__ratio-row{display:flex;flex-wrap:wrap;gap:8px}
.tool__ratio-row .ratio{min-height:24px;padding:0 2px;font-size:var(--type-small);color:var(--ink-2);font-weight:600}
.tool__ratio-row .ratio:hover{color:var(--text)}
.tool__ratio-row .ratio:has(input:checked){color:var(--ink);text-decoration-thickness:2px}
/* A ratio choice is a quiet link, not a button: it carries no fill and no rule
   of its own, so the accent button stays the first screen's only filled control.
   The label the radio sits in is the whole tap target (44px); the radio shows
   which one is chosen, and the checked label takes the accent's ink. */
.ratio{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:8px 4px;background:transparent;
  border:0;border-radius:var(--radius-control);font-size:0.9375rem;color:var(--ink-2);cursor:pointer;
  text-decoration:underline;text-underline-offset:3px}
.ratio:hover{color:var(--text)}
.ratio input{accent-color:var(--accent);width:16px;height:16px;margin:0}
.ratio:has(input:checked){color:var(--accent-dark);font-weight:600;text-decoration-color:var(--accent)}
.tool__actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:var(--space-group);align-items:center}
.tool__example{margin-top:var(--space-related);padding:14px;background:#fffdf9;border:1px solid var(--line);
  border-radius:var(--radius-control);display:flex;flex-direction:column;gap:12px;align-items:flex-start}
.tool__example-text{font-size:0.9375rem;color:var(--ink-2);margin:0}
.tool__error{margin-top:var(--space-related);padding:12px 14px;background:#fdece6;border-left:3px solid var(--accent);
  border-radius:0 var(--radius-control) var(--radius-control) 0;font-size:0.9375rem;color:#8a2f10}
.tool__result{min-height:280px;background:#fffdf9;border:1px solid var(--line);border-radius:var(--radius);
  padding:var(--space-related);display:flex;flex-direction:column;gap:12px}
.tool__placeholder{margin:auto;text-align:center;color:var(--ink-3);font-size:0.9375rem;max-width:34ch}
.tool__working{margin:auto;display:flex;flex-direction:column;gap:12px;width:100%}
.tool__working-title{font-family:var(--font-display);font-size:var(--type-h3);font-weight:600;color:var(--text);margin:0}
.tool__progress{height:8px;background:var(--surface-3);border-radius:999px;overflow:hidden}
.tool__progress-fill{display:block;height:100%;background:var(--accent);transition:width 400ms ease}
.tool__working-line{font-size:var(--type-small);color:var(--ink-2);margin:0}
.tool__wait-offer{display:flex;flex-wrap:wrap;gap:12px;align-items:center;font-size:var(--type-small)}
.tool__wait-link{color:var(--accent-dark);font-weight:600}
.tool__wait-dismiss{background:none;border:0;color:var(--ink-3);text-decoration:underline;cursor:pointer;padding:6px 4px;min-height:32px}
.tool__figure{margin:0;display:flex;flex-direction:column;gap:12px}
.tool__image{width:100%;border-radius:var(--radius-control);display:block;background:var(--surface-3)}
.tool__caption{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;font-size:var(--type-small);color:var(--ink-2)}
.tool__caption-prompt{flex:1 1 240px;min-width:0;overflow-wrap:anywhere}
.tool__caption-meta{flex:0 0 auto;font-variant-numeric:tabular-nums}
.tool__result-actions{display:flex;flex-wrap:wrap;gap:10px}
.tool__result[data-state="done"] .tool__figure{animation:tool-in 320ms ease both}
@keyframes tool-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

@media (max-width:900px){
  .tool{grid-template-columns:1fr;padding:var(--space-related)}
  /* The tool's one primary action stays the page's accent-filled button even
     when it waits for a prompt: the tinted disabled rule above is for actions
     the visitor has already run, never for the button that starts the task. */
  .tool__result{min-height:220px}
}

/* ------------------------------------------------------------ content bits */
.prose{max-width:var(--measure)}
.prose p + p{margin-top:var(--space-related)}
.prose h2{font-size:var(--type-h2);margin-top:var(--space-group)}
.prose h3{font-size:var(--type-h3);margin-top:var(--space-group)}
.prose a{color:var(--accent-dark)}
.prose ul,.prose ol{margin-top:var(--space-related);padding-left:1.3em}
.prose li + li{margin-top:8px}
.prose strong{font-weight:600}

.cards{display:grid;gap:var(--space-group);grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))}
.card{background:var(--surface-2);border-radius:var(--radius);padding:var(--space-group);display:flex;flex-direction:column;gap:10px}
.card h3{font-size:var(--type-h3)}
.card p{color:var(--ink-2);font-size:0.9375rem;margin:0}
.section--dark .card{background:#1d1a17}
.section--dark .card p{color:var(--on-ground-2)}

.points{display:flex;flex-direction:column;gap:var(--space-related)}
.point{display:flex;gap:12px;align-items:flex-start}
.point__mark{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:var(--accent);color:var(--on-accent);
  display:grid;place-items:center;font-size:12px;font-weight:700;line-height:1}
.point p{margin:0;color:var(--ink-2)}
.section--dark .point p{color:var(--on-ground-2)}

.faq{display:flex;flex-direction:column;gap:var(--space-group);max-width:var(--measure)}
.faq__item h3{font-size:var(--type-h3);margin-bottom:6px}
.faq__item p{color:var(--ink-2)}

.closing{display:flex;flex-direction:column;gap:var(--space-related);align-items:flex-start}
.closing h2{font-size:var(--type-h2)}
.closing p{color:var(--ink-2);max-width:58ch}
.section--dark .closing p{color:var(--on-ground-2)}

/* ----------------------------------------------------------------- tables */
.fact-table{width:100%;border-collapse:collapse;font-size:0.9375rem;font-variant-numeric:tabular-nums}
.fact-table th,.fact-table td{text-align:left;padding:12px 14px;border-bottom:1px solid var(--line)}
.fact-table th{font-weight:600;color:var(--ink-2);font-size:var(--type-small)}
.fact-table td:last-child,.fact-table th:last-child{text-align:right}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface-2)}

/* ------------------------------------------------------------------- form */
.form{display:flex;flex-direction:column;gap:var(--space-group);max-width:560px}
.field{display:flex;flex-direction:column;gap:6px}
.field label{font-size:var(--type-small);font-weight:600;color:var(--ink-2)}
.field input,.field textarea{width:100%;padding:12px 14px;background:#fffdf9;border:1px solid var(--line-strong);
  border-radius:var(--radius-control);line-height:1.55}
.field textarea{min-height:150px;resize:vertical}
.field input:hover,.field textarea:hover{border-color:var(--ink-3)}
.field input:focus-visible,.field textarea:focus-visible{border-color:var(--accent);outline:3px solid var(--accent-soft);outline-offset:0}
.form__status{margin:0;font-size:0.9375rem;min-height:1.4em}
.form__status[data-state="ok"]{color:#1f6b3a}
.form__status[data-state="error"]{color:#a12c10}

/* ------------------------------------------------------------ pricing bits */
.tier-grid{display:grid;gap:var(--space-group);grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
.tier{background:var(--surface-2);border:1px solid var(--line);border-radius:var(--radius-lg);padding:var(--space-group);
  display:flex;flex-direction:column;gap:14px}
.tier--featured{border-color:var(--accent);border-width:2px;background:#fffdf9}
.tier__name{font-family:var(--font-display);font-size:var(--type-h3);font-weight:600;margin:0}
.tier__price{font-family:var(--font-display);font-size:var(--type-xl,40px);font-weight:600;letter-spacing:-0.02em;
  font-variant-numeric:tabular-nums;line-height:1}
.tier__terms{font-size:var(--type-small);color:var(--ink-3);margin:0}
.tier__list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px;font-size:0.9375rem;color:var(--ink-2)}
.tier__list li{display:flex;gap:10px;align-items:flex-start}
.tier__list li::before{content:"";flex:0 0 auto;width:8px;height:8px;margin-top:7px;border-radius:50%;background:var(--accent)}
.tier .btn{width:100%}

/* ------------------------------------------------------------- paywall */
.paywall-offer{background:var(--accent);color:var(--on-accent);border-radius:var(--radius-lg);padding:var(--space-group);
  display:flex;flex-direction:column;gap:14px}
.paywall-offer h3{font-size:var(--type-h3);color:var(--on-accent)}
.paywall-offer ul{margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:6px;font-size:0.9375rem}
.paywall-offer .btn{background:var(--on-accent);color:var(--accent-dark);border-color:var(--on-accent);width:100%;min-height:48px}
.paywall-offer .btn:hover{background:#f6f1e7;border-color:#f6f1e7;color:var(--accent-dark)}
.paywall-offer__terms{font-size:var(--type-small);opacity:0.92;margin:0}
.wait-compare{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 14px;background:var(--surface-2);
  border:1px solid var(--line);border-radius:var(--radius-control);font-size:var(--type-small);color:var(--ink-2)}

/* -------------------------------------------------------------- motion */
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *,*::before,*::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important}
}
`;
