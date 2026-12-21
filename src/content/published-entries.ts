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

  // Query resolution also needs the schema and the exact grant used for this read.
  async read(
    owner: string,
    policy: SourcePolicy | undefined,
    collectionId: string,
    id?: string,
  ) {
    const source = publicSource(policy, collectionId);
    if (!policy || !source || (id !== undefined && !isObjectIdOrHexString(id)))
      throw new NotFoundException('Source or entry not found');
    const type = await this.content.get(owner, collectionId);
    if (type.kind !== source.kind)
      throw new NotFoundException('Source not found');
    const readable = readableIds(type);
    const allowed = new Set(source.fieldIds.filter((key) => readable.has(key)));
    if (type.kind === 'custom') {
      const project = projectFields(type.fields, allowed);
      const filter =
        source.scope === 'equals' ? equalityFilter(type, source) : undefined;
      if (source.scope === 'equals' && !filter)
        throw new NotFoundException('Source not found');
      const rows = await this.repository.published(
        owner,
        collectionId,
        source.scope === 'selected' ? source.entryIds : undefined,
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
      policy,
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
