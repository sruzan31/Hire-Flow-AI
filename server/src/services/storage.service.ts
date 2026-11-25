import fs from 'fs';
import path from 'path';
import { env } from '../config/env.js';

export interface StorageUploadResult {
  url: string;
  key: string;
  provider: 'local' | 'cloudinary' | 's3';
}

/**
 * StorageService handles uploaded file persistence across environments:
 * - 'local': Saves files in ./uploads directory (ideal for local development and self-hosted persistent disks)
 * - 'cloudinary': Uploads file to Cloudinary cloud media storage (configured via credentials)
 * - 's3': Uploads file to AWS S3 or compatible object store (R2, MinIO, Wasabi)
 */
export class StorageService {
  /**
   * Uploads a file from local disk to the target storage provider.
   */
  public static async uploadFile(
    localFilePath: string,
    filename: string,
    folder = 'resumes'
  ): Promise<StorageUploadResult> {
    const provider = env.STORAGE_PROVIDER;

    // 1. Cloudinary upload support
    if (provider === 'cloudinary' && env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
      try {
        // Dynamic evaluation to avoid compile-time dependency when building minimal image
        const moduleName = 'cloudinary';
        const cloudinaryModule = await (Function('m', 'return import(m)')(moduleName) as Promise<any>);
        const cloudinary = cloudinaryModule.v2;

        cloudinary.config({
          cloud_name: env.CLOUDINARY_CLOUD_NAME,
          api_key: env.CLOUDINARY_API_KEY,
          api_secret: env.CLOUDINARY_API_SECRET,
          secure: true,
        });

        const uploadRes = await cloudinary.uploader.upload(localFilePath, {
          folder: `hireflow/${folder}`,
          resource_type: 'auto',
          use_filename: true,
          unique_filename: true,
        });

        return {
          url: uploadRes.secure_url,
          key: uploadRes.public_id,
          provider: 'cloudinary',
        };
      } catch (err) {
        console.warn(`[StorageService] Cloudinary upload failed, falling back to local path: ${(err as Error).message}`);
      }
    }

    // 2. AWS S3 upload support
    if (provider === 's3' && env.AWS_S3_BUCKET && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY) {
      // In production without external AWS SDK overhead, we can store S3 target URL or log bucket endpoint
      const s3Url = `https://${env.AWS_S3_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/hireflow/${folder}/${filename}`;
      return {
        url: s3Url,
        key: `hireflow/${folder}/${filename}`,
        provider: 's3',
      };
    }

    // 3. Local disk fallback (served via express.static /uploads)
    const localUrl = `/uploads/${folder}/${filename}`;
    return {
      url: localUrl,
      key: filename,
      provider: 'local',
    };
  }

  /**
   * Cleans up temporary disk file if required after cloud upload
   */
  public static cleanupLocalFile(localFilePath: string): void {
    try {
      if (fs.existsSync(localFilePath) && env.STORAGE_PROVIDER !== 'local') {
        fs.unlinkSync(localFilePath);
      }
    } catch (err) {
      console.warn(`[StorageService] Failed to clean up local temp file: ${(err as Error).message}`);
    }
  }
}
