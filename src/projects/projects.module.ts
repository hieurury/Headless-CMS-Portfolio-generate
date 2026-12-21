import { ProjectPagesController } from './project-pages.controller';
import { Module } from '@nestjs/common';
import { PagesModule } from '../pages/pages.module';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import { ContentModule } from '../content/content.module';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

@Module({
  imports: [PagesModule, PortfoliosModule, ContentModule],
  controllers: [ProjectsController, ProjectPagesController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
