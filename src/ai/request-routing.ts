import type { GenerateLayoutDto } from './dto/generate-layout.dto';
import type { IntentResult } from './intent/intent-resolver';
/** Route decision for fast mode */
type RouteKind = 'layout' | 'copy+layout' | 'modify';

/** Language tag detected from user prompt */
export type Lang = 'vi' | 'en';
export function classifyRequest(
  dto: Pick<GenerateLayoutDto, 'currentLayout' | 'prompt'>,
  intent?: Pick<IntentResult, 'requestType'>,
): RouteKind {
  if (!intent) throw new Error('Missing AI intent');
  if (dto.currentLayout) return 'modify';
  if (intent.requestType === 'copy-only') return 'copy+layout';
  return 'layout';
}
/**
 * Detect user language from prompt.
 * Checks for Vietnamese diacritical characters — if found, returns 'vi'.
 */
export function detectLang(prompt: string): Lang {
  // Vietnamese-specific diacritics not found in other latin scripts
  return /[àáâãèéêìíòóôõùúýăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỷỹỵ]/i.test(
    prompt,
  )
    ? 'vi'
    : 'en';
}
