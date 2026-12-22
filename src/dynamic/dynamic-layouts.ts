import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PublishedEntries } from '../content/published-entries';
import type { LayoutSection, PageLayout } from '../pages/schemas/page.schema';
import type { SourcePolicy } from '../projects/project-source';
import { normalizeSlug } from '../public/public-url';
import { bindItem, BindingError, requireFields } from './bind';
import { inspectLayout, type DetailRoute } from './layout-contract';
import {
  indexDetails,
  sourceValues,
  type DynamicSource,
  type Item,
} from './values';

interface TargetPage {
  _id: unknown;
  slug: string;
  detailRoute?: DetailRoute;
}
interface RenderOptions {
  pages: TargetPage[];
  preview?: boolean;
  entryId?: string;
  entrySlug?: string;
}

// One session per request and Project. Results never outlive the grants used to read them.
@Injectable()
export class DynamicLayouts {
  constructor(private readonly entries: PublishedEntries) {}
  forProject(owner: string, policy?: SourcePolicy) {
    const cache = new Map<string, Promise<DynamicSource>>();
    const source = (id: string) => {
      const existing = cache.get(id);
      if (existing) return existing;
      const read = this.entries.read(owner, policy, id).then(sourceValues);
      cache.set(id, read);
      return read;
    };
    return new LayoutSession(source);
  }
}

class LayoutSession {
  constructor(
    private readonly source: (collectionId: string) => Promise<DynamicSource>,
  ) {}

  async describe(collectionId: string) {
    try {
      return (await this.source(collectionId)).descriptor;
    } catch (e) {
      if (e instanceof NotFoundException) return null;
      throw e;
    }
  }

  async slugs(route: DetailRoute) {
    try {
      const source = await this.source(route.collectionId);
      return [...indexDetails(source, route).keys()];
    } catch (e) {
      if (e instanceof NotFoundException) return [];
      throw e;
    }
  }

  async render(layout: PageLayout, options: RenderOptions) {
    const { count, detail } = inspectLayout(layout);
    if (!options.preview && !!detail !== (options.entrySlug !== undefined))
      throw new NotFoundException('Page or entry not found');
    if (!count) return { layout, title: undefined };
    let title: string | undefined;
    const expand = async (node: LayoutSection): Promise<LayoutSection[]> => {
      if (!node) return [node];
      const q = node.query;
      if (!q) {
        const original = node.children;
        if (!original?.length) return [node];
        const groups = await Promise.all(original.map(expand));
        // Preserve fixed grid positions when a list is empty. A repeated cell becomes a vertical group.
        const children =
          node.type === 'rows' || node.type === 'columns'
            ? groups.map((group, i) => {
                if (group.length === 1) return group[0];
                const id = original[i].id;
                if (!group.length)
                  return { type: '_empty', id, props: {}, children: [] };
                return {
                  type: 'flex',
                  id,
                  // This synthetic grid cell must not inherit the repeated card's CSS.
                  styleId: '',
                  props: {
                    direction: 'column',
                    align: 'stretch',
                    wrap: 'nowrap',
                  },
                  children: group,
                };
              })
            : groups.flat();
        return [{ ...node, children }];
      }
      try {
        const source = await this.source(q.collectionId);
        requireFields(node, source);
        if (q.mode === 'detail') {
          const items = indexDetails(source, detail!);
          const item = options.preview
            ? [...items.values()].find((row) => row.id === options.entryId)
            : items.get(options.entrySlug!);
          if (!item)
            throw new BindingError(
              'Choose an allowed entry with a unique valid slug',
            );
          if (item.label !== item.id) title = item.label;
          return [bindItem(node, item, false)];
        }
        let rows = source.entries;
        const filter = q.filter;
        if (filter) {
          const field = source.fields.get(filter.fieldId);
          if (
            !field ||
            typeof filter.equals !==
              (field.type === 'text' ? 'string' : field.type)
          )
            throw new BindingError('Filter field unavailable or incompatible');
          rows = rows.filter(
            (item) => item.values.get(filter.fieldId) === filter.equals,
          );
        }
        if (options.preview && !detail && options.entryId)
          rows = rows.filter((item) => item.id === options.entryId);
        if (q.sort === 'oldest') rows = [...rows].reverse();
        const links = new Map<string, string>();
        if (q.detailPageId) {
          const page = options.pages.find(
            (p) => String(p._id) === q.detailPageId,
          );
          if (page?.detailRoute?.collectionId !== q.collectionId)
            throw new BindingError(
              'Choose an available detail page for this collection',
            );
          for (const [slug, item] of indexDetails(source, page.detailRoute)) {
            links.set(
              item.id,
              '/' + normalizeSlug(page.slug) + '/' + encodeURIComponent(slug),
            );
          }
        }
        return rows
          .slice(0, q.limit ?? 20)
          .map((item: Item) => bindItem(node, item, true, links.get(item.id)));
      } catch (e) {
        if (!(e instanceof BindingError || e instanceof NotFoundException))
          throw e;
        if (options.preview)
          throw new BadRequestException(
            e instanceof BindingError
              ? e.message
              : 'Source not available for this project',
          );
        if (q.mode === 'detail') throw new NotFoundException('Entry not found');
        return [];
      }
    };
    const groups = await Promise.all(layout.sections.map(expand));
    return { layout: { ...layout, sections: groups.flat() }, title };
  }
}
