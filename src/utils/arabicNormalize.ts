const ARABIC_DIACRITICS_REGEX = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL_REGEX = /\u0640/g;
const ARABIC_PUNCTUATION_REGEX = /[\u060C\u061B\u061F\u066A-\u066D\u06D4«»﴿﴾]/g;

/**
 * Normalizes a single character for Arabic search comparison.
 * Returns empty string for diacritics/tatweel, space for punctuation.
 */
function normalizeArabicChar(ch: string): string {
  if (ARABIC_DIACRITICS_REGEX.test(ch)) {
    ARABIC_DIACRITICS_REGEX.lastIndex = 0;
    return "";
  }
  if (ch === "\u0640") return "";
  if (ch === "أ" || ch === "إ" || ch === "آ" || ch === "ٱ") return "ا";
  if (ch === "ة") return "ه";
  if (ch === "ى" || ch === "ئ") return "ي";
  if (ch === "ؤ") return "و";
  if (ARABIC_PUNCTUATION_REGEX.test(ch)) {
    ARABIC_PUNCTUATION_REGEX.lastIndex = 0;
    return " ";
  }
  if (!/[\u0621-\u064A\u0660-\u0669a-zA-Z0-9\s]/.test(ch)) return " ";
  return ch.toLowerCase();
}

/**
 * Normalizes Arabic text for resilient search matching across classical
 * Arabic and Egyptian colloquial queries (removes diacritics & punctuation,
 * unifies hamza, teh marbuta/ha, and ya/alef maksura).
 */
export function normalizeArabic(input: string): string {
  return input
    .replace(ARABIC_DIACRITICS_REGEX, "")
    .replace(TATWEEL_REGEX, "")
    .replace(ARABIC_PUNCTUATION_REGEX, " ")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/[^\u0621-\u064A\u0660-\u0669a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Splits original Arabic text into highlighted and non-highlighted segments
 * matching the normalized query words while preserving original diacritics and spelling.
 */
export function getArabicHighlightSegments(
  originalText: string,
  query: string
): HighlightSegment[] {
  const normalizedQuery = normalizeArabic(query);
  if (!normalizedQuery || !originalText) {
    return [{ text: originalText, highlighted: false }];
  }

  const terms = Array.from(
    new Set(normalizedQuery.split(" ").filter((t) => t.length >= 2))
  );
  if (terms.length === 0) {
    return [{ text: originalText, highlighted: false }];
  }

  // Build normalized string while keeping a map back to original character indices
  let normStr = "";
  const indexMap: number[] = [];
  for (let i = 0; i < originalText.length; i += 1) {
    const mapped = normalizeArabicChar(originalText[i]);
    if (mapped) {
      normStr += mapped;
      indexMap.push(i);
    }
  }

  const ranges: [number, number][] = [];
  for (const term of terms) {
    let startIdx = 0;
    while (startIdx < normStr.length) {
      const found = normStr.indexOf(term, startIdx);
      if (found === -1) break;
      const origStart = indexMap[found];
      const lastNormIdx = found + term.length - 1;
      let origEnd = indexMap[lastNormIdx] + 1;
      // Include trailing Arabic diacritics attached to the final matched letter
      while (
        origEnd < originalText.length &&
        /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/.test(
          originalText[origEnd]
        )
      ) {
        origEnd += 1;
      }
      ranges.push([origStart, origEnd]);
      startIdx = found + term.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text: originalText, highlighted: false }];
  }

  // Sort and merge overlapping ranges
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [ranges[0]];
  for (let i = 1; i < ranges.length; i += 1) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push(curr);
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({
        text: originalText.slice(cursor, start),
        highlighted: false,
      });
    }
    segments.push({
      text: originalText.slice(start, end),
      highlighted: true,
    });
    cursor = end;
  }
  if (cursor < originalText.length) {
    segments.push({
      text: originalText.slice(cursor),
      highlighted: false,
    });
  }

  return segments;
}
