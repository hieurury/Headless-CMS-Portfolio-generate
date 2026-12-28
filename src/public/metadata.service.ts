import type { PublicMetaDto } from './dto/public-meta.dto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PublicService } from './public.service';
import { publicFrontendUrl } from './public-url';
@Injectable()
export class MetadataService {
  constructor(private readonly publicService: PublicService) {}
  // ─── Bot Metadata Resolver (Prerender) ───────────────────────────────────────

  /**
   * Resolve a URL path into SEO metadata for social bots.
   * Path examples:
   * /hieurury
   * /hieurury/portfolio-slug
   * /hieurury/portfolio-slug/post/post-slug
   */
  async getMetadataByPath(path: string): Promise<PublicMetaDto> {
    path = path.split(/[?#]/, 1)[0];
    let parts: string[];
    try {
      parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    } catch {
      throw new BadRequestException('Invalid metadata path');
    }
    const frontendUrl = publicFrontendUrl();

    if (parts.length === 0) {
      return {
        title: 'Ruryfo CMS — Nền tảng tạo Portfolio cá nhân',
        description:
          'Xây dựng và chia sẻ portfolio cá nhân một cách tự động, nhanh chóng.',
        image: `${frontendUrl}/og-image.png`,
        url: frontendUrl,
        type: 'website',
      };
    }

    const username = parts[0];

    const siteImage = `${frontendUrl}/og-image.png`;
    // 1. Profile Page: /:username
    if (parts.length === 1) {
      const user = await this.publicService.getUserPublicProfile(username);
      return {
        title: `${user.fullName || username} (@${username}) — Profile | Ruryfo CMS`,
        description:
          user.slogan || `Xem profile của @${username} trên Ruryfo CMS.`,
        image: user.avatar || siteImage,
        url: `${frontendUrl}${path}`,
        type: 'profile',
      };
    }

    const portfolioSlug = parts[1];

    // 2. Blog detail: /:username/:portfolioSlug/post/:entrySlug
    if (parts[2] === 'post' && parts.length === 4) {
      const entrySlug = parts[3];
      const { blog, portfolio } = await this.publicService.blogMetadata(
        username,
        portfolioSlug,
        entrySlug,
      );
      return {
        title: `${blog.title} — ${portfolio.title}`,
        description:
          blog.excerpt || `Xem bài viết trên portfolio ${portfolio.title}`,
        image: blog.coverImage || portfolio.meta?.seo?.ogImage || siteImage,
        url: `${frontendUrl}${path}`,
        type: 'article',
      };
    }

    // A page URL must resolve to a published page, even for social crawlers.
    if (parts.length === 3 || parts.length === 4) {
      const { page, portfolio } = await this.publicService.findPublicPage(
        username,
        portfolioSlug,
        parts[2],
        parts[3],
      );
      const seo = { ...portfolio.meta?.seo, ...page.meta?.seo };
      return {
        title: parts[3]
          ? page.meta?.seo?.title || page.title
          : seo.title || page.title,
        description: seo.description ?? portfolio.description ?? '',
        image: seo.ogImage ?? '',
        url: `${frontendUrl}${path}`,
        type: 'website',
      };
    }

    // 3. Portfolio Hub: /:username/:portfolioSlug
    const portfolio = await this.publicService.findPublicPortfolio(
      username,
      portfolioSlug,
    );
    return {
      title:
        portfolio.meta?.seo?.title ||
        `${portfolio.title} | ${portfolio.ownerName || username}`,
      description:
        portfolio.meta?.seo?.description ||
        portfolio.description ||
        `Portfolio của ${portfolio.ownerName || username}`,
      image: portfolio.meta?.seo?.ogImage || portfolio.ownerAvatar || siteImage,
      url: `${frontendUrl}${path}`,
      type: 'website',
    };
  }
}
