import { PagesRepository } from './pages.repository';
import { PublishedPagesModule } from './published-pages.module';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Page, PageSchema } from './schemas/page.schema';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import { PagesService } from './pages.service';
import { PagesController } from './pages.controller';

@Module({
  imports: [
    PortfoliosModule,
    PublishedPagesModule,
    MongooseModule.forFeature([{ name: Page.name, schema: PageSchema }]),
  ],
  controllers: [PagesController],
  providers: [PagesService, PagesRepository],
  exports: [PublishedPagesModule, PagesService],
})
export class PagesModule {}
