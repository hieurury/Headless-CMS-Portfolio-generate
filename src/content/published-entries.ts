import { Injectable, NotFoundException } from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { PublishedPosts } from '../posts/published-posts';
import {
  equalityFilter,
  projectFields,
  publicSource,
  readableIds,
  type SourcePolicy,
} from '../projects/project-source';
import { ContentRepository } from './content.repository';
import { ContentService } from './content.service';
import type { ListPlan } from './list-query';

@Injectable()
export class PublishedEntries {
  constructor(
    private readonly content: ContentService,
    private readonly repository: ContentRepository,
    private readonly posts: PublishedPosts,
  ) {}

  async list(
    owner: string,
    policy: SourcePolicy | undefined,
    collectionId: string,
    id?: string,
  ) {
    return (await this.read(owner, policy, collectionId, id)).rows;
  }

  // Resolve access once, before choosing the full detail or paginated list read.
  async grant(
    owner: string,
    policy: SourcePolicy | undefined,
    collectionId: string,
  ) {
    const source = publicSource(policy, collectionId);
    if (!policy || !source)
      throw new NotFoundException('Source or entry not found');
    const type = await this.content.get(owner, collectionId);
    if (type.kind !== source.kind)
      throw new NotFoundException('Source not found');
    const readable = readableIds(type);
    const allowed = new Set(source.fieldIds.filter((key) => readable.has(key)));
    const filter =
      source.scope === 'equals' ? equalityFilter(type, source) : undefined;
    if (source.scope === 'equals' && !filter)
      throw new NotFoundException('Source not found');
    const selected = source.scope === 'selected' ? source.entryIds : undefined;
    const page = (plan: ListPlan) =>
      type.kind === 'custom'
        ? this.repository.publishedPage(
            owner,
            collectionId,
            selected,
            filter,
            plan,
          )
        : this.posts.sourcePage(owner, policy, collectionId, plan);
    return { type, allowed, selected, filter, policy, page };
  }

  async read(
    owner: string,
    policy: SourcePolicy | undefined,
    collectionId: string,
    id?: string,
  ) {
    if (id !== undefined && !isObjectIdOrHexString(id))
      throw new NotFoundException('Source or entry not found');
    const grant = await this.grant(owner, policy, collectionId);
    const { type, allowed, selected, filter } = grant;
    if (type.kind === 'custom') {
      const project = projectFields(type.fields, allowed);
      const rows = await this.repository.published(
        owner,
        collectionId,
        selected,
        id,
        filter,
      );
      return {
        type,
        allowed,
        rows: rows.map((row) => ({
          id: String(row._id),
          collectionId,
          data: project(row.data),
        })),
      };
    }
    const fields = type.fields.filter((f) => allowed.has(f.id));
    const keys = new Set(fields.map((f) => f.key));
    const rows = await this.posts.sourceEntries(
      owner,
      grant.policy,
      collectionId,
      id,
    );
    return {
      type,
      allowed,
      rows: rows.map(({ _id, customFieldsData, ...blog }) => ({
        id: String(_id),
        collectionId,
        blog,
        data: Object.fromEntries(
          Object.entries(customFieldsData ?? {}).filter(([key]) =>
            keys.has(key),
          ),
        ),
      })),
    };
  }
}
