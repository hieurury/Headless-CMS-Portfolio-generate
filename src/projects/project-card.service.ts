import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { ContentService } from '../content/content.service';
import { EntryStatus } from '../content/content.types';
import type { ProjectCardDto } from './project-card.dto';
import { ProjectsService } from './projects.service';
import { MAX_PROJECT_SOURCES } from './source-policy.dto';

@Injectable()
export class ProjectCardService {
  constructor(
    @InjectConnection() private readonly db: Connection,
    private readonly projects: ProjectsService,
    private readonly content: ContentService,
  ) {}

  async create(owner: string, projectId: string, input: ProjectCardDto) {
    const sources = await this.projects.editableSources(
      owner,
      projectId,
      input,
    );
    if (input.confirmPublic !== true)
      throw new ConflictException('Confirm publication of card data');
    if (sources.length >= MAX_PROJECT_SOURCES)
      throw new BadRequestException('Project source limit reached');

    const fields = input.fields.map(({ key, label }) => ({
      key,
      label,
      schema: { type: 'text' },
    }));
    const data = Object.fromEntries(
      input.fields.map(({ key, value }) => [key, value]),
    );
    return this.db.transaction(async (session) => {
      const { definition, entry } = await this.content.createWithFirstEntry(
        owner,
        { name: input.name, fields },
        {
          data,
          status: EntryStatus.PUBLISHED,
          publishedAt: new Date().toISOString(),
        },
        session,
      );
      // Only server-generated IDs can be granted. A stale source policy aborts both inserts.
      const saved = await this.projects.commitSources(
        owner,
        projectId,
        input.revision,
        [
          ...sources,
          {
            collectionId: definition.id,
            kind: definition.kind,
            access: 'public',
            scope: 'published',
            entryIds: [],
            fieldIds: definition.fields.map((field) => field.id),
          },
        ],
        session,
      );
      return {
        collectionId: definition.id,
        entryId: entry.id,
        fields: definition.fields.map(({ key, id }) => ({ key, id })),
        revision: saved.revision,
      };
    });
  }
}
