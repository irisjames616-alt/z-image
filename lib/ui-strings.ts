// The site's own words for chrome, states and messages, by key. Every word
// code writes for a visitor lives here: pass uiStringsFor(language) into a
// client tool as props and it never imports lib/site-config.

export type UiStrings = {
  lang: string;
  skipLink: string;
  brandName: string;
  brandTagline: string;
  nav: { tool: string; pricing: string; contact: string; privacy: string; terms: string };
  menu: { open: string; close: string };
  header: { home: string };
  /** Landmark names: the screen-reader name of a nav the page draws. */
  landmarks: { nav: string; menu: string };
  footer: {
    product: string;
    legal: string;
    note: string;
    rights: string;
  };
  pricing: {
    tierStarter: string;
    tierPro: string;
    planFree: string;
    planStarter: string;
    planPro: string;
    perMonth: string;
    billedMonthly: string;
    billedYearly: string;
    saveWithYearly: string;
    everyMonth: string;
    firstMonthPrice: string;
    includes: string;
    faqTitle: string;
    faqFirst: string;
    faqSecond: string;
    faqThird: string;
    faqFourth: string;
    starterLead: string;
    proLead: string;
    popular: string;
    yearlySaves: string;
    priceFrom: string;
  };
  pricingPage: {
    billingLabel: string;
    billingMonthly: string;
    billingAnnual: string;
    perMonth: string;
    perYear: string;
    yearTotal: string;
    saves: string;
    imagesPerMonth: string;
    noCount: string;
    runsOnDevice: string;
    runsOnServer: string;
    fullSize: string;
    entryBadge: string;
    choose: string;
    openTool: string;
    ctaTitle: string;
    noCharge: string;
    lastChecked: string;
    tableScroll: string;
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
    faqTitle: string;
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
    landmarks: { nav: "Main", menu: "Menu" },
    footer: {
      product: "Product",
      legal: "Legal",
      note: "Z Image is run independently by its owner. Cloud generations send your prompt to our server; results are kept for 7 days.",
      rights: "© 2026 Z Image. All rights reserved.",
    },
    pricing: {
      tierStarter: "Starter",
      tierPro: "Pro",
      planFree: "Free",
      planStarter: "Starter",
      planPro: "Pro",
      perMonth: "/month",
      billedMonthly: "billed monthly",
      billedYearly: "billed yearly",
      saveWithYearly: "Save with yearly billing",
      everyMonth: "every month",
      firstMonthPrice: "first month, then",
      includes: "What every plan includes",
      faqTitle: "Questions",
      faqFirst: "Is there a free plan?",
      faqSecond: "Can I use my images commercially?",
      faqThird: "Can I change or cancel my plan?",
      faqFourth: "What happens when I hit the free limit?",
      starterLead: "For regular use.",
      proLead: "For production.",
      popular: "Most popular",
      yearlySaves: "Two months free every year",
      priceFrom: "from",
    },
    pricingPage: {
      billingLabel: "Billing period",
      billingMonthly: "Monthly",
      billingAnnual: "Yearly",
      perMonth: "/month",
      perYear: "/year",
      yearTotal: "a year",
      saves: "Save",
      imagesPerMonth: "image generations a month",
      noCount: "No count on your device",
      runsOnDevice: "Runs on your device",
      runsOnServer: "Runs on our server",
      fullSize: "Full-size, watermark-free results",
      entryBadge: "Intro offer",
      choose: "Choose",
      openTool: "Open the generator",
      ctaTitle: "Generate your first image",
      noCharge: "No charge",
      lastChecked: "Last checked",
      tableScroll: "Scroll sideways to see every column",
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
      waitLine: "Free runs wait in the shared lane; Standard runs first.",
      waitLink: "See Standard — $6.49 first month",
      waitDismiss: "Not now",
      limitTitle: "Free plan limit reached",
      limitLine: "The free plan covers the images you make here each month; cloud generations need a paid plan.",
      limitWorkaround: "You can keep generating for free within the free allowance.",
      offerTitle: "Keep every image, full size, watermark-free",
      offerBullets: [
        "110 cloud image generations a month on Standard",
        "Full-size, watermark-free results you can re-download",
        "Results in seconds instead of minutes",
      ],
      offerButton: "Get Standard — $6.49 first month",
      offerTerms: "Then $9.90/month, 110 images a month. Intro offer for new customers.",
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
      faqTitle: "Questions",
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
