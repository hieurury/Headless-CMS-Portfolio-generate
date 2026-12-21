export const extractText = (blocks: any[]): string => {
  if (!Array.isArray(blocks)) return '';
  return blocks
    .map((block) => {
      const inlineText = Array.isArray(block.content)
        ? block.content.map((c: any) => c.text ?? '').join('')
        : '';
      const childText = block.children ? extractText(block.children) : '';
      return `${inlineText} ${childText}`;
    })
    .join(' ');
};
/**
 * Tính toán thời gian đọc (phút) từ nội dung BlockNote JSON.
 * Sử dụng tốc độ đọc trung bình: 200 từ/phút.
 */
export function calculateReadingTime(blockNoteContent: any): number {
  if (!blockNoteContent) return 0;

  // BlockNote lưu dạng mảng block ở root hoặc trong layout.sections
  const blocks = Array.isArray(blockNoteContent)
    ? blockNoteContent
    : (blockNoteContent?.sections ?? []);

  const fullText = extractText(blocks).trim();
  const wordCount = fullText.split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(wordCount / 200);
  return minutes > 0 ? minutes : 1;
}
