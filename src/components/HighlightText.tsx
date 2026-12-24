import { getArabicHighlightSegments } from "../utils/arabicNormalize.ts";

interface HighlightTextProps {
  text: string;
  query?: string;
}

export function HighlightText({ text, query = "" }: HighlightTextProps) {
  if (!query.trim()) {
    return <>{text}</>;
  }

  const segments = getArabicHighlightSegments(text, query);
  if (segments.length === 1 && !segments[0].highlighted) {
    return <>{text}</>;
  }

  return (
    <>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark
            key={index}
            className="rounded-sm bg-[var(--highlight-bg)] px-0.5 text-inherit"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </>
  );
}
