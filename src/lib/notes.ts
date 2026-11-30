/**
 * Notes storage and export utilities
 */

import { NoteBlock } from "./ai";

export interface LectureNote {
  id: string;
  classId: string;
  className: string;
  teacher: string;
  date: string;
  blocks: NoteBlock[];
  summary?: string;
}

/**
 * Export notes as Markdown
 */
export function notesToMarkdown(note: LectureNote): string {
  let md = `# ${note.className} — Lecture Notes\n\n`;
  md += `**Date:** ${note.date}\n`;
  md += `**Teacher:** ${note.teacher}\n\n`;
  md += "---\n\n";

  note.blocks.forEach((block) => {
    switch (block.type) {
      case "heading":
        md += `# ${block.content}\n\n`;
        break;
      case "subheading":
        md += `## ${block.content}\n\n`;
        break;
      case "bullet":
        md += `- ${block.content}\n`;
        break;
      case "definition":
        md += `> **${block.term || "Term"}:** ${block.content}\n\n`;
        break;
      case "keypoint":
        md += `> **Key Point:** ${block.content}\n\n`;
        break;
    }
  });

  if (note.summary) {
    md += `\n---\n\n## Summary\n\n${note.summary}\n`;
  }

  return md;
}

/**
 * Download notes as a file
 */
export function downloadNotesAsMarkdown(note: LectureNote): void {
  const markdown = notesToMarkdown(note);
  const blob = new Blob([markdown], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${note.className.toLowerCase().replace(/\s+/g, "-")}-notes.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Save notes to local storage
 */
export function saveNotes(note: LectureNote): void {
  const existing = getSavedNotes();
  const index = existing.findIndex((n) => n.id === note.id);
  if (index >= 0) {
    existing[index] = note;
  } else {
    existing.push(note);
  }
  localStorage.setItem("ustaad-ai-notes", JSON.stringify(existing));
}

/**
 * Get all saved notes from local storage
 */
export function getSavedNotes(): LectureNote[] {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem("ustaad-ai-notes");
  return stored ? JSON.parse(stored) : [];
}

/**
 * Search notes by keyword
 */
export function searchNotes(notes: LectureNote[], query: string): LectureNote[] {
  const lowerQuery = query.toLowerCase();
  return notes.filter(
    (note) =>
      note.className.toLowerCase().includes(lowerQuery) ||
      note.blocks.some((block) => block.content.toLowerCase().includes(lowerQuery)) ||
      (note.summary && note.summary.toLowerCase().includes(lowerQuery))
  );
}
