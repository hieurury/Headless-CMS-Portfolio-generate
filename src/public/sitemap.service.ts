import { DynamicLayouts } from '../dynamic/dynamic-layouts';
import { Injectable } from '@nestjs/common';
import { PublishedPages } from '../pages/published-pages';
import { PublishedPortfolios } from '../portfolios/published-portfolios';
import { PublishedEntries } from '../content/published-entries';
import { AccountsService } from '../accounts/accounts.service';
import { normalizeSlug } from './public-url';
@Injectable()
export class SitemapService {
  constructor(
    private readonly dynamic: DynamicLayouts,
    private readonly publishedPages: PublishedPages,
    private readonly publishedPortfolios: PublishedPortfolios,
    private readonly entries: PublishedEntries,
    private readonly accounts: AccountsService,
  ) {}
  // ─── Sitemap Generator ────────────────────────────────────────────────────────

  async getSitemapData(): Promise<
    { urlPath: string; lastmod?: Date; isPage: boolean }[]
  > {
    const data: { urlPath: string; lastmod?: Date; isPage: boolean }[] = [];

    // 1. Add all users to sitemap
    const allProfiles = await this.accounts.listForSitemap();
    const addedUsernames = new Set<string>();

    for (const profile of allProfiles) {
      if (profile.username && !addedUsernames.has(profile.username)) {
        data.push({
          urlPath: `/${profile.username}`,
          lastmod: profile.updatedAt,
          isPage: true,
        });
        addedUsernames.add(profile.username);
      }
    }

    // 2. Add published portfolios and their pages and Blog entries
    const portfolios = await this.publishedPortfolios.listForSitemap();

    // Cache profiles by accountId to avoid N+1 queries
    const profileMap = new Map(
      allProfiles.map((p) => [p.accountId.toString(), p]),
    );

    for (const p of portfolios) {
      if (!p.owner) continue;

      const ownerProfile = profileMap.get(p.owner.toString());
      const username = ownerProfile?.username;
      if (!username) continue;

      // The hub page (listing Blog entries and pages for this portfolio)
      data.push({
        urlPath: `/${username}/${p.slug}`,
        lastmod: p.updatedAt,
        isPage: false,
      });

      // Pages
      const pages = await this.publishedPages.listForSitemap(p._id);

      const renderer = this.dynamic.forProject(String(p.owner), p.sourcePolicy);
      for (const page of pages) {
        if (page.detailRoute) {
          for (const slug of await renderer.slugs(page.detailRoute)) {
            data.push({
              urlPath: `/${username}/${p.slug}/${normalizeSlug(page.slug)}/${encodeURIComponent(slug)}`,
              isPage: true,
            });
          }
          continue;
        }
        data.push({
          urlPath: `/${username}/${p.slug}/${normalizeSlug(page.slug)}`,
          lastmod: page.updatedAt,
          isPage: true,
        });
      }

      // Blog entries
      const blogEntries = await this.entries.blog.listForSitemap(
        String(p.owner),
        p.sourcePolicy,
      );

      for (const entry of blogEntries) {
        data.push({
          urlPath: `/${username}/${p.slug}/post/${entry.slug}`,
          lastmod: entry.updatedAt,
          isPage: false,
        });
      }
    }

    return data;
  }
}
