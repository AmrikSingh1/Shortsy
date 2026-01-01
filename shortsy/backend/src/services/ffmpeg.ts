import { spawn } from 'child_process';
import { promisify } from 'util';
import { exec } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { getCaptionTemplate } from './captionTemplates';

const execPromise = promisify(exec);

export interface ClipOptions {
  videoUrl: string;
  startTime: number;
  endTime: number;
  outputPath: string;
  videoId: string;
  aspectRatio?: '16:9' | '9:16'; // Default to 9:16 for social media
  captionTemplate?: string; // Template ID for caption styling
}

// Cache for stream URLs to avoid repeated yt-dlp calls
const streamUrlCache = new Map<string, string>();

/**
 * Get direct stream URL from yt-dlp with caching
 */
async function getStreamUrl(videoUrl: string): Promise<string> {
  try {
    // Check cache first
    if (streamUrlCache.has(videoUrl)) {
      console.log(`🚀 Using cached stream URL for faster processing`);
      return streamUrlCache.get(videoUrl)!;
    }

    const { stdout } = await execPromise(`yt-dlp -f "best[ext=mp4]/best" -g "${videoUrl}"`);
    const streamUrl = stdout.trim();
    
    // Cache the result
    streamUrlCache.set(videoUrl, streamUrl);
    console.log(`💾 Cached stream URL for future use`);
    
    return streamUrl;
  } catch (error: any) {
    console.error('Error getting stream URL:', error.message);
    throw new Error(`Failed to get video stream: ${error.message}`);
  }
}

/**
 * Extract clip using FFmpeg with yt-dlp stream (no full download)
 * Supports 9:16 aspect ratio for social media shorts
 */
export async function extractClip(options: ClipOptions): Promise<string> {
  const { videoUrl, startTime, endTime, outputPath, aspectRatio = '9:16' } = options;
  
  return new Promise(async (resolve, reject) => {
    try {
      console.log(`🎬 Extracting clip: ${startTime}s - ${endTime}s (${aspectRatio})`);

      // Get stream URL
      const streamUrl = await getStreamUrl(videoUrl);
      
      const duration = endTime - startTime;

      // Build FFmpeg arguments
      const args = [
        '-ss', startTime.toString(),
        '-i', streamUrl,
        '-t', duration.toString()
      ];

      // Add aspect ratio conversion if 9:16 (vertical video for TikTok/Instagram/YouTube Shorts)
      if (aspectRatio === '9:16') {
        // Crop to 9:16 from center with smart scaling - optimized for speed
        args.push(
          '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
          '-c:v', 'libx264',
          '-profile:v', 'baseline', // Faster encoding than 'high'
          '-level', '3.1',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac',
          '-b:a', '96k', // Lower bitrate for faster encoding
          '-preset', 'ultrafast', // Fastest encoding preset
          '-crf', '28', // Higher CRF for faster encoding
          '-threads', '0' // Use all available CPU cores
        );
      } else {
        // Keep original aspect ratio (16:9) - optimized for speed
        args.push(
          '-c:v', 'libx264',
          '-profile:v', 'baseline',
          '-c:a', 'aac',
          '-b:a', '96k',
          '-preset', 'ultrafast',
          '-crf', '28',
          '-threads', '0'
        );
      }

      args.push('-y', outputPath);

      console.log(`🔧 FFmpeg extract command: ffmpeg ${args.join(' ')}`);

      const ffmpeg = spawn('ffmpeg', args);

      let stderr = '';

      ffmpeg.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      ffmpeg.on('close', (code) => {
        if (code === 0) {
          console.log(`✅ Clip extracted: ${outputPath}`);
          resolve(outputPath);
        } else {
          console.error('FFmpeg stderr:', stderr);
          reject(new Error(`FFmpeg exited with code ${code}`));
        }
      });

      ffmpeg.on('error', (error) => {
        reject(new Error(`FFmpeg error: ${error.message}`));
      });

    } catch (error: any) {
      reject(error);
    }
  });
}

/**
 * Burn subtitles into video using FFmpeg with template support
 */
export async function burnSubtitles(
  videoPath: string,
  subtitlePath: string,
  outputPath: string,
  templateId: string = 'classic'
): Promise<string> {
  return new Promise((resolve, reject) => {
    console.log(`📝 Burning subtitles into video...`);
    console.log(`📁 Video path: ${videoPath}`);
    console.log(`📁 Subtitle path: ${subtitlePath}`);
    console.log(`📁 Output path: ${outputPath}`);

    // Check if files exist
    if (!fs.existsSync(videoPath)) {
      reject(new Error(`Video file does not exist: ${videoPath}`));
      return;
    }

    if (!fs.existsSync(subtitlePath)) {
      reject(new Error(`Subtitle file does not exist: ${subtitlePath}`));
      return;
    }

    // Verify subtitle file content and size
    try {
      const stats = fs.statSync(subtitlePath);
      const subtitleContent = fs.readFileSync(subtitlePath, 'utf-8');
      console.log(`📄 Subtitle file size: ${stats.size} bytes`);
      console.log(`📄 Subtitle content preview (first 300 chars):\n${subtitleContent.substring(0, 300)}...`);
      
      if (stats.size === 0) {
        reject(new Error(`Subtitle file is empty: ${subtitlePath}`));
        return;
      }
    } catch (error: any) {
      reject(new Error(`Cannot read subtitle file: ${error.message}`));
      return;
    }

    // Use absolute paths
    const absoluteVideoPath = path.resolve(videoPath);
    const absoluteSubtitlePath = path.resolve(subtitlePath);
    const absoluteOutputPath = path.resolve(outputPath);

    // Get caption template style
    const template = getCaptionTemplate(templateId);
    console.log(`🎨 Using caption template: ${template.name}`);

    // Escape subtitle path for FFmpeg (different approach for macOS/Linux)
    // Remove any potential problematic characters and use forward slashes
    const escapedSubPath = absoluteSubtitlePath.replace(/\\/g, '/').replace(/'/g, "'\\''");

    const args = [
      '-i', absoluteVideoPath,
      '-vf', `subtitles='${escapedSubPath}':force_style='${template.style}'`,
      '-c:a', 'copy',
      '-preset', 'ultrafast', // Fastest preset for subtitle burning
      '-threads', '0', // Use all CPU cores
      '-y',
      absoluteOutputPath
    ];

    console.log(`🔧 FFmpeg command: ffmpeg ${args.join(' ')}`);

    const ffmpeg = spawn('ffmpeg', args);

    let stderr = '';
    let stdout = '';

    ffmpeg.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    ffmpeg.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ Subtitles burned: ${absoluteOutputPath}`);
        // Clean up temporary files (raw video and subtitle, but keep final output)
        try {
          if (fs.existsSync(videoPath)) {
            fs.unlinkSync(videoPath);
            console.log(`🧹 Cleaned up raw video: ${videoPath}`);
          }
          if (fs.existsSync(subtitlePath)) {
            fs.unlinkSync(subtitlePath);
            console.log(`🧹 Cleaned up subtitle file: ${subtitlePath}`);
          }
        } catch (cleanupError: any) {
          console.warn('⚠️ Failed to cleanup temp files:', cleanupError.message);
        }
        // Return the absolute path to the final video with burned subtitles
        resolve(absoluteOutputPath);
      } else {
        console.error('❌ FFmpeg subtitle burn failed');
        console.error('FFmpeg stderr:', stderr);
        if (stdout) console.error('FFmpeg stdout:', stdout);
        reject(new Error(`FFmpeg subtitle burn failed with code ${code}`));
      }
    });

    ffmpeg.on('error', (error) => {
      console.error('❌ FFmpeg process error:', error);
      reject(new Error(`FFmpeg subtitle burn error: ${error.message}`));
    });
  });
}

/**
 * Create SRT subtitle file from captions
 */
export function createSRTFile(
  captions: { text: string; start: number; end: number }[],
  outputPath: string
): string {
  let srtContent = '';

  captions.forEach((caption, index) => {
    const startTime = formatSRTTime(caption.start);
    const endTime = formatSRTTime(caption.end);
    
    srtContent += `${index + 1}\n`;
    srtContent += `${startTime} --> ${endTime}\n`;
    srtContent += `${caption.text}\n\n`;
  });

  fs.writeFileSync(outputPath, srtContent, 'utf-8');
  console.log(`📄 SRT file created: ${outputPath}`);
  
  return outputPath;
}

/**
 * Format time in seconds to SRT format (HH:MM:SS,mmm)
 */
function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 1000);

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
}

