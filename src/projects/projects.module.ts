import { DynamicModule } from '../dynamic/dynamic.module';
import { ProjectCardController } from './project-card.controller';
import { ProjectCardService } from './project-card.service';
import { ProjectLogicController } from './project-logic.controller';
import { ProjectLogicService } from './project-logic.service';
import { ProjectPreviewController } from './project-preview.controller';
import { ProjectPagesController } from './project-pages.controller';
import { Module } from '@nestjs/common';
import { PagesModule } from '../pages/pages.module';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import { ContentModule } from '../content/content.module';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DynamicModule, PagesModule, PortfoliosModule, ContentModule],
  controllers: [
    ProjectsController,
    ProjectPagesController,
    ProjectPreviewController,
    ProjectCardController,
    ProjectLogicController,
  ],
  providers: [ProjectsService, ProjectCardService, ProjectLogicService],
})
export class ProjectsModule {}
