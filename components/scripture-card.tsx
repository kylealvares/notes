'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { TranslationKey, VerseItem } from '@/lib/bible';

const STORAGE_KEY = 'bible-translation';
const SYNC_EVENT = 'bible-translation-change';

interface ScriptureCardProps {
  reference: string;
  passages: Record<TranslationKey, VerseItem[]>;
  note?: string;
}

export function ScriptureCard({
  reference,
  passages,
  note,
}: ScriptureCardProps) {
  const translations = Object.keys(passages) as TranslationKey[];
  const [selected, setSelected] = useState<TranslationKey>(translations[0]);
  const [copied, setCopied] = useState(false);

  const tablistRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // Smooth height tracking for changing verse lengths across translations
  const contentOuterRef = useRef<HTMLDivElement>(null);
  const contentInnerRef = useRef<HTMLQuoteElement>(null);
  const [contentHeight, setContentHeight] = useState<number | undefined>(
    undefined
  );
  const [heightReady, setHeightReady] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(
      STORAGE_KEY
    ) as TranslationKey | null;
    if (saved && translations.includes(saved)) {
      setSelected(saved);
    }

    const handleSync = (e: Event) => {
      const next = (e as CustomEvent<TranslationKey>).detail;
      if (translations.includes(next)) {
        setSelected(next);
      }
    };

    window.addEventListener(SYNC_EVENT, handleSync);
    return () => window.removeEventListener(SYNC_EVENT, handleSync);
  }, []);

  const updateIndicator = () => {
    const tablist = tablistRef.current;
    const activeEl = tabRefs.current[selected];
    if (!tablist || !activeEl) return;

    const listRect = tablist.getBoundingClientRect();
    const tabRect = activeEl.getBoundingClientRect();

    setIndicator({
      left: tabRect.left - listRect.left,
      width: tabRect.width,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    updateIndicator();
  }, [selected, translations.length]);

  useEffect(() => {
    const tablist = tablistRef.current;
    if (!tablist || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(updateIndicator);
    observer.observe(tablist);
    return () => observer.disconnect();
  }, [selected]);

  useLayoutEffect(() => {
    const inner = contentInnerRef.current;
    if (!inner) return;

    const measure = () => {
      setContentHeight(inner.getBoundingClientRect().height);
    };

    measure();
    const frame = requestAnimationFrame(() => setHeightReady(true));

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(inner);
      return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
      };
    }

    return () => cancelAnimationFrame(frame);
  }, [selected, passages]);

  const handleSelect = (translation: TranslationKey) => {
    setSelected(translation);
    window.localStorage.setItem(STORAGE_KEY, translation);
    window.dispatchEvent(
      new CustomEvent<TranslationKey>(SYNC_EVENT, { detail: translation })
    );
  };

  const activeVerses = passages[selected] ?? [];

  const handleCopy = async () => {
    const formatted = `${reference} (${selected})\n${activeVerses
      .map((v) => `${v.verse} ${v.text}`)
      .join(' ')}`;
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <figure className="my-4 not-prose overflow-hidden rounded-lg border border-fd-border bg-fd-card">
      <figcaption className="flex items-center justify-between gap-3 border-b border-fd-border/60 bg-fd-muted/30 px-4 py-2">
        <span className="text-sm font-semibold tracking-tight text-fd-foreground">
          {reference}
        </span>

        <div className="flex items-center gap-2">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label="Bible translation"
            className="relative inline-flex items-center rounded-md border border-fd-border/70 bg-fd-background/50 p-0.5"
          >
            <span
              aria-hidden="true"
              style={{
                transform: `translateX(${indicator.left}px)`,
                width: `${indicator.width}px`,
              }}
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-[4px] bg-fd-primary shadow-2xs ${
                indicator.ready
                  ? 'opacity-100 transition-[transform,width] duration-200 ease-out'
                  : 'opacity-0'
              }`}
            />

            {translations.map((translation) => {
              const isActive = translation === selected;
              return (
                <button
                  key={translation}
                  ref={(el) => {
                    tabRefs.current[translation] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelect(translation)}
                  className={`relative z-10 rounded-[4px] px-2.5 py-1 text-xs font-medium leading-none tracking-wide transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'text-fd-primary-foreground'
                      : 'text-fd-muted-foreground hover:text-fd-foreground'
                  }`}
                >
                  {translation}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy passage"
            title="Copy passage"
            className="inline-flex size-6 items-center justify-center rounded-md text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground cursor-pointer"
          >
            {copied ? (
              <Check className="size-3.5 text-fd-primary" />
            ) : (
              <Copy className="size-3.5" />
            )}
          </button>
        </div>
      </figcaption>

      <div
        ref={contentOuterRef}
        style={
          contentHeight !== undefined
            ? { height: `${contentHeight}px` }
            : undefined
        }
        className={`overflow-hidden ${
          heightReady ? 'transition-[height] duration-250 ease-out' : ''
        }`}
      >
        <blockquote
          ref={contentInnerRef}
          key={selected}
          className="m-0 border-none px-4 py-2.5 text-sm font-normal leading-relaxed text-fd-foreground/95 animate-in fade-in duration-200"
        >
          {activeVerses.map(({ verse, text }) => (
            <React.Fragment key={verse}>
              <sup className="mr-0.5 select-none font-sans text-[0.7em] font-semibold text-fd-primary">
                {verse}
              </sup>
              <span>{text} </span>
            </React.Fragment>
          ))}
        </blockquote>
      </div>

      {note && (
        <div className="border-t border-fd-border/50 bg-fd-muted/20 px-4 py-1.5 text-[11px] text-fd-muted-foreground">
          {note}
        </div>
      )}
    </figure>
  );
}