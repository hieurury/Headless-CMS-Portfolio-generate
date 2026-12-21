import { Module } from '@nestjs/common';
import { PosttypeService } from './posttype.service';
import { PosttypeController } from './posttype.controller';
import { PostsModule } from '../posts/posts.module';

import { PosttypeDataModule } from './posttype-data.module';
@Module({
  imports: [PostsModule, PosttypeDataModule],
  controllers: [PosttypeController],
  exports: [PosttypeService],
  providers: [PosttypeService],
})
export class PosttypeModule {}
