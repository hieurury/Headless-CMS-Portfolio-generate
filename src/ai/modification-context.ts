import type { GenerateLayoutDto } from './dto/generate-layout.dto';
import type { IntentResult } from './intent/intent-resolver';
import { buildSemanticLayoutMap } from './layout-map';
/**
 * Builds the modification context block.
 * Path A (surgical): enforced for text-only, style-adjust, single-section changes.
 * Path B (full rebuild): allowed only for full-redesign or multi-section overhauls.
 */
export function buildModificationContext(
  dto: GenerateLayoutDto,
  intent: IntentResult,
): string {
  const sections =
    (dto.currentLayout as { sections?: unknown[] })?.sections ?? [];
  const map = buildSemanticLayoutMap(sections);
  const isSurgical = intent.changeType !== 'full-redesign';

  if (isSurgical) {
    // ── OPTION A ONLY: Surgical tool-based modification ────────────────────
    return (
      `═══════════════════════════════════════════════════\n` +
      `MODIFICATION MODE — SURGICAL (targeted change only)\n` +
      `═══════════════════════════════════════════════════\n\n` +
      `Target of change: "${intent.modificationTarget || 'as described by user'}"\n` +
      `Change scope: ${intent.changeType}\n\n` +
      `CURRENT LAYOUT SEMANTIC MAP:\n` +
      `${map}\n\n` +
      `YOUR TASK: Use the "generate-layout" TOOL with a "modifications" array.\n` +
      `DO NOT return a full {sections:[...]} JSON — apply surgical patches only.\n\n` +
      `Available modification types:\n` +
      `  - "UPDATE"     → replace the entire target node with newNode\n` +
      `  - "ADD_CHILD"  → append newNode inside the target node's children\n` +
      `  - "ADD_BEFORE" → insert newNode immediately before the target node\n` +
      `  - "ADD_AFTER"  → insert newNode immediately after the target node\n` +
      `  - "DELETE"     → remove the target node from the tree\n\n` +
      `RULES:\n` +
      `- Change ONLY the target node(s) — keep everything else IDENTICAL\n` +
      `- Do NOT add new sections unless user explicitly requested it\n` +
      `- Do NOT remove sections unless user explicitly requested it\n` +
      `- Obey all BLOCK SYSTEM rules (valid types, exact child counts, no children on atoms)`
    );
  } else {
    // ── OPTION B: Full rebuild (only for full-redesign scope) ──────────────
    return (
      `═══════════════════════════════════════════════════\n` +
      `MODIFICATION MODE — FULL REDESIGN\n` +
      `═══════════════════════════════════════════════════\n\n` +
      `User requested a full redesign. You may return a complete new {sections:[...]} JSON.\n\n` +
      `CURRENT LAYOUT SEMANTIC MAP (for reference — preserve nav link labels):\n` +
      `${map}\n\n` +
      `RULES:\n` +
      `- Keep all nav link labels and hrefs from the current layout\n` +
      `- Apply the Section Blueprints above for the new design\n` +
      `- Be creative — this is a full redesign, not an incremental patch`
    );
  }
}
