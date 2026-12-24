import { useCallback, useEffect, useState } from "react";
import {
  EXTERNAL_FIQH_API_URL,
  FIQH_DATA_SOURCE,
  FIQH_ISSUES,
} from "../data/fiqhIssues.ts";
import type { FiqhDatasetResponse, FiqhIssue } from "../types/fiqh.ts";

interface UseFiqhDataResult {
  issues: FiqhIssue[];
  sourceLabel: string;
  isLoading: boolean;
  error: string | null;
  reload: () => void;
}

function isValidIssueList(items: unknown): items is FiqhIssue[] {
  return (
    Array.isArray(items) &&
    items.every((item) => {
      if (!item || typeof item !== "object") return false;
      const record = item as Record<string, unknown>;
      return (
        typeof record.id === "string" &&
        typeof record.title === "string" &&
        typeof record.category === "string" &&
        Array.isArray(record.opinions) &&
        record.opinions.length === 4
      );
    })
  );
}

/**
 * Loads the embedded FIQH_ISSUES constant array immediately with zero external
 * dependencies. When EXTERNAL_FIQH_API_URL is later populated with a real API
 * endpoint, this hook fetches from it and gracefully falls back to FIQH_ISSUES.
 */
export function useFiqhData(): UseFiqhDataResult {
  const [issues, setIssues] = useState<FiqhIssue[]>(FIQH_ISSUES);
  const [sourceLabel, setSourceLabel] = useState<string>(FIQH_DATA_SOURCE);
  const [isLoading, setIsLoading] = useState<boolean>(
    Boolean(EXTERNAL_FIQH_API_URL)
  );
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const reload = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!EXTERNAL_FIQH_API_URL) {
      setIssues(FIQH_ISSUES);
      setSourceLabel(FIQH_DATA_SOURCE);
      setIsLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function loadFromExternalApi(url: string) {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = (await response.json()) as FiqhDatasetResponse;
        if (!isValidIssueList(data?.issues)) {
          throw new Error("Invalid fiqh dataset format");
        }
        if (!cancelled) {
          setIssues(data.issues);
          setSourceLabel(data.source || FIQH_DATA_SOURCE);
          setIsLoading(false);
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        // Gracefully keep embedded FIQH_ISSUES available even if external API fails
        if (!cancelled) {
          setIssues(FIQH_ISSUES);
          setSourceLabel(FIQH_DATA_SOURCE);
          setIsLoading(false);
        }
      }
    }

    loadFromExternalApi(EXTERNAL_FIQH_API_URL);

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [reloadTick]);

  return { issues, sourceLabel, isLoading, error, reload };
}
