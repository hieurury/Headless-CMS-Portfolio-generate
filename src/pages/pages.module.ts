import { PagesRepository } from './pages.repository';
import { PublishedPages } from './published-pages';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Page, PageSchema } from './schemas/page.schema';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import { PagesService } from './pages.service';
import { PagesController } from './pages.controller';

@Module({
  imports: [
    PortfoliosModule,
    MongooseModule.forFeature([{ name: Page.name, schema: PageSchema }]),
  ],
  controllers: [PagesController],
  providers: [PagesService, PagesRepository, PublishedPages],
  exports: [PublishedPages, PagesService],
})
export class PagesModule {}
