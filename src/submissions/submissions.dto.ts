import { BadRequestException } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsMongoId,
  IsOptional,
  Length,
  Max,
  Min,
  isUUID,
} from 'class-validator';

export class ProjectParams {
  @IsMongoId()
  projectId: string;
}

export class FormParams extends ProjectParams {
  @IsMongoId()
  pageId: string;

  @Length(1, 128)
  formId: string;
}

export class SubmissionParams extends ProjectParams {
  @IsMongoId()
  id: string;
}

export class InboxQuery {
  @IsOptional()
  @IsMongoId()
  pageId?: string;

  @IsOptional()
  @Length(1, 128)
  formId?: string;

  @IsInt()
  @Min(1)
  @Max(1_000_000)
  @Type(() => Number)
  page = 1;
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

// Preserve visitor input types for shared validation. In particular, don't
// implicitly convert a string like "false" to a checked consent box.
export function parseSubmission(body: unknown) {
  if (
    !record(body) ||
    Object.keys(body).some(
      (key) => !['values', 'requestId', 'version', 'website'].includes(key),
    ) ||
    !record(body.values) ||
    typeof body.requestId !== 'string' ||
    !isUUID(body.requestId, '4') ||
    typeof body.version !== 'string' ||
    !body.version ||
    (body.website !== undefined && body.website !== '')
  ) {
    throw new BadRequestException('Invalid submission');
  }
  return {
    requestId: body.requestId.toLowerCase(),
    version: body.version,
    values: body.values,
  };
}
