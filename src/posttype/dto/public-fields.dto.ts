import { ArrayUnique, IsArray, IsMongoId } from 'class-validator';

export class PublicFieldsDto {
  @IsArray()
  @ArrayUnique()
  @IsMongoId({ each: true })
  publicFieldIds: string[];
}
