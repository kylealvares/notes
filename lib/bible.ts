import bsbRaw from '@/data/bibles/bsb.json';
import asvRaw from '@/data/bibles/asv.json';
import kjvRaw from '@/data/bibles/kjv.json';
import webRaw from '@/data/bibles/web.json';

export interface VerseItem {
  verse: number;
  text: string;
}

interface HelloAoContentItem {
  type: string;
  number?: number;
  content?: Array<string | { text?: string }>;
}

interface HelloAoChapter {
  chapter?: {
    number?: number;
    content?: HelloAoContentItem[];
  };
}

interface HelloAoBook {
  id?: string;
  name?: string;
  commonName?: string;
  title?: string;
  chapters?: HelloAoChapter[];
}

interface HelloAoCompleteBible {
  books?: HelloAoBook[];
}

const RAW_BIBLES = {
  BSB: bsbRaw as HelloAoCompleteBible,
  ASV: asvRaw as HelloAoCompleteBible,
  KJV: kjvRaw as HelloAoCompleteBible,
  WEB: webRaw as HelloAoCompleteBible,
} as const;

export type TranslationKey = keyof typeof RAW_BIBLES;

function normalizeBookName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ' ').trim();
}

function extractVerseText(items: HelloAoContentItem['content']): string {
  if (!Array.isArray(items)) return '';
  return items
    .map((part) => {
      if (typeof part === 'string') return part;
      if (part && typeof part === 'object' && typeof part.text === 'string') {
        return part.text;
      }
      return '';
    })
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildLookupMap(bible: HelloAoCompleteBible) {
  // Map<normalizedBookKey, Map<chapterNumber, Map<verseNumber, text>>>
  const map = new Map<string, Map<number, Map<number, string>>>();

  for (const book of bible.books ?? []) {
    const chapterMap = new Map<number, Map<number, string>>();

    for (const chapterWrapper of book.chapters ?? []) {
      const chapNum = chapterWrapper.chapter?.number;
      if (typeof chapNum !== 'number') continue;

      const verseMap = new Map<number, string>();
      for (const item of chapterWrapper.chapter?.content ?? []) {
        if (item.type === 'verse' && typeof item.number === 'number') {
          const text = extractVerseText(item.content);
          if (text) verseMap.set(item.number, text);
        }
      }
      chapterMap.set(chapNum, verseMap);
    }

    const keys = [book.name, book.commonName, book.title, book.id].filter(
      (k): k is string => Boolean(k)
    );
    for (const k of keys) {
      map.set(normalizeBookName(k), chapterMap);
    }
  }

  return map;
}

const BIBLE_INDEX: Record<
  TranslationKey,
  Map<string, Map<number, Map<number, string>>>
> = {
  BSB: buildLookupMap(RAW_BIBLES.BSB),
  ASV: buildLookupMap(RAW_BIBLES.ASV),
  KJV: buildLookupMap(RAW_BIBLES.KJV),
  WEB: buildLookupMap(RAW_BIBLES.WEB),
};

function parseReference(reference: string) {
  const match = reference
    .trim()
    .match(/^(\d?\s?[A-Za-z]+(?:\s+[A-Za-z]+)*)\s+(\d+):(\d+)(?:[-–](\d+))?$/);

  if (!match) {
    throw new Error(`Invalid scripture reference: "${reference}"`);
  }

  const [, book, chapter, startVerse, endVerse] = match;
  return {
    bookKey: normalizeBookName(book),
    chapter: Number(chapter),
    start: Number(startVerse),
    end: endVerse ? Number(endVerse) : Number(startVerse),
  };
}

export function getPassage(
  reference: string
): Record<TranslationKey, VerseItem[]> {
  const { bookKey, chapter, start, end } = parseReference(reference);

  const result = {} as Record<TranslationKey, VerseItem[]>;

  for (const key of Object.keys(BIBLE_INDEX) as TranslationKey[]) {
    const verseMap = BIBLE_INDEX[key].get(bookKey)?.get(chapter);
    const verses: VerseItem[] = [];

    if (verseMap) {
      for (let v = start; v <= end; v++) {
        const text = verseMap.get(v);
        if (text) verses.push({ verse: v, text });
      }
    }

    result[key] = verses;
  }

  return result;
}