import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

let isConfigured = false;

const hasRealCloudinaryConfig =
  Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) &&
  env.CLOUDINARY_CLOUD_NAME !== 'demo' &&
  env.CLOUDINARY_API_KEY !== '123456789012345' &&
  !env.CLOUDINARY_API_SECRET.startsWith('your_');

if (hasRealCloudinaryConfig) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  isConfigured = true;
}

export interface UploadResult {
  url: string;
  publicId: string;
}

export const uploadImageBuffer = async (
  buffer: Buffer,
  folder = 'notalone/avatars',
  mimeType = 'image/jpeg'
): Promise<UploadResult> => {
  if (!isConfigured) {
    if (env.NODE_ENV === 'production') {
      throw new AppError(
        'Custom image upload is unavailable until Cloudinary credentials are configured on the server.',
        503,
        'CLOUDINARY_NOT_CONFIGURED'
      );
    }
    // In local development or test without Cloudinary keys, generate a base64 data URI
    const base64 = buffer.toString('base64');
    const dataUri = `data:${mimeType};base64,${base64}`;
    const mockId = `mock_${Date.now()}`;
    return {
      url: dataUri,
      publicId: mockId,
    };
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [
          { width: 500, height: 500, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) {
          return reject(error || new Error('Upload failed'));
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    uploadStream.end(buffer);
  });
};

export const deleteImage = async (publicId: string): Promise<void> => {
  if (!isConfigured || !publicId || publicId.startsWith('mock_')) {
    return;
  }
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Error deleting image from Cloudinary:', err);
  }
};
