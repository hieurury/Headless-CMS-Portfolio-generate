import { DynamicModule } from '../dynamic/dynamic.module';
import { ContentModule } from '../content/content.module';
import { PortfolioDiscovery } from './portfolio-discovery';
import { SitemapService } from './sitemap.service';
import { MetadataService } from './metadata.service';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import {
  Portfolio,
  PortfolioSchema,
} from '../portfolios/schemas/portfolio.schema';
import { PagesModule } from '../pages/pages.module';
import { PostsModule } from '../posts/posts.module';
import { PosttypeModule } from '../posttype/posttype.module';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [
    DynamicModule,
    ContentModule,
    AccountsModule,
    PortfoliosModule,
    PagesModule,
    PostsModule,
    // Register the referenced model for populate('postTypeId') on public posts.
    PosttypeModule,
    MongooseModule.forFeature([
      // The discovery aggregation still joins portfolios, profiles and pages.
      { name: Portfolio.name, schema: PortfolioSchema },
    ]),
  ],
  controllers: [PublicController],
  providers: [
    PublicService,
    PortfolioDiscovery,
    SitemapService,
    MetadataService,
  ],
})
export class PublicModule {}
