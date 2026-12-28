'use strict';

const BLOG_COLLECTION_KEYS = new Set([
  '_id',
  'name',
  'slug',
  'description',
  'customFieldsSchema',
  'publicFieldIds',
  'authorId',
  'createdAt',
  'updatedAt',
  '__v',
]);

const FIELD_SCHEMA_KEYS = new Set(['_id', 'name', 'label', 'type', 'options']);

const BLOG_ENTRY_KEYS = new Set([
  '_id',
  'postTypeId',
  'authorId',
  'status',
  'publishedAt',
  'customFieldsData',
  'title',
  'slug',
  'layout',
  'coverImage',
  'tags',
  'seoMeta',
  'excerpt',
  'isFeatured',
  'viewCount',
  'readingTime',
  'createdAt',
  'updatedAt',
  '__v',
]);

const BLOG_ENTRY_BLOG_KEYS = [
  'title',
  'slug',
  'layout',
  'coverImage',
  'tags',
  'seoMeta',
  'excerpt',
  'isFeatured',
  'viewCount',
  'readingTime',
];

function hasOwnDefined(obj, key) {
  return Object.hasOwn(obj, key) && obj[key] !== undefined;
}

function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function assertPlainObject(value, path) {
  if (!isPlainObject(value)) {
    throw new TypeError(`${path} must be a plain object`);
  }
  return value;
}

function assertAllowedKeys(obj, allowed, path) {
  const unknown = Object.keys(obj).filter((key) => !allowed.has(key));
  if (unknown.length > 0) {
    throw new Error(`Unknown key(s) in ${path}: ${unknown.join(', ')}`);
  }
}

function assertObjectId(value, path) {
  if (
    typeof value !== 'object' ||
    value === null ||
    typeof value.toHexString !== 'function'
  ) {
    throw new TypeError(`${path} must be an ObjectId`);
  }
  return value;
}

function assertDate(value, path) {
  if (
    Object.prototype.toString.call(value) !== '[object Date]' ||
    Number.isNaN(value.getTime())
  ) {
    throw new TypeError(`${path} must be a valid Date`);
  }
  return value;
}

function mapFieldSchema(old, index) {
  const path = `blogCollection.customFieldsSchema[${index}]`;
  assertPlainObject(old, path);
  assertAllowedKeys(old, FIELD_SCHEMA_KEYS, path);

  const schema = { type: old.type };
  if (hasOwnDefined(old, 'options')) {
    schema.options = old.options;
  }

  return {
    id: assertObjectId(old._id, `${path}._id`).toHexString(),
    key: old.name,
    label: old.label,
    schema,
  };
}

function blogCollection(input) {
  assertPlainObject(input, 'blogCollection');
  assertAllowedKeys(input, BLOG_COLLECTION_KEYS, 'blogCollection');

  let rawFields = [];
  if (hasOwnDefined(input, 'customFieldsSchema')) {
    if (!Array.isArray(input.customFieldsSchema)) {
      throw new TypeError('blogCollection.customFieldsSchema must be an array');
    }
    rawFields = input.customFieldsSchema;
  }

  let publicFieldIds = [];
  if (hasOwnDefined(input, 'publicFieldIds')) {
    if (!Array.isArray(input.publicFieldIds)) {
      throw new TypeError('blogCollection.publicFieldIds must be an array');
    }
    publicFieldIds = input.publicFieldIds;
  }

  const blog = {};
  if (hasOwnDefined(input, 'slug')) {
    blog.slug = input.slug;
  }
  blog.publicFieldIds = publicFieldIds;

  const out = {
    _id: assertObjectId(input._id, 'blogCollection._id'),
    kind: 'blog',
  };

  if (hasOwnDefined(input, 'name')) {
    out.name = input.name;
  }
  if (hasOwnDefined(input, 'description')) {
    out.description = input.description;
  }

  out.fields = rawFields.map(mapFieldSchema);
  out.blog = blog;

  if (hasOwnDefined(input, 'authorId')) {
    out.createdBy =
      input.authorId === null
        ? null
        : assertObjectId(input.authorId, 'blogCollection.authorId');
  }
  if (hasOwnDefined(input, 'createdAt')) {
    out.createdAt = assertDate(input.createdAt, 'blogCollection.createdAt');
  }
  if (hasOwnDefined(input, 'updatedAt')) {
    out.updatedAt = assertDate(input.updatedAt, 'blogCollection.updatedAt');
  }
  if (hasOwnDefined(input, '__v')) {
    out.__v = input.__v;
  }

  return out;
}

function blogEntry(input) {
  assertPlainObject(input, 'blogEntry');
  assertAllowedKeys(input, BLOG_ENTRY_KEYS, 'blogEntry');

  const blog = {};
  for (const key of BLOG_ENTRY_BLOG_KEYS) {
    if (hasOwnDefined(input, key)) {
      blog[key] = input[key];
    }
  }

  let data = {};
  if (hasOwnDefined(input, 'customFieldsData')) {
    if (
      input.customFieldsData !== null &&
      !isPlainObject(input.customFieldsData)
    ) {
      throw new TypeError(
        'blogEntry.customFieldsData must be a plain object or null',
      );
    }
    data = input.customFieldsData;
  }

  const out = {
    _id: assertObjectId(input._id, 'blogEntry._id'),
  };

  if (hasOwnDefined(input, 'postTypeId')) {
    out.collectionId = assertObjectId(input.postTypeId, 'blogEntry.postTypeId');
  }
  if (hasOwnDefined(input, 'authorId')) {
    out.createdBy =
      input.authorId === null
        ? null
        : assertObjectId(input.authorId, 'blogEntry.authorId');
  }
  if (hasOwnDefined(input, 'status')) {
    out.status = input.status;
  }
  if (hasOwnDefined(input, 'publishedAt')) {
    out.publishedAt =
      input.publishedAt === null
        ? null
        : assertDate(input.publishedAt, 'blogEntry.publishedAt');
  }

  out.data = data;
  out.blog = blog;

  if (hasOwnDefined(input, 'createdAt')) {
    out.createdAt = assertDate(input.createdAt, 'blogEntry.createdAt');
  }
  if (hasOwnDefined(input, 'updatedAt')) {
    out.updatedAt = assertDate(input.updatedAt, 'blogEntry.updatedAt');
  }
  if (hasOwnDefined(input, '__v')) {
    out.__v = input.__v;
  }

  return out;
}

module.exports = { blogCollection, blogEntry };
