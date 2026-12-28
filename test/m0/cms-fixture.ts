import { Types } from 'mongoose';

const id = (n: number) => new Types.ObjectId(n.toString(16).padStart(24, '0'));

export const an = { _id: id(1), username: 'an-demo', email: 'an@example.test' };
export const binh = {
  _id: id(2),
  username: 'binh-demo',
  email: 'binh@example.test',
};
export const portfolio = id(11);
export const cv = id(12);
export const home = id(21);
export const works = id(31);
export const firstEntry = id(41);

export const layout = {
  sections: [
    {
      id: 'root-01',
      type: 'container',
      props: { gap: 0 },
      children: [
        {
          id: 'title-01',
          type: 'heading',
          props: { text: 'Dự án' },
          children: [],
        },
      ],
    },
  ],
};

export const fields = [
  {
    id: String(id(51)),
    key: 'level',
    label: 'Mức',
    schema: { type: 'number', options: [] },
  },
  {
    id: String(id(52)),
    key: 'active',
    label: 'Bật',
    schema: { type: 'checkbox', options: [] },
  },
  {
    id: String(id(53)),
    key: 'internalNote',
    label: 'Ghi chú',
    schema: { type: 'text', options: [] },
  },
];

export const values = { level: 0, active: false, internalNote: 'fixture-only' };

// Seed the unified stores directly, including Blog values retained by migration.
// Projects intentionally lack sourcePolicy to exercise the pre-M3 access rules.
export function cmsFixture() {
  const dates = (day: number) => {
    const date = new Date(Date.UTC(2025, 0, day));
    return { createdAt: date, updatedAt: date };
  };
  const owners = [an, binh];
  const site = (n: number, slug: string, pages: Types.ObjectId[]) => ({
    _id: id(n),
    owner: an._id,
    title: slug.toUpperCase(),
    slug,
    pages,
    description: '',
    meta: { theme: 'default' },
    categories: ['technology'],
    isPublished: true,
    ...dates(n),
  });
  const page = (
    n: number,
    slug: string,
    order: number,
    isPublished: boolean,
  ) => ({
    _id: id(n),
    portfolio,
    title: slug,
    slug,
    order,
    isPublished,
    layout,
    ...dates(n),
  });
  const entry = (n: number, status: string, owner = an) => ({
    _id: id(40 + n),
    createdBy: owner._id,
    collectionId: owner === an ? works : id(32),
    data: values,
    blog: {
      title: `Work ${n}`,
      slug: `work-${n}`,
      layout,
      tags: ['demo'],
      coverImage: '/cover.png',
      excerpt: 'Legacy excerpt',
      seoMeta: { metaTitle: 'Demo', metaDescription: 'Demo work' },
      viewCount: 2,
      readingTime: 3,
      isFeatured: n <= 2,
    },
    status,
    ...(status === 'published' && { publishedAt: dates(n).createdAt }),
    ...dates(n),
  });

  return {
    accounts: owners.map((user) => ({
      ...user,
      password: 'unused-test-value',
      isActive: true,
      isEmailVerified: true,
      ...dates(1),
    })),
    user_profiles: owners.map(({ _id, username, email }) => ({
      accountId: _id,
      username,
      email,
      ...dates(1),
    })),
    portfolios: [
      site(11, 'portfolio', [home, id(22), id(23), id(24)]),
      site(12, 'cv', []),
    ],
    pages: [
      page(21, '/', 0, true),
      page(23, '/about', 1, true),
      page(22, '/work', 1, true),
      page(24, '/hidden', -1, false),
    ],
    collection_definitions: [
      {
        _id: works,
        name: 'Works',
        kind: 'blog',
        createdBy: an._id,
        blog: { slug: 'works', publicFieldIds: [] },
        fields,
        ...dates(1),
      },
      {
        _id: id(32),
        name: 'Blog',
        kind: 'blog',
        createdBy: binh._id,
        blog: { slug: 'blog', publicFieldIds: [] },
        fields: [],
        ...dates(1),
      },
    ],
    entries: [
      ...[1, 2, 3, 4].map((n) => entry(n, 'published')),
      entry(5, 'draft'),
      entry(6, 'published', binh),
    ],
  };
}
