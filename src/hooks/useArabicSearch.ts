import { useMemo } from "react";
import Fuse from "fuse.js";
import type { FiqhCategory, FiqhIssue } from "../types/fiqh.ts";
import { normalizeArabic } from "../utils/arabicNormalize.ts";

export type ActiveFilter = FiqhCategory | "الكل" | "المفضلة";

const PREFERRED_CATEGORY_ORDER: FiqhCategory[] = [
  "عقيدة وآداب",
  "البدع في عصرنا اليوم",
  "قضايا طبية معاصرة",
  "معاملات مالية",
  "تقنية ورقمية",
  "آداب وأخلاق",
  "أسرة ومرأة",
  "فنون وترفيه",
  "عادات ومجتمع",
  "عبادات وطهارة",
];

interface IndexedFiqhIssue {
  issue: FiqhIssue;
  normalizedTitle: string;
  normalizedKeywords: string[];
  normalizedSummary: string;
  normalizedCategory: string;
  normalizedOpinions: string;
  normalizedAll: string;
}

export function useArabicSearch(
  issues: FiqhIssue[],
  query: string,
  activeFilter: ActiveFilter,
  favoriteIds: string[]
): { results: FiqhIssue[]; categories: ActiveFilter[] } {
  const categories = useMemo<ActiveFilter[]>(() => {
    const present = new Set<FiqhCategory>();
    for (const issue of issues) {
      present.add(issue.category);
    }
    const ordered = PREFERRED_CATEGORY_ORDER.filter((cat) => present.has(cat));
    for (const cat of present) {
      if (!ordered.includes(cat)) {
        ordered.push(cat);
      }
    }
    return ["الكل", "المفضلة", ...ordered];
  }, [issues]);

  const indexed = useMemo<IndexedFiqhIssue[]>(() => {
    return issues.map((issue) => {
      const normalizedTitle = normalizeArabic(issue.title);
      const normalizedKeywords = issue.keywords.map(normalizeArabic);
      const normalizedSummary = normalizeArabic(issue.summary);
      const normalizedCategory = normalizeArabic(issue.category);
      const normalizedOpinions = issue.opinions
        .map((op) =>
          normalizeArabic(
            `${op.madhabName} ${op.imamName} ${op.rulingSummary} ${op.explanation} ${op.evidenceText} ${op.evidenceSource}`
          )
        )
        .join(" ");

      const normalizedAll = [
        normalizedTitle,
        normalizedKeywords.join(" "),
        normalizedCategory,
        normalizedSummary,
        normalizedOpinions,
      ].join(" ");

      return {
        issue,
        normalizedTitle,
        normalizedKeywords,
        normalizedSummary,
        normalizedCategory,
        normalizedOpinions,
        normalizedAll,
      };
    });
  }, [issues]);

  const fuse = useMemo(() => {
    return new Fuse(indexed, {
      keys: [
        { name: "normalizedTitle", weight: 0.38 },
        { name: "normalizedKeywords", weight: 0.28 },
        { name: "normalizedOpinions", weight: 0.18 },
        { name: "normalizedSummary", weight: 0.1 },
        { name: "normalizedCategory", weight: 0.06 },
      ],
      threshold: 0.36,
      ignoreLocation: true,
      minMatchCharLength: 2,
    });
  }, [indexed]);

  const results = useMemo(() => {
    const normalizedQuery = normalizeArabic(query);

    let matched: FiqhIssue[];
    if (!normalizedQuery) {
      matched = issues;
    } else {
      const tokens = normalizedQuery.split(" ").filter((t) => t.length >= 2);

      // 1. Direct phrase match across title, keywords, category, summary, opinions & evidence
      const phraseMatches = indexed
        .filter((item) => item.normalizedAll.includes(normalizedQuery))
        .map((item) => item.issue);

      // 2. Multi-word sentence match (all meaningful words present anywhere in the issue)
      const tokenMatches =
        tokens.length > 1
          ? indexed
              .filter((item) =>
                tokens.every((token) => item.normalizedAll.includes(token))
              )
              .map((item) => item.issue)
          : [];

      // 3. Fuzzy fallback via Fuse.js
      const fuzzyMatches = fuse.search(normalizedQuery).map((r) => r.item.issue);

      const seen = new Set<string>();
      matched = [];
      for (const issue of [...phraseMatches, ...tokenMatches, ...fuzzyMatches]) {
        if (!seen.has(issue.id)) {
          seen.add(issue.id);
          matched.push(issue);
        }
      }
    }

    if (activeFilter === "الكل") {
      return matched;
    }
    if (activeFilter === "المفضلة") {
      const favSet = new Set(favoriteIds);
      return matched.filter((issue) => favSet.has(issue.id));
    }
    return matched.filter((issue) => issue.category === activeFilter);
  }, [issues, indexed, fuse, query, activeFilter, favoriteIds]);

  return { results, categories };
}
