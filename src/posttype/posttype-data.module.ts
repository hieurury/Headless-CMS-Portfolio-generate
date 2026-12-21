import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Posttype, PosttypeSchema } from './schema/posttype.schema';
import { PosttypeRepository } from './posttype.repository';

// Both the dashboard and post writes must consult the same ownership filter.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Posttype.name, schema: PosttypeSchema },
    ]),
  ],
  providers: [PosttypeRepository],
  exports: [PosttypeRepository],
})
export class PosttypeDataModule {}
