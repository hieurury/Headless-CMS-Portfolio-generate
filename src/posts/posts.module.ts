import { PosttypeDataModule } from '../posttype/posttype-data.module';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { PostsRepository } from './posts.repository';
import { PublishedPosts } from './published-posts';
import { Post, PostSchema } from './schemas/post.schema';

@Module({
  imports: [
    PosttypeDataModule,
    MongooseModule.forFeature([{ name: Post.name, schema: PostSchema }]),
  ],
  controllers: [PostsController],
  providers: [PostsService, PostsRepository, PublishedPosts],
  exports: [PostsService, PublishedPosts],
})
export class PostsModule {}
