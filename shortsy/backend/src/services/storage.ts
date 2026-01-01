import admin from 'firebase-admin';
import * as fs from 'fs';

export interface UploadResult {
  url: string;
  key: string;
  bucket: string;
}

/**
 * Upload a file to Firebase Storage
 */
export async function uploadToFirebase(
  filePath: string,
  key: string,
  contentType: string = 'video/mp4'
): Promise<UploadResult> {
  try {
    console.log(`☁️  Uploading to Firebase Storage: ${key}`);
    console.log(`📁 File path: ${filePath}`);

    // Verify file exists
    if (!fs.existsSync(filePath)) {
      throw new Error(`File does not exist: ${filePath}`);
    }

    const stats = fs.statSync(filePath);
    console.log(`📊 File size: ${stats.size} bytes`);

    if (stats.size === 0) {
      throw new Error(`File is empty: ${filePath}`);
    }

    // Get Firebase Storage bucket
    const bucket = admin.storage().bucket('shortsy-dd8ce.firebasestorage.app');
    
    console.log(`🚀 Uploading to Firebase bucket: ${bucket.name}`);

    // Upload file to Firebase Storage
    const file = bucket.file(key);
    
    await bucket.upload(filePath, {
      destination: key,
      metadata: {
        contentType: contentType,
        cacheControl: 'public, max-age=31536000'
      },
      public: true // Make file publicly accessible
    });

    console.log(`✅ Firebase upload completed successfully!`);

    // Get public URL
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${key}`;
    console.log(`📍 Public URL: ${publicUrl}`);

    // Clean up local file
    try {
      fs.unlinkSync(filePath);
      console.log(`🧹 Cleaned up file: ${filePath}`);
    } catch (cleanupError: any) {
      console.warn(`⚠️ Cleanup failed: ${cleanupError.message}`);
    }

    return {
      url: publicUrl,
      key,
      bucket: bucket.name
    };

  } catch (error: any) {
    console.error('❌ Firebase upload failed:', error.message);
    console.error('Error details:', error);
    throw new Error(`Firebase upload failed: ${error.message}`);
  }
}

/**
 * Generate storage key for a clip
 */
export function generateStorageKey(videoId: string, clipIndex: number): string {
  const timestamp = Date.now();
  return `clips/${videoId}/${timestamp}-clip-${clipIndex}.mp4`;
}

/**
 * Upload multiple files in parallel
 */
export async function uploadMultipleToFirebase(
  files: Array<{ path: string; key: string; contentType?: string }>
): Promise<UploadResult[]> {
  const uploadPromises = files.map(file =>
    uploadToFirebase(file.path, file.key, file.contentType)
  );
  
  return Promise.all(uploadPromises);
}
