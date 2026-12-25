import type { FiqhIssue, MadhabKey, MadhabOpinion } from "../types/fiqh.ts";

export function getOpinionAudioFilename(
  issueId: string,
  madhabKey: MadhabKey
): string {
  return `/audio/${issueId}-${madhabKey}.mp3`;
}

export function buildOpinionReadingText(opinion: MadhabOpinion): string {
  const madhabLabel = opinion.madhabName.startsWith("المذهب ")
    ? opinion.madhabName
    : `مذهب ${opinion.madhabName}`;
  const cleanSummary = opinion.rulingSummary.trim().replace(/\.$/, "");
  const cleanExplanation = opinion.explanation.trim().replace(/\.$/, "");
  const cleanEvidence = opinion.evidenceText.trim().replace(/\.$/, "");
  return `${madhabLabel}: ${cleanSummary}. ${cleanExplanation}. الدليل: ${cleanEvidence}.`;
}

export function formatSingleOpinionAudioExport(
  issueId: string,
  issueTitle: string,
  opinion: MadhabOpinion
): string {
  const filename = getOpinionAudioFilename(issueId, opinion.madhabKey);
  const script = buildOpinionReadingText(opinion);
  return [
    `المسألة: ${issueTitle}`,
    `المذهب: ${opinion.madhabName}`,
    `اسم الملف المقترح: ${filename}`,
    `نص القراءة الصوتية:`,
    script,
  ].join("\n");
}

export function formatIssueAudioExport(issue: FiqhIssue): string {
  const lines: string[] = [
    `==============================`,
    `المسألة: ${issue.title} (${issue.id})`,
    `التصنيف: ${issue.category}`,
    `==============================`,
  ];

  for (const opinion of issue.opinions) {
    lines.push("");
    lines.push(`اسم الملف المقترح: ${getOpinionAudioFilename(issue.id, opinion.madhabKey)}`);
    lines.push(`المذهب: ${opinion.madhabName}`);
    lines.push(`النص: ${buildOpinionReadingText(opinion)}`);
  }

  return lines.join("\n");
}

export function formatAllIssuesAudioExport(issues: FiqhIssue[]): string {
  return issues.map((issue) => formatIssueAudioExport(issue)).join("\n\n");
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy (needed on some iOS Safari / iframe contexts)
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand("copy");
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
