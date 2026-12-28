import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContentService } from '../content/content.service';
import { EntryStatus } from '../content/content.types';
import { PagesService } from '../pages/pages.service';
import type { DraftActionDto } from './project-logic.controller';
import { draftSignature } from '@cms/layout-core/logic';
import { publicSource } from './project-source';
import { ProjectsService } from './projects.service';

@Injectable()
export class ProjectLogicService {
  constructor(
    private readonly pages: PagesService,
    private readonly projects: ProjectsService,
    private readonly content: ContentService,
  ) {}

  async createDraft(
    owner: string,
    projectId: string,
    pageId: string,
    input: DraftActionDto,
  ) {
    // Only the owner's saved preview determines the action and its destination.
    const page = await this.pages.findOne(projectId, pageId, owner);
    const { logic } = (page.draft ?? page).layout;
    const flow = logic?.flows.find((item) => item.id === input.flowId);
    const step = flow?.steps.find((item) => item.id === input.stepId);
    if (
      !logic ||
      !flow ||
      flow.trigger === 'load' ||
      step?.kind !== 'createDraft'
    )
      throw new NotFoundException('Draft action not found');

    if (input.expected !== draftSignature(step))
      throw new ConflictException('Draft action changed. Reload the preview.');

    const needed = new Set(step.fields.map((pair) => pair.variableId));
    if (
      !needed.size ||
      Object.keys(input.values).length !== needed.size ||
      [...needed].some((id) => !Object.hasOwn(input.values, id))
    )
      throw new BadRequestException(
        'Supply exactly the mapped variable values',
      );

    // A public read grant only restricts the target. It never grants write
    // access. Both the Page and the Collection must belong to the caller.
    const project = await this.projects.get(owner, projectId);
    const source = publicSource(project, step.collectionId);
    if (source?.kind !== 'custom')
      throw new ForbiddenException('Collection unavailable for this project');
    const type = await this.content.get(owner, step.collectionId);
    if (type.kind !== 'custom')
      throw new ForbiddenException('Draft actions require a custom collection');

    const data: Record<string, unknown> = {};
    for (const { fieldId, variableId } of step.fields) {
      const field = type.fields.find((f) => f.id === fieldId);
      if (!field || !source.fieldIds.includes(fieldId))
        throw new ForbiddenException('Field unavailable for this project');
      const variable = logic.variables.find((v) => v.id === variableId);
      const value = input.values[variableId];
      const kind = field.schema.type;
      const expected = kind === 'text' ? 'string' : kind;
      if (
        !variable ||
        Object.hasOwn(data, field.key) ||
        !['text', 'number', 'boolean'].includes(kind) ||
        typeof variable.initial !== expected ||
        typeof value !== expected
      )
        throw new BadRequestException('Invalid draft field mapping or value');
      data[field.key] = value;
    }
    const entry = await this.content.createEntry(owner, type.id, {
      status: EntryStatus.DRAFT,
      data,
    });
    return { entryId: entry.id };
  }
}
