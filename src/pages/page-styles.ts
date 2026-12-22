import { compileLayoutCss } from '@cms/layout-core/compiler';
import { STYLE_VERSION } from '@cms/layout-core/version';
import type { Page, PageLayout } from './schemas/page.schema';

// Compile the validated template once, before resolving any Collection entries.
export function compilePageStyles(layout: PageLayout) {
  return {
    compiledCss: compileLayoutCss(layout),
    styleVersion: STYLE_VERSION,
  };
}

export function publishedStyles(
  page: Pick<Page, 'layout' | 'compiledCss' | 'styleVersion'>,
) {
  if (
    page.styleVersion === STYLE_VERSION &&
    typeof page.compiledCss === 'string'
  ) {
    return { compiledCss: page.compiledCss, styleVersion: page.styleVersion };
  }
  // Legacy publications use the same compiler as Publish, without a write on GET.
  return compilePageStyles(page.layout);
}
