export interface FieldDefinition {
  _id: string;
  name: string;
  type: string;
  label: string;
  options?: string[];
}

export interface PostType {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  customFieldsSchema: FieldDefinition[];
  createdAt?: string;
}
export interface CreatePostTypePayload {
  name: string;
  description?: string;
  customFieldsSchema: Omit<FieldDefinition, '_id'>[];
}
