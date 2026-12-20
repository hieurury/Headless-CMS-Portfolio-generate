import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PosttypeService } from './posttype.service';
import { PosttypeController } from './posttype.controller';
import { Posttype, PosttypeSchema } from './schema/posttype.schema';
import { PostsModule } from '../posts/posts.module';
import { PosttypeRepository } from './posttype.repository';

@Module({
  imports: [
    PostsModule,
    MongooseModule.forFeature([
      { name: Posttype.name, schema: PosttypeSchema },
    ]),
  ],
  controllers: [PosttypeController],
  providers: [PosttypeService, PosttypeRepository],
})
export class PosttypeModule {}
