import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Page, PageSchema } from './schemas/page.schema';
import { PublishedPages } from './published-pages';

// Portfolio publication can read live layouts without importing PagesService.
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Page.name, schema: PageSchema }]),
  ],
  providers: [PublishedPages],
  exports: [PublishedPages],
})
export class PublishedPagesModule {}
