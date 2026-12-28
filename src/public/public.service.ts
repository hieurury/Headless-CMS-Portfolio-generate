import { designLayout } from '@cms/layout-core/design';
import { DynamicLayouts } from '../dynamic/dynamic-layouts';
import { PublishedEntries } from '../content/published-entries';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PublishedPages } from '../pages/published-pages';
import { publishedStyles, compilePageStyles } from '../pages/page-styles';
import { PublishedPortfolios } from '../portfolios/published-portfolios';
import { PublishedPosts } from '../posts/published-posts';
import { AccountsService } from '../accounts/accounts.service';
import { normalizeSlug } from './public-url';
@Injectable()
export class PublicService {
  constructor(
    private readonly dynamic: DynamicLayouts,
    private readonly entries: PublishedEntries,
    private readonly publishedPages: PublishedPages,
    private readonly publishedPortfolios: PublishedPortfolios,
    private readonly publishedPosts: PublishedPosts,
    private readonly accounts: AccountsService,
  ) {}

  // ─── Resolve username → accountId ───────────────────────────────────────────

  private async requireAccount(username: string) {
    const profile = await this.accounts.findPublicProfile(username);
    if (!profile) {
      throw new NotFoundException(`User "${username}" not found`);
    }
    return { accountId: profile.accountId, profile };
  }

  private async resolvePublishedPortfolio(username: string, slug: string) {
    const { accountId, profile } = await this.requireAccount(username);
    const portfolio = await this.publishedPortfolios.findByOwnerAndSlug(
      accountId,
      slug,
    );
    if (!portfolio) {
      throw new NotFoundException(
        `Portfolio "${slug}" not found or is not published`,
      );
    }
    return { accountId, profile, portfolio };
  }

  async readSource(
    username: string,
    slug: string,
    collectionId: string,
    id?: string,
  ) {
    const { accountId, portfolio } = await this.resolvePublishedPortfolio(
      username,
      slug,
    );
    const rows = await this.entries.list(
      String(accountId),
      portfolio.sourcePolicy,
      collectionId,
      id,
    );
    if (id === undefined) return rows;
    if (!rows.length) throw new NotFoundException('Entry not found');
    return rows[0];
  }

  // ─── User Public Profile ─────────────────────────────────────────────────────

  /**
   * GET /public/user/:username
   * Returns public profile info + list of published portfolios.
   */
  async getUserPublicProfile(username: string) {
    const { accountId, profile } = await this.requireAccount(username);
    const portfolios = await this.publishedPortfolios.listByOwner(accountId);

    // Count pages per portfolio
    const portfoliosWithCounts = await Promise.all(
      portfolios.map(async (p) => {
        const pageCount = await this.publishedPages.count(p._id);
        return {
          _id: String(p._id),
          title: p.title,
          slug: p.slug,
          description: p.description || '',
          meta: p.meta,
          categories: p.categories || [],
          pageCount,
        };
      }),
    );

    return {
      username: profile.username,
      fullName: profile.fullName ?? null,
      email: profile.email,
      avatar: profile.avatar ?? null,
      background: profile.background ?? null,
      slogan: profile.slogan ?? null,
      occupation: profile.occupation ?? null,
      interests: profile.interests ?? [],
      portfolios: portfoliosWithCounts,
    };
  }

  // ─── Portfolio Hub ───────────────────────────────────────────────────────────

  /**
   * GET /public/user/:username/:portfolioSlug
   * Returns portfolio meta + list of published pages (hub page).
   */
  async findPublicPortfolio(username: string, portfolioSlug: string) {
    const { accountId, profile, portfolio } =
      await this.resolvePublishedPortfolio(username, portfolioSlug);

    const pages = await this.publishedPages.list(portfolio._id);

    const posts = await this.publishedPosts.listForProject(
      String(accountId),
      portfolio.sourcePolicy,
    );

    return {
      username: profile.username,
      ownerName: profile.fullName ?? profile.username,
      ownerAvatar: profile.avatar ?? '',
      ownerEmail: profile.email,
      title: portfolio.title,
      slug: portfolio.slug,
      description: portfolio.description,
      meta: portfolio.meta,
      pages: pages.map((p) => ({ ...p, urlSlug: normalizeSlug(p.slug) })),
      posts,
    };
  }

  // ─── Portfolio Page ──────────────────────────────────────────────────────────

  /**
   * GET /public/user/:username/:portfolioSlug/:pageSlug
   * Returns the full layout JSON + all page navigation for the renderer.
   */
  async findPublicPage(
    username: string,
    portfolioSlug: string,
    pageSlug: string,
    entrySlug?: string,
    lists?: unknown,
  ) {
    const { accountId, profile, portfolio } =
      await this.resolvePublishedPortfolio(username, portfolioSlug);

    const allPages = await this.publishedPages.navigation(portfolio._id, true);

    const normalizedPageSlug = normalizeSlug(pageSlug);
    const page = allPages.find(
      (p) => normalizeSlug(p.slug) === normalizedPageSlug,
    );
    if (!page) {
      throw new NotFoundException(
        `Page "${pageSlug}" not found or is not published`,
      );
    }

    const fullPage = await this.publishedPages.readLayout(
      portfolio._id,
      page._id,
    );
    if (!fullPage || normalizeSlug(fullPage.slug) !== normalizedPageSlug)
      throw new NotFoundException(
        `Page "${pageSlug}" not found or is not published`,
      );

    const design = await this.publishedPortfolios.readDesign(
      portfolio._id,
      accountId,
      fullPage.layout,
    );
    const template = designLayout(fullPage.layout, design);
    const { layout, title } = await this.dynamic
      .forProject(String(accountId), portfolio.sourcePolicy)
      .render(template, { pages: allPages, entrySlug, lists });
    // A visitor never needs the owner's collection or field mappings.
    const publicLayout = !layout.logic
      ? layout
      : {
          ...layout,
          logic: {
            variables: layout.logic.variables,
            flows: layout.logic.flows.map((flow) => ({
              ...flow,
              steps: flow.steps.map((step) =>
                step.kind === 'createDraft'
                  ? {
                      id: step.id,
                      kind: step.kind,
                      when: step.when,
                      collectionId: '',
                      fields: [],
                    }
                  : step,
              ),
            })),
          },
        };
    return {
      portfolio: {
        title: portfolio.title,
        slug: portfolio.slug,
        description: portfolio.description,
        ownerName: profile.fullName ?? profile.username,
        ownerUsername: profile.username,
        meta: portfolio.meta,
      },
      page: {
        _id: fullPage._id,
        title: title ?? fullPage.title,
        slug: fullPage.slug,
        layout: publicLayout,
        ...(template === fullPage.layout
          ? publishedStyles(fullPage)
          : compilePageStyles(template)),
        ...(design && { projectTheme: design.theme }),
        meta: fullPage.meta,
      },
      allPages: allPages
        .filter((p) => !p.detailRoute)
        .map((p) => ({
          title: p.title,
          slug: p.slug,
          urlSlug: normalizeSlug(p.slug),
        })),
    };
  }

  // ─── Portfolio Post ──────────────────────────────────────────────────────────

  async postMetadata(
    username: string,
    portfolioSlug: string,
    postSlug: string,
  ) {
    const { accountId, portfolio } = await this.resolvePublishedPortfolio(
      username,
      portfolioSlug,
    );
    const post = await this.publishedPosts.metadataBySlug(
      String(accountId),
      postSlug,
      portfolio.sourcePolicy,
    );
    return { post, portfolio };
  }

  /**
   * GET /public/user/:username/:portfolioSlug/post/:postSlug
   * Returns public post data + portfolio meta.
   */
  async findPublicPost(
    username: string,
    portfolioSlug: string,
    postSlug: string,
  ) {
    const { accountId, profile, portfolio } =
      await this.resolvePublishedPortfolio(username, portfolioSlug);

    const { post, postType } = await this.publishedPosts.openBySlug(
      String(accountId),
      postSlug,
      portfolio.sourcePolicy,
    );

    const allPages = await this.publishedPages.navigation(portfolio._id);

    return {
      portfolio: {
        title: portfolio.title,
        slug: portfolio.slug,
        description: portfolio.description,
        ownerName: profile.fullName ?? profile.username,
        ownerUsername: profile.username,
        meta: portfolio.meta,
      },
      post,
      postType,
      allPages: allPages.map((p) => ({
        title: p.title,
        slug: p.slug,
        urlSlug: normalizeSlug(p.slug),
      })),
    };
  }
}
