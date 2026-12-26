import type { ListValue } from '@cms/layout-core/query';
import type { Model, PipelineStage } from 'mongoose';

interface Column {
  type: 'text' | 'number' | 'boolean';
  path: string[];
}

export interface ListPlan {
  columns: Column[];
  previewEntryId?: string;
  fixed?: { field: Column; value: ListValue };
  search?: { fields: Column[]; text: string };
  filters: { field: Column; values: ListValue[] }[];
  order?: Column;
  direction: 1 | -1;
  page: number;
  limit: number;
  slug?: Column;
}

type PageRow = { id: string; cells: unknown[] };
type Totals = {
  count: { value: number }[];
  [key: `choice${number}`]: { _id: ListValue }[];
};

// Only fields resolved from the source schema can become paths. Blog custom
// names are legacy literal keys, including dots, not MongoDB dot notation.
function expression(field: Column, kind: 'blog' | 'custom') {
  const [root, ...path] = field.path;
  if (root === 'id') return { $toString: '$_id' };
  if (root === 'blog') return '$' + path[0];
  if (kind === 'custom') return '$data.' + path.join('.');
  return {
    $getField: {
      field: { $literal: path[0] },
      input: {
        $cond: [
          { $eq: [{ $type: '$customFieldsData' }, 'object'] },
          '$customFieldsData',
          null,
        ],
      },
    },
  };
}

function distinctValues(
  field: Column,
  value: ReturnType<typeof expression>,
): PipelineStage.FacetPipelineStage[] {
  const valid =
    field.type === 'number'
      ? { $isNumber: '$value' }
      : field.type === 'boolean'
        ? { $eq: [{ $type: '$value' }, 'bool'] }
        : {
            $cond: [
              { $eq: [{ $type: '$value' }, 'string'] },
              { $lte: [{ $strLenCP: '$value' }, 200] },
              false,
            ],
          };
  return [
    { $project: { value } },
    { $match: { $expr: valid } },
    { $group: { _id: '$value' } },
    { $sort: { _id: 1 } },
    { $limit: 100 },
  ];
}

export async function queryPublished<T>(
  model: Model<T>,
  scope: Record<string, unknown>,
  kind: 'blog' | 'custom',
  plan: ListPlan,
) {
  // Mongoose does not cast aggregate stages. Reuse the exact find predicate,
  // including ObjectId casts for author, collection and selected entries.
  const grant: PipelineStage.Match = { $match: model.find(scope).cast(model) };
  const base: PipelineStage[] = [grant];
  const column = (field: Column) => expression(field, kind);
  if (plan.fixed)
    base.push({
      $match: {
        $expr: {
          $eq: [column(plan.fixed.field), { $literal: plan.fixed.value }],
        },
      },
    });
  const visitor: PipelineStage.Match[] = [];
  if (plan.previewEntryId)
    visitor.push({
      $match: {
        $expr: {
          $eq: [{ $toString: '$_id' }, { $literal: plan.previewEntryId }],
        },
      },
    });
  if (plan.search) {
    const regex = new RegExp(
      plan.search.text.replace(/[.*+?^$()|[\]\\]/g, '\\$&'),
      'i',
    );
    const matches = plan.search.fields.map((field) => {
      const value = column(field);
      return {
        $cond: [
          { $eq: [{ $type: value }, 'string'] },
          { $regexMatch: { input: value, regex } },
          false,
        ],
      };
    });
    visitor.push({ $match: { $expr: { $or: matches } } });
  }
  for (const { field, values } of plan.filters) {
    if (values.length)
      visitor.push({
        $match: { $expr: { $in: [column(field), { $literal: values }] } },
      });
  }
  const facets: PipelineStage.Facet['$facet'] = {
    count: [...visitor, { $count: 'value' }],
  };
  plan.filters.forEach(({ field }, i) => {
    facets['choice' + i] = distinctValues(field, column(field));
  });
  // Keep large text values out of $facet's single result document. The only
  // entry data returned to Node is a single page of explicitly granted cells.
  const rowsPipeline: PipelineStage[] = [...base, ...visitor];
  if (plan.order)
    rowsPipeline.push({ $set: { orderValue: column(plan.order) } });
  rowsPipeline.push(
    {
      $sort: {
        [plan.order ? 'orderValue' : 'createdAt']: plan.direction,
        _id: plan.direction,
      },
    },
    { $skip: (plan.page - 1) * plan.limit },
    { $limit: plan.limit },
    {
      $project: {
        _id: 0,
        id: { $toString: '$_id' },
        cells: plan.columns.map(column),
      },
    },
  );
  const [rows, [summary]] = await Promise.all([
    model.aggregate<PageRow>(rowsPipeline).exec(),
    model.aggregate<Totals>([...base, { $facet: facets }]).exec(),
  ]);
  const choices = plan.filters.map((_, i) =>
    summary[`choice${i}`]
      .map((row) => row._id)
      .filter((value) =>
        typeof value === 'string'
          ? value.length <= 200
          : typeof value === 'boolean' || Number.isFinite(value),
      ),
  );

  // Verify only candidate slugs, but across the grant before ANY card filters.
  const unique = new Set<string>();
  if (plan.slug && plan.slug.path[0] !== 'id') {
    const index = plan.columns.indexOf(plan.slug);
    const candidates = rows
      .map((row) => row.cells[index])
      .filter(
        (value): value is string =>
          // Detail slugs allow 199 Unicode code points, up to two JS units each.
          typeof value === 'string' && value.length <= 199 * 2,
      );
    if (candidates.length) {
      const slug = column(plan.slug);
      const verify: PipelineStage[] = [
        grant,
        { $match: { $expr: { $in: [slug, { $literal: candidates }] } } },
        { $group: { _id: slug, n: { $sum: 1 } } },
        { $match: { n: 1 } },
      ];
      const groups = await model.aggregate<{ _id: string }>(verify).exec();
      for (const group of groups) unique.add(group._id);
    }
  }
  return { rows, total: summary.count[0]?.value ?? 0, choices, unique };
}
