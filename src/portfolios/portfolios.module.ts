import { PublishedPagesModule } from '../pages/published-pages.module';
import { ProjectDesignController } from './project-design.controller';
import { ProjectDesignService } from './project-design.service';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Portfolio, PortfolioSchema } from './schemas/portfolio.schema';
import { PortfoliosService } from './portfolios.service';
import { PortfoliosRepository } from './portfolios.repository';
import { PublishedPortfolios } from './published-portfolios';
import { PortfoliosController } from './portfolios.controller';

@Module({
  imports: [
    PublishedPagesModule,
    MongooseModule.forFeature([
      { name: Portfolio.name, schema: PortfolioSchema },
    ]),
  ],
  controllers: [PortfoliosController, ProjectDesignController],
  providers: [
    ProjectDesignService,
    PortfoliosService,
    PortfoliosRepository,
    PublishedPortfolios,
  ],
  exports: [ProjectDesignService, PortfoliosService, PublishedPortfolios],
})
export class PortfoliosModule {}
