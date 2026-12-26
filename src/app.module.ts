import { TemplatesModule } from './templates/templates.module';
import { ProjectsModule } from './projects/projects.module';
import { ContentModule } from './content/content.module';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import configuration from './config/configuration';
import { AuthModule } from './auth/auth.module';
import { AccountsModule } from './accounts/accounts.module';
import { PortfoliosModule } from './portfolios/portfolios.module';
import { PagesModule } from './pages/pages.module';
import { ComponentsModule } from './components/components.module';
import { AiModule } from './ai/ai.module';
import { PublicModule } from './public/public.module';
import { UploadModule } from './upload/upload.module';
import { PosttypeModule } from './posttype/posttype.module';
import { PostsModule } from './posts/posts.module';

@Module({
  imports: [
    // ─── Global Config ───────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: '.env',
    }),

    // ─── Database ────────────────────────────────────────────────────
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('mongodbUri'),
      }),
    }),

    // ─── Feature Modules ─────────────────────────────────────────────
    AccountsModule,
    AuthModule,
    PortfoliosModule,
    PagesModule,
    TemplatesModule,
    ComponentsModule,
    AiModule,
    PublicModule,
    UploadModule,
    PosttypeModule,
    PostsModule,
    ContentModule,
    ProjectsModule,
  ],
})
export class AppModule {}
