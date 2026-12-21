import type { CreatePortfolioDto } from '../portfolios/dto/create-portfolio.dto';
import type { UpdatePortfolioDto } from '../portfolios/dto/update-portfolio.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isObjectIdOrHexString, type ClientSession } from 'mongoose';
import { PortfoliosService } from '../portfolios/portfolios.service';
import type { PortfolioDocument } from '../portfolios/schemas/portfolio.schema';
import { ContentService } from '../content/content.service';
import type { SourcePolicyDto } from './source-policy.dto';
import {
  equalityFilter,
  readableIds,
  type ProjectDataSource,
} from './project-source';

function project(row: PortfolioDocument) {
  const {
    title,
    slug,
    description,
    isPublished,
    categories,
    meta,
    sourcePolicy,
  } = row;
  return {
    id: String(row._id),
    ownerId: String(row.owner),
    title,
    slug,
    description,
    isPublished,
    categories,
    settings: meta,
    mode: sourcePolicy === undefined ? 'legacy' : 'scoped',
    revision: sourcePolicy?.revision ?? 0,
    sources: sourcePolicy?.sources ?? [],
  };
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly portfolios: PortfoliosService,
    private readonly content: ContentService,
  ) {}

  async list(owner: string) {
    return (await this.portfolios.projectRecords(owner)).map(project);
  }

  async create(owner: string, dto: CreatePortfolioDto) {
    return project(await this.portfolios.create(owner, dto));
  }

  async get(owner: string, id: string) {
    return project(await this.requireOwned(owner, id));
  }

  async update(owner: string, id: string, dto: UpdatePortfolioDto) {
    const record = await this.requireOwned(owner, id);
    return project(await this.portfolios.updateRecord(record, dto));
  }

  async remove(owner: string, id: string) {
    if (
      !isObjectIdOrHexString(id) ||
      !(await this.portfolios.removeOwned(id, owner))
    )
      throw new NotFoundException('Project not found');
    return { deleted: true };
  }

  private async requireOwned(owner: string, id: string) {
    if (!isObjectIdOrHexString(id))
      throw new NotFoundException('Project not found');
    const [record] = await this.portfolios.projectRecords(owner, id);
    if (!record) throw new NotFoundException('Project not found');
    return record;
  }

  async editableSources(
    owner: string,
    id: string,
    input: Pick<SourcePolicyDto, 'revision' | 'confirmLegacy'>,
  ) {
    const current = await this.get(owner, id);
    if (current.revision !== input.revision)
      throw new ConflictException('Reload project before editing sources');
    if (current.mode === 'legacy' && !input.confirmLegacy)
      throw new ConflictException(
        'Confirm replacement of legacy author access',
      );
    return current.sources;
  }

  async replace(owner: string, id: string, input: SourcePolicyDto) {
    await this.editableSources(owner, id, input);
    const sources: ProjectDataSource[] = [];
    for (const source of input.sources) {
      const type = await this.content.get(owner, source.collectionId);
      if (source.scope === 'featured' && type.kind !== 'blog')
        throw new BadRequestException('Featured scope requires Blog');
      if (source.scope !== 'selected' && source.entryIds.length)
        throw new BadRequestException('Only selected scope accepts entry IDs');
      if (
        source.entryIds.length &&
        !(await this.content.containsAll(owner, type, source.entryIds))
      )
        throw new BadRequestException('Unavailable entry in collection');
      const available = readableIds(type);
      if (source.fieldIds.some((field) => !available.has(field)))
        throw new BadRequestException('Unavailable field in collection');
      const grant = { ...source, kind: type.kind };
      if (grant.scope === 'equals') {
        if (!equalityFilter(type, grant))
          throw new BadRequestException(
            'Select a readable top-level field and matching value',
          );
      } else if (
        grant.filterFieldId !== undefined ||
        grant.equals !== undefined
      )
        throw new BadRequestException('Unexpected source filter');
      sources.push(grant);
    }
    return this.commitSources(owner, id, input.revision, sources);
  }

  async commitSources(
    owner: string,
    id: string,
    revision: number,
    sources: ProjectDataSource[],
    session?: ClientSession,
  ) {
    const saved = await this.portfolios.saveSources(
      owner,
      id,
      revision,
      sources,
      session,
    );
    if (!saved)
      throw new ConflictException('Reload project before editing sources');
    return project(saved);
  }
}
