"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/shipsite-events";
import { getEntryOffer } from "@/lib/pricing";
import {
  BOTTOM_SHEET_BREAKPOINT,
  PaywallMoments,
  WaitCompare,
  OfferCard,
  BottomSheet,
} from "@/components/Paywall";

type Ratio = "1024x1024" | "1024x1792" | "1792x1024";

type ToolState =
  | { kind: "idle" }
  | { kind: "working"; id: string; startedAt: number; offerShown: boolean }
  | { kind: "done"; url: string; id: string; prompt: string; ratio: Ratio; remaining: number | null }
  | { kind: "error"; message: string };

const GENERATE_URL = "/api/generate";
const POLL_MS = 2500;
const PROGRESS_MAX_MS = 90_000;

const OFFER = getEntryOffer();
const OFFER_HREF = OFFER.href;
const OFFER_ID = OFFER.id;
const OFFER_BUTTON = OFFER.button;
const OFFER_TERMS = OFFER.terms;

export function PromptTool({ t, initialPrompt = "" }: { t: UiStrings; initialPrompt?: string }) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [ratio, setRatio] = useState<Ratio>("1024x1024");
  const [state, setState] = useState<ToolState>({ kind: "idle" });
  const [remaining, setRemaining] = useState<number | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [waitDismissed, setWaitDismissed] = useState(false);
  const [resultSheetDismissed, setResultSheetDismissed] = useState(false);
  const [sheetReady, setSheetReady] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const jobRef = useRef<{ id: string; prompt: string; ratio: Ratio } | null>(null);

  const trimmed = prompt.trim();
  const ready = trimmed.length >= 2 && trimmed.length <= 2000;
  const working = state.kind === "working";

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  // The phone sheet is chosen by the viewport it is opened in, not a class on
  // the box: a sheet inside a hidden wrapper never opens.
  useEffect(() => {
    setSheetReady(typeof window !== "undefined" && window.matchMedia(BOTTOM_SHEET_BREAKPOINT).matches);
  }, []);

  const poll = useCallback(
    (id: string, startedAt: number, offerShown: boolean) => {
      clearTimer();
      timerRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`${GENERATE_URL}?id=${encodeURIComponent(id)}`, {
            headers: { accept: "application/json" },
          });
          if (!res.ok) {
            if (res.status === 404) {
              // Job not visible yet — keep polling a little longer.
              poll(id, startedAt, offerShown);
              return;
            }
            const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
            setState({ kind: "error", message: body?.error?.message ?? t.errors.generic });
            return;
          }
          const data = (await res.json()) as { image_url?: string; status?: string; remaining?: number };
          if (data.image_url) {
            setState({
              kind: "done",
              url: data.image_url,
              id,
              prompt: jobRef.current?.prompt ?? trimmed,
              ratio: jobRef.current?.ratio ?? ratio,
              remaining: typeof data.remaining === "number" ? data.remaining : null,
            });
            if (typeof data.remaining === "number") setRemaining(data.remaining);
            return;
          }
          poll(id, startedAt, offerShown);
        } catch {
          poll(id, startedAt, offerShown);
        }
      }, POLL_MS);
    },
    [clearTimer, ratio, t.errors.generic, trimmed],
  );

  const start = useCallback(async () => {
    if (!ready || working) return;
    const id = `j_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const startedAt = Date.now();
    jobRef.current = { id, prompt: trimmed, ratio };
    setWaitDismissed(false);
    setResultSheetDismissed(false);
    setState({ kind: "working", id, startedAt, offerShown: false });
    track("task_start", { props: { operation: "prompt-image-generation", ratio } });
    try {
      const res = await fetch(GENERATE_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, size: ratio }),
      });
      const data = (await res.json().catch(() => null)) as {
        url?: string;
        id?: string;
        image_url?: string;
        remaining?: number;
        error?: { code?: string; message?: string };
      } | null;
      if (!res.ok) {
        const code = data?.error?.code;
        const message =
          data?.error?.message ??
          (code === "usage_exhausted" || code === "quota_exhausted"
            ? t.errors.quota
            : code === "api_key_missing" || code === "zimage_api_not_connected"
              ? t.errors.apiKeyMissing
              : code === "rate_limited"
                ? t.errors.rateLimit
                : t.errors.generic);
        track("task_error", { props: { operation: "prompt-image-generation", error_code: code ?? "error" } });
        setState({ kind: "error", message });
        return;
      }
      const jobId = data?.id ?? id;
      if (data?.url || data?.image_url) {
        setState({
          kind: "done",
          url: (data.url ?? data.image_url) as string,
          id: jobId,
          prompt: trimmed,
          ratio,
          remaining: typeof data.remaining === "number" ? data.remaining : null,
        });
        if (typeof data.remaining === "number") setRemaining(data.remaining);
        track("task_complete", { props: { operation: "prompt-image-generation" } });
        return;
      }
      poll(jobId, startedAt, false);
    } catch {
      track("task_error", { props: { operation: "prompt-image-generation", error_code: "network" } });
      setState({ kind: "error", message: t.errors.network });
    }
  }, [poll, ready, ratio, t.errors, trimmed, working]);

  // Primary button: not ready shows aria-disabled + a label naming what is
  // missing, ready shows the verb, working shows progress in place.
  const primaryLabel = !ready ? t.tool.notReady : t.tool.ready;

  const onClickPrimary = () => {
    if (!ready) {
      inputRef.current?.focus();
      return;
    }
    void start();
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(trimmed);
    } catch {
      /* clipboard unavailable */
    }
  };

  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const elapsed = state.kind === "working" ? Math.floor((Date.now() - state.startedAt) / 1000) : 0;
  const progress =
    state.kind === "working" ? Math.min(95, Math.round((elapsed * 100) / (PROGRESS_MAX_MS / 1000))) : 0;

  const ratioOptions: { value: Ratio; label: string }[] = [
    { value: "1024x1024", label: t.tool.ratios.square },
    { value: "1024x1792", label: t.tool.ratios.portrait },
    { value: "1792x1024", label: t.tool.ratios.landscape },
  ];

  const examplePrompt =
    "A sunlit kitchen counter at noon, a ceramic bowl of lemons, 35mm photograph, soft shadows, no text";

  // The soft offer at the wait: the kit's light line under the progress, on
  // the first free run too, with this job's own wait estimate beside the paid
  // path's. It renders nothing while either number is unknown.
  const waitCompare =
    state.kind === "working"
      ? {
          freeSeconds: 15,
          paidSeconds: 3,
          href: OFFER_HREF,
          id: OFFER_ID,
          button: OFFER_BUTTON,
          terms: OFFER_TERMS,
          dismissLabel: t.paywall.waitDismiss,
          variant: "wait" as const,
          moment: "wait" as const,
          experiment: { id: "zimage-entry-offer" },
        }
      : null;

  // The strong offer after the result: the free plan's real limit beside what
  // the entry plan adds, at the export control.
  const resultOffer =
    state.kind === "done"
      ? {
          title: t.paywall.offerTitle,
          bullets: t.paywall.offerBullets,
          href: OFFER_HREF,
          id: OFFER_ID,
          button: OFFER_BUTTON,
          terms: OFFER_TERMS,
          variant: "result" as const,
          moment: "result" as const,
          experiment: { id: "zimage-entry-offer" },
        }
      : null;

  const sheet = resultSheetDismissed ? null : resultOffer;

  return (
    <div
      className="tool"
      id="tool"
      data-capability="prompt-image-generation"
      data-operation="prompt-image-generation"
      data-state={status}
      data-error={code ? code : undefined}
      data-task-reason={code ? code : undefined}
    >
      <div className="tool__panel">
        <label className="tool__label" htmlFor="z-prompt">
          {t.tool.promptLabel}
        </label>
        <textarea
          id="z-prompt"
          name="prompt"
          data-input="prompt"
          ref={inputRef}
          className="tool__textarea"
          value={prompt}
          placeholder={t.tool.promptPlaceholder}
          rows={4}
          maxLength={2000}
          onChange={(e) => setPrompt(e.target.value)}
          aria-describedby="z-prompt-hint"
        />
        <p className="tool__hint" id="z-prompt-hint">
          {t.tool.promptHint}
        </p>

        <fieldset className="tool__ratios">
          <legend className="tool__label">{t.tool.ratioLabel}</legend>
          <div className="tool__ratio-row">
            {ratioOptions.map((opt) => (
              <label key={opt.value} className="ratio">
                <input
                  type="radio"
                  name="z-ratio"
                  value={opt.value}
                  checked={ratio === opt.value}
                  onChange={() => setRatio(opt.value)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="tool__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={onClickPrimary}
            aria-disabled={!ready || working}
            aria-busy={working}
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setShowExample((v) => !v)}
            aria-expanded={showExample}
          >
            {showExample ? t.tool.exampleClear : t.tool.exampleLabel}
          </button>
        </div>

        {showExample && (
          <div className="tool__example">
            <p className="tool__example-text">{examplePrompt}</p>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                setPrompt(examplePrompt);
                inputRef.current?.focus();
              }}
            >
              {t.tool.exampleUse}
            </button>
          </div>
        )}

        {state.kind === "error" && (
          <p className="tool__error" role="alert">
            {state.message}
          </p>
        )}
      </div>

      <div className="tool__result" data-state={state.kind === "done" ? "done" : state.kind}>
        {state.kind === "idle" && <p className="tool__placeholder">{t.tool.noResult}</p>}

        {state.kind === "working" && (
          <div className="tool__working">
            <p className="tool__working-title">{t.tool.working}</p>
            <div
              className="tool__progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              aria-label={t.tool.working}
            >
              <span className="tool__progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <p className="tool__working-line">
              {elapsed}s — {t.paywall.waitLine}
            </p>
            <WaitCompare {...waitCompare} />
          </div>
        )}

        {state.kind === "done" && (
          <figure className="tool__figure">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="tool__image"
              src={state.url}
              alt={t.tool.resultAlt}
              width={state.ratio === "1792x1024" ? 1792 : 1024}
              height={state.ratio === "1024x1792" ? 1792 : 1024}
            />
            <figcaption className="tool__caption">
              <span className="tool__caption-prompt">{state.prompt}</span>
              <span className="tool__caption-meta">
                {state.ratio.replace("x", "×")}
                {state.remaining !== null ? ` · ${state.remaining} ${t.tool.remaining}` : ""}
              </span>
            </figcaption>
            <div className="tool__result-actions">
              <a
                className="btn btn--primary"
                href={state.url}
                download="z-image.png"
                data-shipsite-download="image"
              >
                {t.tool.downloadImage}
              </a>
              <button type="button" className="btn btn--secondary" onClick={copyPrompt}>
                {t.tool.copyPrompt}
              </button>
              <button type="button" className="btn btn--ghost" onClick={copyShare}>
                {shareCopied ? t.tool.shareCopied : t.tool.share}
              </button>
            </div>
            <OfferCard {...resultOffer} onDismiss={() => setResultSheetDismissed(true)} />
          </figure>
        )}

        {/* Phone: the same one offer as a bottom sheet under the download. */}
        {sheet && sheetReady ? (
          <BottomSheet keepClear=".tool__result-actions">
            <OfferCard
              {...sheet}
              variant="bottom-sheet"
              onDismiss={() => setResultSheetDismissed(true)}
            />
          </BottomSheet>
        ) : null}
      </div>

      <PaywallMoments />
    </div>
  );
}
