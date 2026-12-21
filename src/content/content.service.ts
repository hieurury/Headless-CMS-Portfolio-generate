import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { BlogAdapter } from './blog.adapter';
import { ContentRepository } from './content.repository';
import type {
  CreateCollectionDto,
  EntryInput,
  UpdateCollectionDto,
} from './content.dto';
import type { CollectionDefinition } from './content.types';

function validKey(key: string) {
  return (
    !key.includes('.') &&
    !key.startsWith('$') &&
    !key.includes('\0') &&
    key.length > 0 &&
    !Object.hasOwn(Object.prototype, key) &&
    key !== 'prototype'
  );
}

function validateInput(
  type: CollectionDefinition,
  input: EntryInput,
  creating: boolean,
) {
  const data = input.data ?? {};
  for (const key of Object.keys(data)) {
    if (!validKey(key)) throw new BadRequestException('Invalid field key');
  }
  if (type.kind === 'blog') return;
  if (input.blog !== undefined)
    throw new BadRequestException('Unexpected Blog fields');
  const fields = new Map(type.fields.map((field) => [field.key, field]));
  for (const [key, value] of Object.entries(data)) {
    const field = fields.get(key);
    if (!field) throw new BadRequestException('Unknown field: ' + key);
    const expected =
      field.schema.type === 'text' ? 'string' : field.schema.type;
    if (
      typeof value !== expected ||
      (typeof value === 'number' && !Number.isFinite(value))
    )
      throw new BadRequestException('Invalid value: ' + key);
  }
  for (const field of type.fields) {
    if (!field.required) continue;
    const present = Object.hasOwn(data, field.key);
    if ((creating && !present) || (present && data[field.key] === ''))
      throw new BadRequestException('Required field: ' + field.key);
  }
}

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

  create(owner: string, input: CreateCollectionDto) {
    if (input.fields.some((field) => !validKey(field.key)))
      throw new BadRequestException('Invalid field key');
    return this.custom.create(owner, input);
  }

  async update(owner: string, id: string, input: UpdateCollectionDto) {
    const definition = await this.get(owner, id);
    return this.store(definition).update(owner, id, input);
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
    validateInput(definition, input, true);
    return this.store(definition).createEntry(owner, id, input);
  }

  async updateEntry(
    owner: string,
    id: string,
    entryId: string,
    input: EntryInput,
  ) {
    this.checkEntryId(entryId);
    const definition = await this.get(owner, id);
    validateInput(definition, input, false);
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
