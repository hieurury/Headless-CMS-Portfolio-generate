import {
  buildSemanticLayoutMap,
  resolveRoleHint,
  resolveSectionBlueprintHint,
} from './layout-map';
import { classifyRequest } from './request-routing';
import { buildModificationContext } from './modification-context';
import type { IntentResult } from './intent/intent-resolver';

const FIXTURE_INTRO_SECTION = {
  id: 'block-ai-intro-001',
  type: 'container',
  name: 'intro',
  props: { padding: '5rem 2rem', backgroundColor: '#0f0f0f' },
  children: [
    {
      id: 'block-ai-cols-002',
      type: 'columns',
      name: '',
      props: { columns: '2', gap: 'lg' },
      children: [
        {
          id: 'block-ai-rows-003',
          type: 'rows',
          name: '',
          props: { rows: '4', gap: 'md' },
          children: [
            {
              id: 'block-ai-badge-004',
              type: 'badge',
              name: '',
              props: { text: 'Available for projects', variant: 'outline' },
              children: [],
            },
            {
              id: 'block-ai-heading-005',
              type: 'heading',
              name: '',
              props: {
                text: 'Building High-Impact Digital Products',
                size: '4xl',
                gradient: true,
              },
              children: [],
            },
            {
              id: 'block-ai-desc-006',
              type: 'description',
              name: '',
              props: {
                text: 'Full-stack developer with 5+ years experience',
                textColor: '#aaaaaa',
              },
              children: [],
            },
            {
              id: 'block-ai-flex-007',
              type: 'flex',
              name: '',
              props: { gap: 'sm', justify: 'start' },
              children: [
                {
                  id: 'block-ai-btn-008',
                  type: 'button',
                  name: '',
                  props: { text: 'View Work', variant: 'primary' },
                  children: [],
                },
                {
                  id: 'block-ai-btn-009',
                  type: 'button',
                  name: '',
                  props: { text: 'Contact Me', variant: 'ghost' },
                  children: [],
                },
              ],
            },
          ],
        },
        {
          id: 'block-ai-img-010',
          type: 'image',
          name: '',
          props: {
            src: 'https://images.unsplash.com/photo-123',
            alt: 'Profile photo',
          },
          children: [],
        },
      ],
    },
  ],
};

/** Minimal nav section fixture */
const FIXTURE_NAV_SECTION = {
  id: 'block-ai-nav-000',
  type: 'nav',
  name: 'nav',
  props: { backgroundColor: '#000000' },
  children: [
    {
      id: 'block-ai-flex-nav-001',
      type: 'flex',
      name: '',
      props: { justify: 'between' },
      children: [
        {
          id: 'block-ai-logo-001',
          type: 'heading',
          name: '',
          props: { text: 'MyPortfolio', size: 'lg' },
          children: [],
        },
        {
          id: 'block-ai-flex-links-002',
          type: 'flex',
          name: '',
          props: { gap: 'md', justify: 'end' },
          children: [
            {
              id: 'block-ai-btn-nav-003',
              type: 'button',
              name: '',
              props: { text: 'About', variant: 'ghost' },
              children: [],
            },
            {
              id: 'block-ai-btn-nav-004',
              type: 'button',
              name: '',
              props: { text: 'Portfolio', variant: 'ghost' },
              children: [],
            },
            {
              id: 'block-ai-btn-nav-005',
              type: 'button',
              name: '',
              props: { text: 'Contact', variant: 'primary' },
              children: [],
            },
          ],
        },
      ],
    },
  ],
};

const FIXTURE_LAYOUT = {
  sections: [FIXTURE_NAV_SECTION, FIXTURE_INTRO_SECTION],
};

// ─── Test: Semantic Layout Map (tree visualization) ──────────────────────────

describe('buildSemanticLayoutMap — tree visualization', () => {
  it('should produce ├─ for non-last children and └─ for last child', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    // The columns node has 2 children — first should be ├─
    expect(map).toContain('├─');
    // Last child should be └─
    expect(map).toContain('└─');
  });

  it('should annotate section 1 as SECTION 1', () => {
    const map = buildSemanticLayoutMap([
      FIXTURE_NAV_SECTION,
      FIXTURE_INTRO_SECTION,
    ]);
    expect(map).toContain('[SECTION 1:');
    expect(map).toContain('[SECTION 2:');
  });

  it('should include section name label in section header', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('"intro"');
  });

  it('should include section id in header', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('block-ai-intro-001');
  });

  it('should show columns(2) format for columns block', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('[columns(2)]');
  });

  it('should show rows(4) format for rows block', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('[rows(4)]');
  });

  it('should show flex justify=start format', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('[flex justify=start]');
  });

  it('should include heading id for targeting', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('block-ai-heading-005');
  });

  it('keeps the 35-character preview for a deeply nested heading', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('"Building High-Impact Digital Produc"');
  });

  it('should include id for button group (flex with buttons)', () => {
    const map = buildSemanticLayoutMap([FIXTURE_INTRO_SECTION]);
    expect(map).toContain('block-ai-flex-007');
  });
});

// ─── Test: resolveRoleHint ────────────────────────────────────────────────────

describe('resolveRoleHint — role annotations', () => {
  const twoSiblings = [
    { type: 'rows', id: 'a', props: {}, children: [] },
    { type: 'image', id: 'b', props: {}, children: [] },
  ];

  it('should return LEFT hint for first child of 2-column layout', () => {
    const hint = resolveRoleHint(twoSiblings[0], twoSiblings, 0);
    expect(hint).toBe('  ← LEFT — text');
  });

  it('should return RIGHT hint for second child of 2-column layout', () => {
    const hint = resolveRoleHint(twoSiblings[1], twoSiblings, 1);
    expect(hint).toBe('  ← RIGHT — visual');
  });

  it('should return MAIN TITLE for heading type', () => {
    const node = { type: 'heading', props: {}, children: [] };
    const hint = resolveRoleHint(node, [node], 0);
    expect(hint).toBe('  ← MAIN TITLE');
  });

  it('should return BUTTON GROUP for flex containing buttons', () => {
    const node = {
      type: 'flex',
      props: {},
      children: [{ type: 'button', props: { text: 'CTA' } }],
    };
    const hint = resolveRoleHint(node, [node], 0);
    expect(hint).toBe('  ← BUTTON GROUP');
  });

  it('should return empty for flex with no buttons', () => {
    const node = {
      type: 'flex',
      props: {},
      children: [{ type: 'heading', props: { text: 'Title' } }],
    };
    const hint = resolveRoleHint(node, [node], 0);
    expect(hint).toBe('');
  });

  it('should return VISUAL for image type', () => {
    const node = { type: 'image', props: {}, children: [] };
    const hint = resolveRoleHint(node, [node], 0);
    expect(hint).toBe('  ← VISUAL');
  });

  it('should return BADGE/TAG for badge type', () => {
    const node = { type: 'badge', props: { text: 'Available' }, children: [] };
    const hint = resolveRoleHint(node, [node], 0);
    expect(hint).toBe('  ← BADGE/TAG');
  });

  it('should return SUBTITLE/DESC for description type', () => {
    const node = {
      type: 'description',
      props: { text: 'My bio' },
      children: [],
    };
    const hint = resolveRoleHint(node, [node], 0);
    expect(hint).toBe('  ← SUBTITLE/DESC');
  });

  const threeSiblings = [
    { type: 'container', id: 'a', props: {}, children: [] },
    { type: 'container', id: 'b', props: {}, children: [] },
    { type: 'container', id: 'c', props: {}, children: [] },
  ];

  it('should return LEFT/CENTER/RIGHT for 3-column layouts', () => {
    expect(resolveRoleHint(threeSiblings[0], threeSiblings, 0)).toBe(
      '  ← LEFT',
    );
    expect(resolveRoleHint(threeSiblings[1], threeSiblings, 1)).toBe(
      '  ← CENTER',
    );
    expect(resolveRoleHint(threeSiblings[2], threeSiblings, 2)).toBe(
      '  ← RIGHT',
    );
  });
});

// ─── Test: classifyRequest — intent delegation ────────────────────────────────

describe('classifyRequest — intent-aware routing', () => {
  it('should return "modify" when currentLayout is present, regardless of intent', () => {
    const result = classifyRequest(
      { currentLayout: FIXTURE_LAYOUT, prompt: 'chỉnh lại màu' },
      { requestType: 'create' },
    );
    expect(result).toBe('modify');
  });

  it('should return "copy+layout" when intent is copy-only', () => {
    const result = classifyRequest(
      { prompt: 'viết lại giới thiệu bản thân' },
      { requestType: 'copy-only' },
    );
    expect(result).toBe('copy+layout');
  });

  it('should return "layout" for create intent with no currentLayout', () => {
    const result = classifyRequest(
      { prompt: 'tôi là chef cần trang web' },
      { requestType: 'create' },
    );
    expect(result).toBe('layout');
  });

  it('rejects a missing intent', () => {
    expect(() => classifyRequest({ prompt: 'tạo portfolio cho tôi' })).toThrow(
      'Missing AI intent',
    );
  });

  it('should NOT use COPY_KEYWORDS — keywords like "bio" alone do not trigger copy+layout', () => {
    // Previously: "bio" keyword → copy+layout. Now: only copy-only intent does.
    const result = classifyRequest(
      { prompt: 'viết bio cho tôi' },
      { requestType: 'create' }, // LLM resolved this as create, not copy-only
    );
    expect(result).toBe('layout');
  });
});

// ─── Test: buildModificationContext path selection ────────────────────────────

describe('buildModificationContext — surgical vs full-redesign path', () => {
  function instructionsFor(
    modificationTarget: string,
    changeType: IntentResult['changeType'],
  ) {
    return buildModificationContext(
      {
        portfolioId: 'site',
        prompt: modificationTarget,
        currentLayout: FIXTURE_LAYOUT,
      },
      {
        requestType: 'modify',
        userProfession: 'unknown',
        targetSectionIds: [],
        changeType,
        modificationTarget,
        toneStyle: 'auto',
        language: 'vi',
      },
    );
  }
  it('should use surgical path for text-only changeType', () => {
    expect(instructionsFor('', 'text-only')).toContain(
      'MODIFICATION MODE — SURGICAL',
    );
  });

  it('should use surgical path for style-adjust changeType', () => {
    expect(instructionsFor('', 'style-adjust')).toContain(
      'MODIFICATION MODE — SURGICAL',
    );
  });

  it('should use surgical path for single-section changeType', () => {
    expect(instructionsFor('', 'single-section')).toContain(
      'MODIFICATION MODE — SURGICAL',
    );
  });

  it('should use surgical path for multi-section changeType', () => {
    expect(instructionsFor('', 'multi-section')).toContain(
      'MODIFICATION MODE — SURGICAL',
    );
  });

  it('should use full-redesign path ONLY for full-redesign changeType', () => {
    expect(instructionsFor('', 'full-redesign')).toContain(
      'MODIFICATION MODE — FULL REDESIGN',
    );
  });

  it('surgical instructions should mention modifications array tool', () => {
    const instructions = instructionsFor(
      'intro section heading text',
      'text-only',
    );
    expect(instructions).toContain('modifications');
    expect(instructions).toContain('surgical patches only');
  });

  it('surgical instructions should include modificationTarget', () => {
    const target = 'intro section heading text';
    const instructions = instructionsFor(target, 'text-only');
    expect(instructions).toContain(target);
  });

  it('surgical instructions should NOT allow full JSON rebuild', () => {
    const instructions = instructionsFor('', 'single-section');
    expect(instructions).toContain('DO NOT return a full');
  });

  it('full-redesign instructions should allow full sections JSON', () => {
    const instructions = instructionsFor('', 'full-redesign');
    expect(instructions).toContain('{sections:[...]} JSON');
  });

  it('full-redesign instructions should instruct keeping nav labels', () => {
    const instructions = instructionsFor('', 'full-redesign');
    expect(instructions).toContain('nav link labels');
  });
});

// ─── Test: resolveSectionBlueprintHint ───────────────────────────────────────

describe('resolveSectionBlueprintHint — section to blueprint mapping', () => {
  it('should resolve "intro" from section name', () => {
    expect(resolveSectionBlueprintHint('intro', 'container')).toBe('intro');
  });

  it('should resolve "nav" from section type "nav"', () => {
    expect(resolveSectionBlueprintHint('nav', 'nav')).toBe('nav');
  });

  it('should resolve "portfolio" from section name "portfolio"', () => {
    expect(resolveSectionBlueprintHint('portfolio', 'container')).toBe(
      'portfolio',
    );
  });

  it('should resolve "skills" from alias "skills"', () => {
    expect(resolveSectionBlueprintHint('skills', 'container')).toBe('skills');
  });

  it('should resolve "contact" from alias "contact"', () => {
    expect(resolveSectionBlueprintHint('contact', 'container')).toBe('contact');
  });

  it('should return empty string for unknown section names', () => {
    expect(resolveSectionBlueprintHint('custom-unknown-xyz', 'container')).toBe(
      '',
    );
  });

  it('should resolve "experience" from alias "experience"', () => {
    expect(resolveSectionBlueprintHint('experience', 'container')).toBe(
      'experience',
    );
  });

  it('should resolve "testimonials" from alias "testimonials"', () => {
    expect(resolveSectionBlueprintHint('testimonials', 'container')).toBe(
      'testimonials',
    );
  });
});
