import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, isObjectIdOrHexString } from 'mongoose';
import { copyTemplate } from '@cms/layout-core/template';
import { PagesService } from '../pages/pages.service';
import { ProjectDesignService } from '../portfolios/project-design.service';
import type { CreatePortfolioDto } from '../portfolios/dto/create-portfolio.dto';
import { SavedTemplate } from './template.schema';
import type { NewTemplatePageDto, SaveTemplateDto } from './template.dto';
import { snapshot } from './snapshot';

function summary(row: SavedTemplate) {
  const { name, kind, createdAt, blockCount, disconnected } = row;
  return {
    id: String(row._id),
    name,
    kind,
    createdAt,
    blockCount,
    disconnected,
  };
}
function scoped(owner: string, id: string) {
  if (!isObjectIdOrHexString(id))
    throw new NotFoundException('Template not found');
  return { owner: new Types.ObjectId(owner), _id: id };
}

async function uniqueName<T>(action: () => Promise<T>) {
  try {
    return await action();
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 11000)
      throw new ConflictException('Template name already exists');
    throw err;
  }
}

@Injectable()
export class TemplatesService {
  constructor(
    @InjectModel(SavedTemplate.name)
    private readonly templates: Model<SavedTemplate>,
    private readonly designs: ProjectDesignService,
    private readonly pages: PagesService,
  ) {}

  async list(owner: string) {
    const rows = await this.templates
      .find({ owner })
      .select('name kind createdAt blockCount disconnected')
      .sort({ createdAt: -1, _id: -1 })
      .lean()
      .exec();
    return rows.map(summary);
  }

  async save(owner: string, dto: SaveTemplateDto) {
    const state = await this.designs.read(dto.projectId, owner);
    const data = snapshot(dto, state.draft ?? state.published);
    return summary(
      await uniqueName(() =>
        this.templates.create({
          ...data,
          owner,
          name: dto.name,
          nameKey: dto.name.toLowerCase(),
          kind: dto.kind,
        }),
      ),
    );
  }

  async read(owner: string, id: string) {
    const row = await this.templates.findOne(scoped(owner, id)).lean().exec();
    if (!row) throw new NotFoundException('Template not found');
    return {
      ...summary(row),
      layout: row.layout,
      theme: row.theme,
      meta: row.meta,
    };
  }

  async rename(owner: string, id: string, name: string) {
    const row = await uniqueName(() =>
      this.templates
        .findOneAndUpdate(
          scoped(owner, id),
          { $set: { name, nameKey: name.toLowerCase() } },
          { returnDocument: 'after' },
        )
        .exec(),
    );
    if (!row) throw new NotFoundException('Template not found');
    return summary(row);
  }

  async remove(owner: string, id: string) {
    const result = await this.templates.deleteOne(scoped(owner, id)).exec();
    if (!result.deletedCount) throw new NotFoundException('Template not found');
    return { deleted: true };
  }

  private async pageCopy(owner: string, id: string) {
    const item = await this.read(owner, id);
    if (item.kind !== 'page')
      throw new BadRequestException('Select a page template');
    return { ...item, layout: copyTemplate(item.layout, () => randomUUID()) };
  }

  async project(owner: string, id: string, dto: CreatePortfolioDto) {
    const copy = await this.pageCopy(owner, id);
    return this.pages.createProjectFromTemplate(
      owner,
      dto,
      copy.layout,
      copy.theme,
      copy.meta,
    );
  }

  async page(owner: string, id: string, dto: NewTemplatePageDto) {
    const copy = await this.pageCopy(owner, id);
    const page = await this.pages.create(dto.projectId, owner, {
      title: dto.title,
      slug: dto.slug,
      order: dto.order,
      layout: copy.layout,
      meta: copy.meta,
      isPublished: false,
    });
    return { pageId: String(page._id) };
  }
}
