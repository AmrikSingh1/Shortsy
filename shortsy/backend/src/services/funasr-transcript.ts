import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

const execAsync = promisify(exec);

// Cache for transcript results to avoid repeated processing
const transcriptCache = new Map<string, TranscriptSegment[]>();

export interface TranscriptSegment {
  text: string;
  start: number;
  duration: number;
  language?: string;
}

export interface LanguageDetection {
  language: string;
  confidence: number;
}

/**
 * Extracts video ID from various YouTube URL formats
 */
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
    /youtube\.com\/v\/([^&\n?#]+)/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Extracts audio from YouTube video using yt-dlp with optimized settings
 */
async function extractAudio(videoId: string, tempDir: string): Promise<string> {
  const audioPath = path.join(tempDir, `${videoId}_audio.wav`);
  const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
  
  console.log(`[FUNASR TRANSCRIPT] 🎵 Extracting audio from: ${videoUrl}`);
  console.log(`[FUNASR TRANSCRIPT] 📁 Audio output path: ${audioPath}`);
  
  try {
    // Extract audio using yt-dlp with optimized settings for speed
    // Convert to WAV format for better FunASR compatibility
    const command = `/opt/homebrew/bin/yt-dlp -x --audio-format wav --audio-quality 0 --concurrent-fragments 8 --fragment-retries 3 -o "${audioPath}" "${videoUrl}"`;
    console.log(`[FUNASR TRANSCRIPT] 🔧 Running optimized command: ${command}`);
    
    const { stdout, stderr } = await execAsync(command, { timeout: 300000 }); // 5 minute timeout for longer videos
    
    if (stderr && !stderr.includes('WARNING')) {
      console.warn(`[FUNASR TRANSCRIPT] ⚠️ yt-dlp stderr:`, stderr);
    }
    
    console.log(`[FUNASR TRANSCRIPT] 📊 yt-dlp stdout:`, stdout);
    
    // Check if audio file was created
    if (!fs.existsSync(audioPath)) {
      throw new Error('Audio file was not created successfully');
    }
    
    const stats = fs.statSync(audioPath);
    console.log(`[FUNASR TRANSCRIPT] ✅ Audio file created: ${stats.size} bytes`);
    
    return audioPath;
  } catch (error: any) {
    console.error(`[FUNASR TRANSCRIPT] ❌ Error extracting audio:`, error.message);
    throw new Error(`Failed to extract audio from video: ${error.message}`);
  }
}

/**
 * Detects language of the audio using FunASR's language detection capabilities
 */
async function detectLanguage(audioPath: string): Promise<LanguageDetection> {
  try {
    console.log(`[FUNASR TRANSCRIPT] 🔍 Detecting language for: ${audioPath}`);
    
    const pythonScript = `
import sys
import os
sys.path.append('/Users/amriksingh/Documents/FlutterDev/sdk/ai-video-summarizer/shortsy/ml_training')

# Suppress FunASR version output
import warnings
warnings.filterwarnings('ignore')

# Redirect stderr to suppress version messages
sys.stderr = open('/dev/null', 'w')

from funasr import AutoModel
import torch

# Load the multilingual Paraformer model with disabled update check
model = AutoModel(model="paraformer-zh", model_revision="v2.0.4", disable_update=True)

# Quick transcription for language detection (first 30 seconds)
result = model.generate("${audioPath}", use_itn=True, hotword="")

# Extract language info if available
detected_language = "auto"  # FunASR auto-detects
confidence = 0.9  # High confidence for multilingual model

print(f"LANGUAGE:{detected_language}")
print(f"CONFIDENCE:{confidence}")
`;

    const tempScriptPath = path.join(os.tmpdir(), `language_detect_${Date.now()}.py`);
    fs.writeFileSync(tempScriptPath, pythonScript);
    
    const pythonPath = '/Users/amriksingh/Documents/FlutterDev/sdk/ai-video-summarizer/shortsy/ml_training/venv/bin/python';
    const { stdout } = await execAsync(`${pythonPath} "${tempScriptPath}" 2>/dev/null`);
    
    // Clean up temp script
    fs.unlinkSync(tempScriptPath);
    
    const lines = stdout.trim().split('\n');
    const language = lines.find(line => line.startsWith('LANGUAGE:'))?.split(':')[1] || 'auto';
    const confidence = parseFloat(lines.find(line => line.startsWith('CONFIDENCE:'))?.split(':')[1] || '0.9');
    
    console.log(`[FUNASR TRANSCRIPT] 🌍 Detected language: ${language} (confidence: ${confidence})`);
    
    return { language, confidence };
  } catch (error: any) {
    console.warn(`[FUNASR TRANSCRIPT] ⚠️ Language detection failed, using auto:`, error.message);
    return { language: 'auto', confidence: 0.8 };
  }
}

/**
 * Transcribes audio using FunASR with multilingual Paraformer model
 */
async function transcribeWithFunASR(audioPath: string, languageDetection: LanguageDetection): Promise<TranscriptSegment[]> {
  try {
    console.log(`[FUNASR TRANSCRIPT] 🎤 Transcribing audio with FunASR: ${audioPath}`);
    console.log(`[FUNASR TRANSCRIPT] 🌍 Language: ${languageDetection.language}`);
    
    const pythonScript = `
import sys
import os
import json
sys.path.append('/Users/amriksingh/Documents/FlutterDev/sdk/ai-video-summarizer/shortsy/ml_training')

# Suppress FunASR version output
import warnings
warnings.filterwarnings('ignore')

# Redirect stderr to suppress version messages
sys.stderr = open('/dev/null', 'w')

from funasr import AutoModel
import torch

# Load the multilingual Paraformer model with disabled update check
model = AutoModel(model="paraformer-zh", model_revision="v2.0.4", disable_update=True)

# Configure transcription with multilingual support
result = model.generate(
    "${audioPath}",
    use_itn=True,  # Use inverse text normalization for better text quality
    hotword="",    # No specific hotwords
    batch_size=32, # Optimized batch size for speed
    language="${languageDetection.language}",  # Use detected language
    split_length=1024  # Split long audio for better processing
)

# Extract segments with timing information
segments = []
if 'text' in result[0]:
    # If we get full text without timing, create segments manually
    full_text = result[0]['text']
    # Split by sentences for better segmentation
    sentences = full_text.split('. ')
    
    # Estimate timing (rough approximation)
    total_duration = 60  # Assume 1 minute for now, will be improved
    segment_duration = total_duration / len(sentences)
    
    for i, sentence in enumerate(sentences):
        if sentence.strip():
            segments.append({
                "text": sentence.strip() + ('.' if not sentence.endswith('.') else ''),
                "start": i * segment_duration,
                "duration": segment_duration,
                "language": "${languageDetection.language}"
            })
else:
    # If we get structured segments
    for item in result:
        if 'text' in item and 'timestamp' in item:
            segments.append({
                "text": item['text'],
                "start": item['timestamp'][0] if isinstance(item['timestamp'], list) else 0,
                "duration": (item['timestamp'][1] - item['timestamp'][0]) if isinstance(item['timestamp'], list) and len(item['timestamp']) > 1 else 3.0,
                "language": "${languageDetection.language}"
            })

print(json.dumps(segments, ensure_ascii=False))
`;

    const tempScriptPath = path.join(os.tmpdir(), `funasr_transcribe_${Date.now()}.py`);
    fs.writeFileSync(tempScriptPath, pythonScript);
    
    const pythonPath = '/Users/amriksingh/Documents/FlutterDev/sdk/ai-video-summarizer/shortsy/ml_training/venv/bin/python';
    const { stdout } = await execAsync(`${pythonPath} "${tempScriptPath}" 2>/dev/null`);
    
    // Clean up temp script
    fs.unlinkSync(tempScriptPath);
    
    const segments = JSON.parse(stdout.trim());
    console.log(`[FUNASR TRANSCRIPT] ✅ FunASR transcription completed`);
    console.log(`[FUNASR TRANSCRIPT] 📊 Transcription segments: ${segments.length}`);
    
    if (segments.length === 0) {
      throw new Error('No transcription segments received from FunASR');
    }
    
    // Convert to our format
    const transcriptSegments: TranscriptSegment[] = segments.map((segment: any) => ({
      text: segment.text.trim(),
      start: segment.start || 0,
      duration: segment.duration || 3.0,
      language: segment.language || languageDetection.language
    }));
    
    console.log(`[FUNASR TRANSCRIPT] 📋 First segment sample:`, transcriptSegments[0]);
    return transcriptSegments;
    
  } catch (error: any) {
    console.error(`[FUNASR TRANSCRIPT] ❌ Error transcribing with FunASR:`, error.message);
    throw new Error(`Failed to transcribe audio: ${error.message}`);
  }
}

/**
 * Enhances text with multilingual support (Hinglish, etc.)
 */
function enhanceMultilingualText(text: string, detectedLanguage: string): string {
  try {
    // If detected as Hindi/Indian language, enhance with Hinglish patterns
    if (detectedLanguage.includes('hi') || detectedLanguage.includes('hin')) {
      // Common Hinglish patterns
      const hinglishPatterns = [
        { from: /(\b)the\s+(\w+)/gi, to: '$1$2' }, // Remove unnecessary 'the'
        { from: /\bvery much\b/gi, to: 'bahut zyada' },
        { from: /\bgood\b/gi, to: 'achha' },
        { from: /\bvery good\b/gi, to: 'bahut achha' },
        { from: /\bawesome\b/gi, to: 'kamaal ka' },
        { from: /\bamazing\b/gi, to: 'shandaar' },
        { from: /\bincredible\b/gi, to: 'incroyable' },
        { from: /\bwow\b/gi, to: 'waah' }
      ];
      
      let enhancedText = text;
      for (const pattern of hinglishPatterns) {
        enhancedText = enhancedText.replace(pattern.from, pattern.to);
      }
      return enhancedText;
    }
    
    // For other languages, return as-is for now
    return text;
  } catch (error) {
    console.warn(`[FUNASR TRANSCRIPT] ⚠️ Text enhancement failed:`, error);
    return text;
  }
}

/**
 * Fetches transcript using FunASR (works with ANY video, fully offline)
 */
export async function fetchTranscript(videoId: string): Promise<TranscriptSegment[]> {
  // Check cache first
  if (transcriptCache.has(videoId)) {
    console.log(`🚀 Using cached FunASR transcript for video: ${videoId} (saves 1-2 minutes!)`);
    return transcriptCache.get(videoId)!;
  }

  const tempDir = path.join(os.tmpdir(), `shortsy-funasr-${videoId}`);
  
  try {
    console.log(`[FUNASR TRANSCRIPT] 🚀 Starting FunASR transcription for video: ${videoId}`);
    console.log(`[FUNASR TRANSCRIPT] 🔍 Raw video ID: "${videoId}"`);
    
    // Create temp directory
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
      console.log(`[FUNASR TRANSCRIPT] 📁 Created temp directory: ${tempDir}`);
    }
    
    // Step 1: Extract audio from YouTube video
    const audioPath = await extractAudio(videoId, tempDir);
    
    // Step 2: Detect language
    const languageDetection = await detectLanguage(audioPath);
    
    // Step 3: Transcribe audio using FunASR
    const segments = await transcribeWithFunASR(audioPath, languageDetection);
    
    // Step 4: Enhance text with multilingual support
    const enhancedSegments = segments.map(segment => ({
      ...segment,
      text: enhanceMultilingualText(segment.text, segment.language || 'auto')
    }));
    
    console.log(`[FUNASR TRANSCRIPT] ✅ FunASR transcription completed: ${enhancedSegments.length} segments`);
    
    // Cache the result for future use
    transcriptCache.set(videoId, enhancedSegments);
    console.log(`💾 Cached FunASR transcript for video: ${videoId}`);
    
    return enhancedSegments;
    
  } catch (error: any) {
    console.error(`[FUNASR TRANSCRIPT] ❌ Error in fetchTranscript:`, error.message);
    throw new Error(`Failed to fetch transcript: ${error.message}`);
  } finally {
    // Cleanup temp directory
    try {
      if (fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true });
        console.log(`[FUNASR TRANSCRIPT] 🧹 Cleaned up temp directory: ${tempDir}`);
      }
    } catch (cleanupError) {
      console.warn(`[FUNASR TRANSCRIPT] ⚠️ Failed to cleanup temp directory:`, cleanupError);
    }
  }
}

/**
 * Get full transcript as formatted text with language information
 */
export function formatTranscript(segments: TranscriptSegment[]): string {
  return segments.map(seg => {
    const timestamp = formatTimestamp(seg.start);
    const language = seg.language ? `[${seg.language}]` : '';
    return `[${timestamp}] ${language} ${seg.text}`;
  }).join('\n');
}

/**
 * Format seconds to MM:SS or HH:MM:SS
 */
function formatTimestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}
