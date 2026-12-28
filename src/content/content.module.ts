import { PublishedEntries } from './published-entries';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BlogReads } from './blog-reads';
import { ContentController } from './content.controller';
import { ContentService } from './content.service';
import { ContentRepository } from './content.repository';
import {
  CollectionRecord,
  CollectionSchema,
  EntryRecord,
  EntrySchema,
} from './content.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CollectionRecord.name, schema: CollectionSchema },
      { name: EntryRecord.name, schema: EntrySchema },
    ]),
  ],
  controllers: [ContentController],
  providers: [PublishedEntries, ContentService, ContentRepository, BlogReads],
  exports: [ContentService, PublishedEntries],
})
export class ContentModule {}
