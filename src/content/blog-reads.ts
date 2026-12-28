import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  publicSource,
  readableBlogFields,
  type ProjectDataSource,
  type SourcePolicy,
} from '../projects/project-source';
import { CollectionRecord, EntryRecord } from './content.schema';
import { EntryStatus, type BlogField } from './content.types';
import { queryPublished, type ListPlan } from './list-query';

function restriction(source: ProjectDataSource) {
  switch (source.scope) {
    case 'selected':
      return { _id: { $in: source.entryIds } };
    case 'featured':
      return { 'blog.isFeatured': true };
    case 'published':
      return {};
    default:
      throw new NotFoundException('Invalid Blog source');
  }
}

function publicData(fields: BlogField[], data: Record<string, unknown>) {
  return Object.fromEntries(
    fields
      .filter((f) => Object.hasOwn(data, f.key))
      .map((f) => [f.key, data[f.key]]),
  );
}

function unavailable(slug: string) {
  return new NotFoundException(
    `Blog entry "${slug}" not found or is not published`,
  );
}

@Injectable()
export class BlogReads {
  constructor(
    @InjectModel(CollectionRecord.name)
    private readonly collections: Model<CollectionRecord>,
    @InjectModel(EntryRecord.name) private readonly entries: Model<EntryRecord>,
  ) {}

  private published(owner: string) {
    return {
      createdBy: owner,
      status: EntryStatus.PUBLISHED,
      'blog.slug': { $type: 'string' as const },
    };
  }

  // Site-level Blog routes can span multiple collections. Only sites created
  // before source policies existed can read all their owner's Blog collections.
  private async scope(owner: string, policy: SourcePolicy | undefined) {
    const base = this.published(owner);
    const grants = policy?.sources.filter(
      (s) => s.kind === 'blog' && s.access === 'public',
    );
    const owned = await this.collections
      .find({
        createdBy: owner,
        kind: 'blog',
        ...(grants && { _id: { $in: grants.map((s) => s.collectionId) } }),
      })
      .select('_id')
      .lean()
      .exec();
    const ids = new Set(owned.map((row) => String(row._id)));
    if (policy === undefined)
      return { ...base, collectionId: { $in: [...ids] } };
    const filters = grants!
      .filter((s) => ids.has(s.collectionId))
      .map((s) => ({
        collectionId: s.collectionId,
        ...restriction(s),
      }));
    return filters.length
      ? { ...base, $or: filters }
      : { ...base, _id: { $in: [] } };
  }

  async count(owner: string, policy?: SourcePolicy) {
    return this.entries.countDocuments(await this.scope(owner, policy)).exec();
  }

  async listForProject(owner: string, policy?: SourcePolicy) {
    const rows = await this.entries
      .find(await this.scope(owner, policy))
      .select(
        '_id collectionId createdAt blog.title blog.slug blog.excerpt blog.coverImage blog.viewCount',
      )
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return rows.map((row) => ({
      id: String(row._id),
      collectionId: String(row.collectionId),
      createdAt: row.createdAt,
      blog: row.blog!,
    }));
  }

  async listForSitemap(owner: string, policy?: SourcePolicy) {
    const entries = await this.entries
      .find(await this.scope(owner, policy))
      .select('blog.slug updatedAt')
      .lean()
      .exec();
    return entries.map((row) => ({
      slug: row.blog!.slug,
      updatedAt: row.updatedAt,
    }));
  }

  async metadataBySlug(owner: string, slug: string, policy?: SourcePolicy) {
    const result = await this.entries
      .findOne({ ...(await this.scope(owner, policy)), 'blog.slug': slug })
      .select('blog.title blog.excerpt blog.coverImage')
      .lean()
      .exec();
    if (!result?.blog) throw unavailable(slug);
    return result.blog;
  }

  async openBySlug(owner: string, slug: string, policy?: SourcePolicy) {
    const match = { ...(await this.scope(owner, policy)), 'blog.slug': slug };
    const target = await this.entries
      .findOne(match)
      .select('_id collectionId')
      .lean()
      .exec();
    if (!target) throw unavailable(slug);
    const id = String(target.collectionId);
    const type = await this.collections
      .findOne({ _id: id, createdBy: owner, kind: 'blog' })
      .select('name description fields blog')
      .lean()
      .exec();
    if (!type?.blog) throw unavailable(slug);
    const fields = readableBlogFields(
      type.fields as BlogField[],
      (f) => f.id,
      (f) => f.key,
      type.blog.publicFieldIds,
      policy === undefined
        ? undefined
        : (publicSource(policy, id)?.fieldIds ?? []),
    );
    // Recheck the complete source predicate on increment. No other read counts a view.
    const entry = await this.entries
      .findOneAndUpdate(
        { $and: [match, { _id: target._id, collectionId: id }] },
        { $inc: { 'blog.viewCount': 1 } },
        { returnDocument: 'after', timestamps: false },
      )
      .select(
        '_id createdAt publishedAt data blog.title blog.slug blog.excerpt blog.coverImage blog.tags blog.layout blog.readingTime blog.seoMeta.metaTitle blog.seoMeta.metaDescription blog.isFeatured blog.viewCount',
      )
      .lean()
      .exec();
    if (!entry?.blog) throw unavailable(slug);
    return {
      collection: {
        id,
        name: type.name,
        kind: 'blog' as const,
        description: type.description,
        blog: { slug: type.blog.slug },
        fields: fields.map(({ id, key, label, schema }) => ({
          id,
          key,
          label,
          schema: { type: schema.type, options: schema.options },
        })),
      },
      entry: {
        id: String(entry._id),
        collectionId: id,
        data: publicData(fields, entry.data),
        createdAt: entry.createdAt,
        publishedAt: entry.publishedAt,
        blog: entry.blog,
      },
    };
  }

  // Source reads already checked ownership and kind via PublishedEntries.grant().
  private sourceScope(owner: string, source: ProjectDataSource) {
    return {
      ...this.published(owner),
      collectionId: source.collectionId,
      ...restriction(source),
    };
  }

  sourcePage(owner: string, source: ProjectDataSource, plan: ListPlan) {
    return queryPublished(
      this.entries,
      this.sourceScope(owner, source),
      'blog',
      plan,
    );
  }

  async sourceEntries(
    owner: string,
    source: ProjectDataSource,
    fields: BlogField[],
    id?: string,
  ) {
    const scope = this.sourceScope(owner, source);
    const rows = await this.entries
      .find(id ? { $and: [scope, { _id: id }] } : scope)
      .select(
        '_id data blog.title blog.slug blog.excerpt blog.coverImage' +
          (id ? ' blog.layout' : ''),
      )
      .sort({ createdAt: -1 })
      .lean()
      .exec();
    return rows.map((row) => ({
      id: String(row._id),
      collectionId: source.collectionId,
      blog: row.blog!,
      data: publicData(fields, row.data),
    }));
  }
}
