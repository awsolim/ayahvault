export type StudySource = { id: string; name: string; language: 'ar' | 'en'; provider: string; url: string; passages: number[]; overviews: number[] };
export type StudyBlock = { type: 'heading' | 'paragraph' | 'quote'; text: string; page?: number; parts?: { text: string; emphasis?: 'verse-translation' }[] };
export type StudySection = { id: string; kind: 'overview' | 'passage'; title: string; start?: number; end?: number; text?: string; blocks?: StudyBlock[] };
export type StudyDocument = { source: string; surah: number; original?: string; originalOnly?: boolean; transcription?: boolean; sections: StudySection[] };
export function passageFor(sections: StudySection[], ayah: number) {
  return sections.filter(s => s.kind === 'passage' && s.start !== undefined && s.end !== undefined && s.start <= ayah && s.end >= ayah)
    .sort((a,b) => (a.end! - a.start!) - (b.end! - b.start!))[0];
}
export function sectionReference(surah: number, section: StudySection) {
  return section.start === section.end ? `${surah}:${section.start}` : `${surah}:${section.start}–${section.end}`;
}
