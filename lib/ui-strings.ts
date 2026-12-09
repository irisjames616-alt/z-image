// The site's own words for chrome, states and messages, by key. Every word
// code writes for a visitor lives here: pass uiStringsFor(language) into a
// client tool as props and it never imports lib/site-config.
// Only this site's language (English) exists for now.

export type UiStrings = {
  lang: string;
  skipLink: string;
  brandName: string;
  brandTagline: string;
  nav: { tool: string; pricing: string; contact: string; privacy: string; terms: string };
  menu: { open: string; close: string };
  header: { home: string };
  footer: {
    product: string;
    legal: string;
    note: string;
    rights: string;
  };
  tool: {
    title: string;
    lede: string;
    promptLabel: string;
    promptPlaceholder: string;
    promptHint: string;
    ratioLabel: string;
    ratios: { square: string; portrait: string; landscape: string };
    ratioHint: string;
    submit: string;
    notReady: string;
    working: string;
    ready: string;
    error: string;
    resultLabel: string;
    resultAlt: string;
    download: string;
    downloadImage: string;
    copyPrompt: string;
    share: string;
    shareCopied: string;
    clear: string;
    noResult: string;
    generations: string;
    remaining: string;
    exampleLabel: string;
    exampleUse: string;
    exampleClear: string;
  };
  paywall: {
    waitTitle: string;
    waitLine: string;
    waitLink: string;
    waitDismiss: string;
    limitTitle: string;
    limitLine: string;
    limitWorkaround: string;
    offerTitle: string;
    offerBullets: string[];
    offerButton: string;
    offerTerms: string;
    sheetNotNow: string;
  };
  contact: {
    heading: string;
    name: string;
    email: string;
    message: string;
    messagePlaceholder: string;
    send: string;
    sending: string;
    success: string;
    error: string;
    statusIdle: string;
  };
  errors: {
    network: string;
    quota: string;
    usage: string;
    apiMissing: string;
    apiKeyMissing: string;
    invalid: string;
    notFound: string;
    rateLimit: string;
    generic: string;
  };
};

export function uiStringsFor(language = "en"): UiStrings {
  // English is the site's language; other languages fall back to it.
  void language;
  return {
    lang: "en",
    skipLink: "Skip to content",
    brandName: "Z Image",
    brandTagline: "Free AI image generator, no watermark",
    nav: {
      tool: "Generator",
      pricing: "Pricing",
      contact: "Contact",
      privacy: "Privacy",
      terms: "Terms",
    },
    menu: { open: "Menu", close: "Close menu" },
    header: { home: "Z Image home" },
    footer: {
      product: "Product",
      legal: "Legal",
      note: "Z Image is run independently by its owner. Cloud generations send your prompt to our server; results are kept for 7 days.",
      rights: "© 2026 Z Image. All rights reserved.",
    },
    tool: {
      title: "Z Image",
      lede: "Write what you want to see and get a full-size image back in seconds — English or Chinese text rendered accurately, no watermark, no sign-in to start.",
      promptLabel: "Describe your image",
      promptPlaceholder: "A sunlit kitchen counter at noon, ceramic bowl of lemons, 35mm photograph, soft shadows",
      promptHint: "Name the subject, the light and the style. Text in English or Chinese renders as written.",
      ratioLabel: "Aspect ratio",
      ratios: { square: "Square 1:1", portrait: "Portrait 3:4", landscape: "Landscape 4:3" },
      ratioHint: "Square is 1024×1024, portrait 1024×1792, landscape 1792×1024.",
      submit: "Generate image",
      notReady: "Add a prompt first",
      working: "Generating…",
      ready: "Generate image",
      error: "Try again",
      resultLabel: "Your image",
      resultAlt: "The image Z Image generated from your prompt",
      download: "Download",
      downloadImage: "Download full-size image",
      copyPrompt: "Copy prompt",
      share: "Copy share link",
      shareCopied: "Link copied",
      clear: "Clear",
      noResult: "Your image appears here once you generate one.",
      generations: "Generations",
      remaining: "left this month",
      exampleLabel: "Try an example",
      exampleUse: "Use this prompt",
      exampleClear: "Remove example",
    },
    paywall: {
      waitTitle: "Paid plans skip the queue",
      waitLine: "Free runs share one lane; Starter and Pro run in a priority lane.",
      waitLink: "See Starter — $2 first month",
      waitDismiss: "Not now",
      limitTitle: "Free plan limit reached",
      limitLine: "Free runs are on your own device; cloud generations need a paid plan.",
      limitWorkaround: "You can keep generating on your device for free.",
      offerTitle: "Keep every image, full size, watermark-free",
      offerBullets: [
        "53 cloud image generations a month on Starter",
        "Full-size, watermark-free results you can re-download",
        "Priority lane — results in seconds, not minutes",
      ],
      offerButton: "Get Starter — $2 first month",
      offerTerms: "Then $5/month. Cancel anytime.",
      sheetNotNow: "Not now",
    },
    contact: {
      heading: "Write to us",
      name: "Your name",
      email: "Email for the reply",
      message: "Message",
      messagePlaceholder: "Tell us what you were doing and what went wrong.",
      send: "Send message",
      sending: "Sending…",
      success: "Your message was stored. We will reply by email.",
      error: "Could not send your message. Try again.",
      statusIdle: "",
    },
    errors: {
      network: "Network error. Check your connection and try again.",
      quota: "You have used your free allowance. Try again next month or see plans.",
      usage: "Usage limit reached for this account.",
      apiMissing: "Image generation is not connected yet.",
      apiKeyMissing: "Image generation is not connected yet.",
      invalid: "Your request could not be processed.",
      notFound: "That resource was not found.",
      rateLimit: "Too many requests. Wait a moment and try again.",
      generic: "Something went wrong. Try again.",
    },
  };
}
