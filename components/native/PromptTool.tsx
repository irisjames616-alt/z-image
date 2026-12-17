"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";
import { getEntryOffer } from "@/lib/pricing";
import {
  PaywallMoments,
  WaitCompare,
  OfferCard,
  type PaywallOffer,
  type OfferCardProps,
  type WaitCompareProps,
} from "@/components/Paywall";

type Ratio = "1024x1024" | "1024x1792" | "1792x1024";

type ToolState =
  | { kind: "idle" }
  | { kind: "working"; id: string; startedAt: number }
  | { kind: "done"; url: string; id: string; prompt: string; ratio: Ratio; remaining: number | null }
  | { kind: "error"; message: string; code: string };

const GENERATE_URL = "/api/generate";
const POLL_MS = 2500;
const PROGRESS_MAX_MS = 90_000;

/** The contract's measured wait for a free run (15s) and on the entry plan (3s). */
const FREE_SECONDS = 15;
const PAID_SECONDS = 3;

const OFFER = getEntryOffer();
const OFFER_ID = OFFER?.id ?? "";
const OFFER_HREF = OFFER?.href ?? "/pricing/";
const OFFER_BUTTON = OFFER?.button ?? "";
const OFFER_TERMS = OFFER?.terms ?? "";

export function PromptTool({ t, initialPrompt = "" }: { t: UiStrings; initialPrompt?: string }) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [ratio, setRatio] = useState<Ratio>("1024x1024");
  const [state, setState] = useState<ToolState>({ kind: "idle" });
  const [remaining, setRemaining] = useState<number | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [waitShown, setWaitShown] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [waitDismissed, setWaitDismissed] = useState(false);
  const [offerDismissed, setOfferDismissed] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const jobRef = useRef<{ id: string; prompt: string; ratio: Ratio } | null>(null);

  const trimmed = prompt.trim();
  const ready = trimmed.length >= 2 && trimmed.length <= 2000;
  const working = state.kind === "working";

  const clearTimer = useCallback(() => {
    setWaitShown(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimer(), [clearTimer]);

  const poll = useCallback(
    (id: string, startedAt: number) => {
      clearTimer();
      timerRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`${GENERATE_URL}?id=${encodeURIComponent(id)}`, {
            headers: { accept: "application/json" },
          });
          if (!res.ok) {
            if (res.status === 404) {
              // Job not visible yet — keep polling a little longer.
              poll(id, startedAt);
              return;
            }
            const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
            track("task_error", {
              operation: "prompt-image-generation",
              error_code: body?.error?.code ?? "error",
              retry: true,
            });
            setState({
              kind: "error",
              message: body?.error?.message ?? t.errors.generic,
              code: body?.error?.code ?? "error",
            });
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
            track("task_complete", { operation: "prompt-image-generation" });
            return;
          }
          poll(id, startedAt);
        } catch {
          poll(id, startedAt);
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
    setOfferDismissed(false);
    setState({ kind: "working", id, startedAt });
    track("task_start", { operation: "prompt-image-generation", ratio });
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
        const code = data?.error?.code ?? "error";
        const message =
          data?.error?.message ??
          (code === "usage_exhausted" || code === "quota_exhausted"
            ? t.errors.quota
            : code === "api_key_missing" || code === "zimage_api_not_connected"
              ? t.errors.apiKeyMissing
              : code === "rate_limited"
                ? t.errors.rateLimit
                : t.errors.generic);
        track("task_error", { operation: "prompt-image-generation", error_code: code });
        setState({ kind: "error", message, code });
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
        track("task_complete", { operation: "prompt-image-generation" });
        return;
      }
      poll(jobId, startedAt);
    } catch {
      track("task_error", { operation: "prompt-image-generation", error_code: "network" });
      setState({ kind: "error", message: t.errors.network, code: "network" });
    }
  }, [poll, ready, ratio, t.errors, trimmed, working]);

  // Primary button: not ready shows aria-disabled + a label naming what is
  // missing, ready shows the verb, working shows progress in place.
  const primaryLabel = !ready ? t.tool.notReady : working ? t.tool.working : t.tool.ready;

  const onClickPrimary = () => {
    if (!ready) {
      inputRef.current?.focus();
      return;
    }
    if (working) return;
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
  // path's. It renders nothing while either number is unknown or the paid
  // path is not faster.
  const waitOffer: PaywallOffer = {
    id: OFFER_ID,
    tierId: OFFER_ID,
    button: OFFER_BUTTON,
    terms: OFFER_TERMS,
    href: OFFER_HREF,
  };

  // The strong offer after the result: the free plan's real limits beside what
  // the entry plan adds, at the export control. Never both offers at once.
  const resultOffer: OfferCardProps =
    state.kind === "done" && !offerDismissed
      ? {
          moment: "result",
          offer: waitOffer,
          title: t.paywall.offerTitle,
          bullets: t.paywall.offerBullets,
          workaround: t.paywall.limitWorkaround,
        }
      : null;

  const status = state.kind === "idle" ? "idle" : state.kind;
  const errorCode = state.kind === "error" ? state.code : "";

  return (
    <div
      className="tool"
      id="tool"
      data-capability="prompt-image-generation"
      data-operation="prompt-image-generation"
      data-state={status}
      data-error={errorCode || undefined}
      data-task-reason={errorCode || undefined}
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

      <div className="tool__result" data-state={status}>
        {state.kind === "idle" && <p className="tool__placeholder">{t.tool.noResult}</p>}

        {state.kind === "working" && (
          <div className="tool__working" data-state="working">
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
            {waitCompare ? <WaitCompare {...waitCompare} onDismiss={() => setWaitDismissed(true)} /> : null}
          </div>
        )}

        {state.kind === "done" && (
          <figure className="tool__figure" data-state="done">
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
            {resultOffer ? <OfferCard {...resultOffer} onDismiss={() => setOfferDismissed(true)} /> : null}
          </figure>
        )}
      </div>

      <p className="tool__note">{t.tool.note}</p>
      <PaywallMoments />
    </div>
  );
}
