import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';
import { PortfoliosModule } from '../portfolios/portfolios.module';
import {
  Portfolio,
  PortfolioSchema,
} from '../portfolios/schemas/portfolio.schema';
import { Page, PageSchema } from '../pages/schemas/page.schema';
import { PostsModule } from '../posts/posts.module';
import { PosttypeModule } from '../posttype/posttype.module';
import { AccountsModule } from '../accounts/accounts.module';

@Module({
  imports: [
    AccountsModule,
    PortfoliosModule,
    PostsModule,
    // Register the referenced model for populate('postTypeId') on public posts.
    PosttypeModule,
    MongooseModule.forFeature([
      // The discovery aggregation still joins portfolios, profiles, pages and posts.
      { name: Portfolio.name, schema: PortfolioSchema },
      { name: Page.name, schema: PageSchema },
    ]),
  ],
  controllers: [PublicController],
  providers: [PublicService],
})
export class PublicModule {}
