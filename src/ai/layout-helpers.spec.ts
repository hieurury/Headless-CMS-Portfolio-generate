import { classifyRequest, detectLang } from './request-routing';
import { buildLayoutPrompt } from './layout-prompts';
import { computeTopLevelDiff, buildFriendlySummary } from './layout-diff';
import type { IntentResult } from './intent/intent-resolver';

const intent: IntentResult = {
  requestType: 'copy-only',
  userProfession: 'unknown',
  targetSectionIds: [],
  changeType: 'single-section',
  modificationTarget: 'headline',
  toneStyle: 'auto',
  language: 'vi',
};
const dto = { portfolioId: 'site', prompt: 'Đổi tiêu đề' };
const currentLayout = {
  sections: [
    {
      id: 'root-nav',
      type: 'container',
      children: [{ id: 'title-1', type: 'heading' }],
    },
  ],
};
describe('Layout routing and prompts', () => {
  it('prioritizes a current layout over copy-only intent', () => {
    expect(classifyRequest(dto, { requestType: 'create' })).toBe('layout');
    expect(classifyRequest(dto, intent)).toBe('copy+layout');
    expect(classifyRequest({ ...dto, currentLayout }, intent)).toBe('modify');
    expect(detectLang(dto.prompt)).toBe('vi');
  });
  it('preserves history, nested IDs, instructions and original request', () => {
    const edit = { ...dto, currentLayout };
    const prompt = buildLayoutPrompt(edit, intent, 'previous version');
    expect(prompt).toMatch(
      /previous version[\s\S]+SURGICAL[\s\S]+root-nav[\s\S]+title-1[\s\S]+Đổi tiêu đề/,
    );
    expect(
      buildLayoutPrompt(edit, { ...intent, changeType: 'full-redesign' }, null),
    ).toContain('FULL REDESIGN');
    expect(prompt).toContain('[USER REQUEST]\nĐổi tiêu đề');
  });
  it('counts retained top-level IDs separately from additions and removals', () => {
    const diff = computeTopLevelDiff(
      [{ id: 'old', type: 'heading' }, ...currentLayout.sections],
      [...currentLayout.sections, { id: 'new' }],
    );
    expect(diff).toMatchObject({
      added: ['new'],
      modified: ['root-nav'],
      deleted: [{ id: 'old' }],
    });
    expect(
      buildFriendlySummary('en', 0, computeTopLevelDiff([], []), true),
    ).toContain('No major structural changes');
  });
});
