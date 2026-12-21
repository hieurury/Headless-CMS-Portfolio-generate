import { CloudinaryProvider } from './cloudinary.provider';
import { MediaRepository } from './media.repository';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { Media, MediaSchema } from './schema/media.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Media.name, schema: MediaSchema }]),
  ],
  controllers: [UploadController],
  providers: [UploadService, CloudinaryProvider, MediaRepository],
  exports: [UploadService],
})
export class UploadModule {}
