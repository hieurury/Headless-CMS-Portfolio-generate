import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { ProjectDesign } from '@cms/layout-core/design';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import type { JwtPayload } from '../common/types/jwt-payload.type';
import { ProjectDesignService } from './project-design.service';

@Controller('portfolios/:portfolioId/design')
@UseGuards(JwtAuthGuard)
export class ProjectDesignController {
  constructor(private readonly designs: ProjectDesignService) {}
  @Get()
  read(@Param('portfolioId') id: string, @CurrentUser() user: JwtPayload) {
    return this.designs.read(id, user.sub);
  }
  @Put('draft')
  save(
    @Param('portfolioId') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() body: { revision: number; design: ProjectDesign },
  ) {
    return this.designs.write(id, user.sub, body, false);
  }
  @Post('publish')
  publish(
    @Param('portfolioId') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() body: { revision: number },
  ) {
    return this.designs.write(id, user.sub, body, true);
  }
}
