import { formsOf, validateSubmission } from '@cms/layout-core/forms';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { PublishedPages } from '../pages/published-pages';
import { PortfoliosService } from '../portfolios/portfolios.service';
import { PublishedPortfolios } from '../portfolios/published-portfolios';
import type {
  FormParams,
  InboxQuery,
  parseSubmission,
  SubmissionParams,
} from './submissions.dto';
import { SubmissionsRepository } from './submissions.repository';

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly submissions: SubmissionsRepository,
    private readonly projects: PortfoliosService,
    private readonly published: PublishedPortfolios,
    private readonly pages: PublishedPages,
  ) {}

  private async liveForm(params: FormParams, version: string) {
    const projectId = new Types.ObjectId(params.projectId);
    const pageId = new Types.ObjectId(params.pageId);
    const [published, page] = await Promise.all([
      this.published.isPublished(projectId),
      this.pages.readLayout(projectId, pageId),
    ]);
    if (!published || !page) throw new NotFoundException('Form not found');
    let forms: ReturnType<typeof formsOf>;
    try {
      forms = formsOf(page.layout);
    } catch {
      throw new NotFoundException('Form not found');
    }
    const form = forms.find(({ id }) => id === params.formId);
    if (!form) throw new NotFoundException('Form not found');
    if (form.version !== version)
      throw new ConflictException('Form changed. Reload the page.');
    return { projectId, pageId, pageTitle: page.title, form };
  }

  async submit(params: FormParams, input: ReturnType<typeof parseSubmission>) {
    const { projectId, pageId, pageTitle, form } = await this.liveForm(
      params,
      input.version,
    );
    const { errors, values } = validateSubmission(form.fields, input.values);
    if (Object.keys(errors).length)
      throw new BadRequestException({
        message: 'Invalid submission',
        fieldErrors: errors,
      });

    const fields = form.fields
      .filter(({ name }) => Object.hasOwn(values, name))
      .map(({ name, label }) => ({ name, label, value: values[name] }));
    const inserted = await this.submissions
      .insert({
        projectId,
        pageId,
        pageTitle,
        formId: form.id,
        formName: form.name,
        version: form.version,
        fields,
        requestId: input.requestId,
      })
      .catch(() => {
        // Mongoose errors may contain submitted values.
        throw new ServiceUnavailableException('Cannot store submission');
      });
    if (inserted) {
      // A concurrent unpublish, deletion or form edit invalidates a new
      // submission. Never roll back an earlier response on a duplicate retry.
      try {
        await this.liveForm(params, input.version);
      } catch (error) {
        await this.submissions.remove(params.projectId, inserted.toHexString());
        throw error;
      }
    }
    return { ok: true };
  }

  async list(owner: string, projectId: string, query: InboxQuery) {
    await this.projects.requireForPages(projectId, owner);
    return this.submissions.list(projectId, query);
  }

  async remove(owner: string, { projectId, id }: SubmissionParams) {
    await this.projects.requireForPages(projectId, owner);
    if (!(await this.submissions.remove(projectId, id)))
      throw new NotFoundException('Submission not found');
    return { deleted: true };
  }
}
