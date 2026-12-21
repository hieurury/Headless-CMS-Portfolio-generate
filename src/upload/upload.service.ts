import { CloudinaryProvider } from './cloudinary.provider';
import { MediaRepository } from './media.repository';
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { MEDIA_TYPE, MediaDocument } from './schema/media.schema';
@Injectable()
export class UploadService {
  constructor(
    private readonly cloud: CloudinaryProvider,
    private readonly media: MediaRepository,
  ) {}
  // ─── Upload ───────────────────────────────────────────────────────────────

  async uploadImage(
    file: Express.Multer.File,
    userId: string,
    folder = 'Uncategorized',
  ): Promise<MediaDocument> {
    const uploaded = await this.uploadToCloudinary(file.buffer, folder);

    return this.media.create(userId, {
      folder,
      url: uploaded.url,
      publicId: uploaded.publicId,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      type: MEDIA_TYPE.IMAGE,
    });
  }

  // ─── List ─────────────────────────────────────────────────────────────────

  async getMediaByUser(
    userId: string,
    folder?: string,
  ): Promise<MediaDocument[]> {
    return this.media.getMediaByUser(userId, folder);
  }

  /** Return unique folder names owned by the user */
  async getFoldersByUser(userId: string): Promise<string[]> {
    const folders = await this.media.listFolders(userId);
    return folders.filter((f) => f && f !== 'Uncategorized');
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async deleteMedia(mediaId: string, userId: string): Promise<void> {
    const media = await this.media.findById(mediaId);
    if (!media) throw new NotFoundException('Media not found');
    if (media.userId.toString() !== userId) {
      throw new ForbiddenException('You do not own this media');
    }

    await this.cloud.destroy(media.publicId);
    await this.media.remove(mediaId);
  }

  // ─── Internal helpers ─────────────────────────────────────────────────────

  async uploadToCloudinary(
    buffer: Buffer,
    folder = 'cms-portfolio',
  ): Promise<{ url: string; publicId: string }> {
    return this.cloud.upload(buffer, folder);
  }
  /** @deprecated Use uploadToCloudinary instead */
  async uploadImageToCloudinary(
    buffer: Buffer,
    folder = 'cms-portfolio',
  ): Promise<{ url: string; publicId: string }> {
    return this.uploadToCloudinary(buffer, folder);
  }
}
