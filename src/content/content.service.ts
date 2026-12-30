import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isObjectIdOrHexString, type ClientSession } from 'mongoose';
import {
  blogDefinition,
  newArticle,
  articleDate,
  checkSlug,
} from './blog-rules';
import { ContentRepository } from './content.repository';
import type {
  CreateCollectionDto,
  EntryInput,
  UpdateEntryInput,
  UpdateCollectionDto,
} from './content.dto';
import { EntryStatus, type CollectionDefinition } from './content.types';

import { buildFields, validKey, invalid } from './field-schema';
import { validateData } from './entry-validation';

@Injectable()
export class ContentService {
  constructor(private readonly repository: ContentRepository) {}

  async list(owner: string, withSummary = false) {
    if (!withSummary) return this.repository.list(owner);

    const [definitions, counts] = await Promise.all([
      this.repository.list(owner),
      this.repository.entrySummaries(owner),
    ]);
    const byCollection = new Map(counts.map((row) => [String(row._id), row]));
    return definitions.map((definition) => {
      const entries = byCollection.get(definition.id);
      return {
        ...definition,
        summary: {
          entryCount: entries?.entryCount ?? 0,
          publishedCount: entries?.publishedCount ?? 0,
          lastUpdatedAt:
            entries && entries.lastUpdatedAt > definition.updatedAt
              ? entries.lastUpdatedAt
              : definition.updatedAt,
        },
      };
    });
  }

  async get(owner: string, id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Collection not found');
    const definition = await this.repository.get(owner, id);
    if (!definition) throw new NotFoundException('Collection not found');
    return definition;
  }

  createBlog(owner: string, input: CreateCollectionDto) {
    return checkSlug(
      this.repository.create(owner, blogDefinition(input)),
      'collection',
    );
  }

  blogEntries(owner: string) {
    return this.repository.blogEntries(owner);
  }

  blogEntry(owner: string, id: string) {
    this.checkEntryId(id);
    return this.repository.blogEntry(owner, id);
  }

  async setBlogPublicFields(owner: string, id: string, fieldIds: string[]) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Collection not found');
    return this.repository.setBlogPublicFields(owner, id, fieldIds);
  }

  async removeBlog(owner: string, id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Collection not found');
    return this.repository.removeBlog(owner, id);
  }

  async create(
    owner: string,
    input: CreateCollectionDto,
    session?: ClientSession,
  ) {
    const { fields, targets } = buildFields(input.fields);
    for (const [id, path] of targets) await this.requireTarget(owner, id, path);
    return this.repository.create(
      owner,
      {
        name: input.name,
        description: input.description,
        kind: 'custom',
        fields,
      },
      session,
    );
  }

  async createWithFirstEntry(
    owner: string,
    input: CreateCollectionDto,
    first: EntryInput,
    session: ClientSession,
  ) {
    const definition = await this.create(owner, input, session);
    // The new collection is not visible to readers outside this transaction.
    await this.validate(owner, definition, first, true);
    const entry = await this.repository.createEntry(
      owner,
      definition.id,
      {
        data: first.data,
        status: first.status,
        publishedAt: first.publishedAt,
      },
      session,
    );
    return { definition, entry };
  }

  private async requireTarget(owner: string, id: string, path: string) {
    try {
      return await this.get(owner, id);
    } catch (error) {
      if (error instanceof NotFoundException)
        invalid(path, 'Unavailable collection');
      throw error;
    }
  }

  private async validate(
    owner: string,
    definition: CollectionDefinition,
    input: UpdateEntryInput,
    creating: boolean,
  ) {
    const data = input.data ?? {};
    if (definition.kind === 'blog') {
      if (
        input.unset !== undefined ||
        Object.keys(data).some(
          (key) =>
            !validKey(key) &&
            !(
              key.includes('.') &&
              key.split('.').every(validKey) &&
              definition.fields.some((f) => f.key === key)
            ),
        )
      )
        throw new BadRequestException('Invalid Blog fields');
      return;
    }
    if (input.blog !== undefined)
      throw new BadRequestException('Unexpected Blog fields');
    const references = validateData(
      definition.fields,
      data,
      creating,
      input.unset,
    );
    for (const [target, refs] of references) {
      if (!refs.size) continue;
      await this.requireTarget(owner, target, [...refs.values()][0]);
      const found = await this.repository.matchingIds(owner, target, [
        ...refs.keys(),
      ]);
      for (const [id, path] of refs)
        if (!found.has(id)) invalid(path, 'Unavailable entry');
    }
  }

  async update(owner: string, id: string, input: UpdateCollectionDto) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Collection not found');
    return this.repository.update(owner, id, input);
  }

  async containsAll(owner: string, type: CollectionDefinition, ids: string[]) {
    const matched = await this.repository.matchingIds(owner, type.id, ids);
    return matched.size === ids.length;
  }

  async entries(owner: string, id: string) {
    await this.get(owner, id);
    return this.repository.entries(owner, id);
  }

  async entry(owner: string, id: string, entryId: string) {
    this.checkEntryId(entryId);
    await this.get(owner, id);
    return this.repository.entry(owner, id, entryId);
  }

  async createEntry(owner: string, id: string, input: EntryInput) {
    const definition = await this.get(owner, id);
    await this.validate(owner, definition, input, true);
    if (definition.kind === 'blog') {
      return checkSlug(
        this.repository.createEntry(owner, id, {
          ...input,
          blog: newArticle(input),
          publishedAt: articleDate(input),
        }),
        'entry',
      );
    }
    return this.repository.createEntry(owner, id, {
      data: input.data,
      status: input.status,
      publishedAt: input.publishedAt,
    });
  }

  async updateEntry(
    owner: string,
    id: string,
    entryId: string,
    input: UpdateEntryInput,
  ) {
    this.checkEntryId(entryId);
    const definition = await this.get(owner, id);
    await this.validate(owner, definition, input, false);
    if (definition.kind === 'blog') {
      if (input.blog?.title !== undefined && !input.blog.title.trim())
        throw new BadRequestException('Blog title required');
      const previous =
        input.status === EntryStatus.PUBLISHED &&
        input.publishedAt === undefined
          ? (await this.repository.entry(owner, id, entryId)).status
          : undefined;
      return this.repository.updateEntry(owner, id, entryId, {
        ...input,
        publishedAt: articleDate(input, previous),
      });
    }
    return this.repository.updateEntry(owner, id, entryId, input);
  }

  async removeEntry(owner: string, id: string, entryId: string) {
    this.checkEntryId(entryId);
    await this.get(owner, id);
    return this.repository.removeEntry(owner, id, entryId);
  }

  private checkEntryId(id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Entry not found');
  }
}
