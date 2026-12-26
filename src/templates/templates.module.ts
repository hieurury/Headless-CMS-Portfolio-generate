import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PagesModule } from '../pages/pages.module';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import { SavedTemplate, TemplateSchema } from './template.schema';
import { TemplatesController } from './templates.controller';
import { TemplatesService } from './templates.service';

@Module({
  imports: [
    PagesModule,
    PortfoliosModule,
    MongooseModule.forFeature([
      { name: SavedTemplate.name, schema: TemplateSchema },
    ]),
  ],
  controllers: [TemplatesController],
  providers: [TemplatesService],
})
export class TemplatesModule {}
