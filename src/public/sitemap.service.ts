import { Injectable } from '@nestjs/common';
import { PublishedPages } from '../pages/published-pages';
import { PublishedPortfolios } from '../portfolios/published-portfolios';
import { PublishedPosts } from '../posts/published-posts';
import { AccountsService } from '../accounts/accounts.service';
import { normalizeSlug } from './public-url';
@Injectable()
export class SitemapService {
  constructor(
    private readonly publishedPages: PublishedPages,
    private readonly publishedPortfolios: PublishedPortfolios,
    private readonly publishedPosts: PublishedPosts,
    private readonly accounts: AccountsService,
  ) {}
  // ─── Sitemap Generator ────────────────────────────────────────────────────────

  async getSitemapData(): Promise<
    { urlPath: string; lastmod: Date; isPage: boolean }[]
  > {
    const data: { urlPath: string; lastmod: Date; isPage: boolean }[] = [];

    // 1. Add all users to sitemap
    const allProfiles = await this.accounts.listForSitemap();
    const addedUsernames = new Set<string>();

    for (const profile of allProfiles) {
      if (profile.username && !addedUsernames.has(profile.username)) {
        data.push({
          urlPath: `/${profile.username}`,
          lastmod: profile.updatedAt || new Date(),
          isPage: true,
        });
        addedUsernames.add(profile.username);
      }
    }

    // 2. Add published portfolios and their pages/posts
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

      // The hub page (listing posts/pages for this portfolio)
      data.push({
        urlPath: `/${username}/${p.slug}`,
        lastmod: p.updatedAt || p.createdAt || new Date(),
        isPage: false,
      });

      // Pages
      const pages = await this.publishedPages.listForSitemap(p._id);

      for (const page of pages) {
        data.push({
          urlPath: `/${username}/${p.slug}/${normalizeSlug(page.slug)}`,
          lastmod: page.updatedAt || page.createdAt || new Date(),
          isPage: true,
        });
      }

      // Posts
      const posts = await this.publishedPosts.listForSitemap(p._id);

      for (const post of posts) {
        data.push({
          urlPath: `/${username}/${p.slug}/post/${post.slug}`,
          lastmod: post.updatedAt || post.createdAt || new Date(),
          isPage: false,
        });
      }
    }

    return data;
  }
}
