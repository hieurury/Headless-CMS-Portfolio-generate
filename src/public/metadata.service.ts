import type { PublicMetaDto } from './dto/public-meta.dto';
import { Injectable } from '@nestjs/common';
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
    const parts = path.split('/').filter(Boolean);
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

    // 2. Post Page: /:username/:portfolioSlug/post/:postSlug
    if (parts[2] === 'post' && parts.length === 4) {
      const postSlug = parts[3];
      const { post, portfolio } = await this.publicService.findPublicPost(
        username,
        portfolioSlug,
        postSlug,
      );
      return {
        title: `${post.title} — ${portfolio.title}`,
        description:
          post.excerpt || `Xem bài viết trên portfolio ${portfolio.title}`,
        image: post.coverImage || portfolio.meta?.seo?.ogImage || siteImage,
        url: `${frontendUrl}${path}`,
        type: 'article',
      };
    }

    // 3. Portfolio Hub/Page: /:username/:portfolioSlug[/something]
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
