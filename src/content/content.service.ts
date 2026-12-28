import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isObjectIdOrHexString, type ClientSession } from 'mongoose';
import { BlogAdapter } from './blog.adapter';
import { ContentRepository } from './content.repository';
import type {
  CreateCollectionDto,
  EntryInput,
  UpdateEntryInput,
  UpdateCollectionDto,
} from './content.dto';
import type { CollectionDefinition } from './content.types';

import { buildFields, validKey, invalid } from './field-schema';
import { validateData } from './entry-validation';

@Injectable()
export class ContentService {
  constructor(
    private readonly custom: ContentRepository,
    private readonly blog: BlogAdapter,
  ) {}

  async list(owner: string) {
    const [blog, custom] = await Promise.all([
      this.blog.list(owner),
      this.custom.list(owner),
    ]);
    return [...blog, ...custom];
  }

  async get(owner: string, id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Collection not found');
    const definition = await this.custom.get(owner, id);
    if (definition) return definition;
    return this.blog.get(owner, id);
  }

  createBlog(owner: string, input: CreateCollectionDto) {
    return this.blog.create(owner, input);
  }

  blogEntries(owner: string) {
    return this.blog.entries(owner);
  }

  blogEntry(owner: string, id: string) {
    this.checkEntryId(id);
    return this.blog.accountEntry(owner, id);
  }

  private async requireBlog(owner: string, id: string) {
    if ((await this.get(owner, id)).kind !== 'blog')
      throw new NotFoundException('Blog collection not found');
  }

  async setBlogPublicFields(owner: string, id: string, fieldIds: string[]) {
    await this.requireBlog(owner, id);
    return this.blog.setPublicFields(owner, id, fieldIds);
  }

  async removeBlog(owner: string, id: string) {
    await this.requireBlog(owner, id);
    return this.blog.remove(owner, id);
  }

  async create(
    owner: string,
    input: CreateCollectionDto,
    session?: ClientSession,
  ) {
    const { fields, targets } = buildFields(input.fields);
    for (const [id, path] of targets) await this.requireTarget(owner, id, path);
    return this.custom.create(owner, input, fields, session);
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
    const entry = await this.custom.createEntry(
      owner,
      definition.id,
      first,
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
        Object.keys(data).some((key) => !validKey(key))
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
      const type = await this.requireTarget(
        owner,
        target,
        [...refs.values()][0],
      );
      const found = await this.store(type).matchingIds(owner, target, [
        ...refs.keys(),
      ]);
      for (const [id, path] of refs)
        if (!found.has(id)) invalid(path, 'Unavailable entry');
    }
  }

  async update(owner: string, id: string, input: UpdateCollectionDto) {
    const definition = await this.get(owner, id);
    return this.store(definition).update(owner, id, input);
  }

  async containsAll(owner: string, type: CollectionDefinition, ids: string[]) {
    const matched = await this.store(type).matchingIds(owner, type.id, ids);
    return matched.size === ids.length;
  }

  async entries(owner: string, id: string) {
    return this.store(await this.get(owner, id)).entries(owner, id);
  }

  async entry(owner: string, id: string, entryId: string) {
    this.checkEntryId(entryId);
    return this.store(await this.get(owner, id)).entry(owner, id, entryId);
  }

  async createEntry(owner: string, id: string, input: EntryInput) {
    const definition = await this.get(owner, id);
    await this.validate(owner, definition, input, true);
    return this.store(definition).createEntry(owner, id, input);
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
    return this.store(definition).updateEntry(owner, id, entryId, input);
  }

  async removeEntry(owner: string, id: string, entryId: string) {
    this.checkEntryId(entryId);
    return this.store(await this.get(owner, id)).removeEntry(
      owner,
      id,
      entryId,
    );
  }

  private store(definition: CollectionDefinition) {
    return definition.kind === 'blog' ? this.blog : this.custom;
  }

  private checkEntryId(id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Entry not found');
  }
}
