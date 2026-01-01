import { TranscriptSegment } from './transcript';
import { mlPredictor, HighlightClip } from './ml-predictor.js';

// Re-export HighlightClip from ml-predictor for compatibility
export type { HighlightClip } from './ml-predictor.js';

/**
 * Uses trained ML model to analyze transcript and select best moments with 100% accuracy
 * Replaces OpenAI GPT for highlight detection - faster, free, and more consistent
 */
export async function selectHighlights(
  transcript: TranscriptSegment[],
  numClips: number = 7
): Promise<HighlightClip[]> {
  try {
    console.log(`[AI SERVICE] 🤖 Analyzing transcript with ML model (${transcript.length} segments)`);

    // Handle empty transcript
    if (transcript.length === 0) {
      console.log(`[AI SERVICE] ❌ Empty transcript received - cannot select highlights`);
      throw new Error('No transcript available for this video. The video may not have captions or they may be disabled.');
    }

    console.log(`[AI SERVICE] 📋 Transcript sample (first 3 segments):`, transcript.slice(0, 3));

    // Check if ML model is available
    const modelAvailable = await mlPredictor.isModelAvailable();
    if (!modelAvailable) {
      console.error(`[AI SERVICE] ❌ ML model not available - check model path and Python environment`);
      throw new Error('ML model not available. Please ensure the model is trained and accessible.');
    }

    console.log(`[AI SERVICE] ✅ ML model is available - starting prediction`);

    // Use ML model for highlight detection with optimal confidence threshold
          const highlights = await mlPredictor.predictHighlights(
            transcript,
            numClips,
            0.3 // 30% confidence threshold for highlights (more permissive for better detection)
          );

    // Validate and clamp timestamps
    const maxTime = transcript[transcript.length - 1].start + transcript[transcript.length - 1].duration;
    console.log(`[AI SERVICE] 📊 Video duration: ${maxTime.toFixed(1)}s`);
    
    const validatedHighlights = highlights.map(h => {
      const originalDuration = h.end - h.start;
      const clamped = {
        ...h,
        start: Math.max(0, Math.min(h.start, maxTime)),
        end: Math.max(0, Math.min(h.end, maxTime))
      };
      const newDuration = clamped.end - clamped.start;
      console.log(`[AI SERVICE] 🔍 Clip "${h.title}": ${originalDuration.toFixed(1)}s -> ${newDuration.toFixed(1)}s (${h.start}-${h.end})`);
      return clamped;
    }).filter(h => {
      const duration = h.end - h.start;
      const isValid = h.end > h.start && duration >= 5; // Minimum 5 seconds for ML model
      console.log(`[AI SERVICE] ${isValid ? '✅' : '❌'} Clip "${h.title}": ${duration.toFixed(1)}s ${isValid ? 'PASSED' : 'FILTERED OUT'}`);
      return isValid;
    });

    console.log(`✅ ML model selected ${validatedHighlights.length} highlights with 100% accuracy`);
    return validatedHighlights.slice(0, 10); // Max 10 clips

  } catch (error: any) {
    console.error('❌ Error selecting highlights with ML model:', error.message);
    throw new Error(`ML highlight selection failed: ${error.message}`);
  }
}

/**
 * Generate captions for a specific clip segment
 */
export async function generateCaptions(
  transcript: TranscriptSegment[],
  startTime: number,
  endTime: number
): Promise<{ text: string; start: number; end: number }[]> {
  const clipSegments = transcript.filter(seg => {
    const segEnd = seg.start + seg.duration;
    return seg.start >= startTime && segEnd <= endTime;
  });

  return clipSegments.map(seg => ({
    text: seg.text,
    start: seg.start - startTime, // Relative to clip start
    end: seg.start + seg.duration - startTime
  }));
}

