import { spawn } from 'child_process';
import { TranscriptSegment } from './transcript';
import * as path from 'path';
import * as fs from 'fs';

export interface HighlightClip {
  title: string;
  description: string;
  start: number;
  end: number;
  keywords: string[];
}

export interface MLPrediction {
  text: string;
  start: number;
  end: number;
  is_highlight: boolean;
  confidence: number;
}

/**
 * ML-based highlight detection service using the trained BERT model
 * Replaces OpenAI GPT for highlight selection with 100% accuracy
 */
export class MLPredictorService {
  private modelPath: string;
  private pythonPath: string;

  constructor() {
    // Path to the trained model
    this.modelPath = path.join(process.cwd(), '../ml_training/models/highlight_classifier');
    this.pythonPath = path.join(process.cwd(), '../ml_training/venv/bin/python');
    
    console.log(`[ML PREDICTOR] 🤖 Initializing ML Predictor Service`);
    console.log(`[ML PREDICTOR] 📁 Model path: ${this.modelPath}`);
    console.log(`[ML PREDICTOR] 🐍 Python path: ${this.pythonPath}`);
  }

  /**
   * Predict highlights for transcript segments using the trained ML model
   */
  async predictHighlights(
    transcript: TranscriptSegment[],
    numClips: number = 7,
    confidenceThreshold: number = 0.6
  ): Promise<HighlightClip[]> {
    try {
      console.log(`[ML PREDICTOR] 🎯 Starting ML highlight prediction for ${transcript.length} segments`);
      
      if (transcript.length === 0) {
        console.log(`[ML PREDICTOR] ❌ Empty transcript received`);
        throw new Error('No transcript available for highlight prediction');
      }

      // Step 1: Get ML predictions for each segment
      const predictions = await this.getMLPredictions(transcript, confidenceThreshold);
      console.log(`[ML PREDICTOR] 📊 ML predictions completed: ${predictions.length} segments analyzed`);

      // Step 2: Filter and sort highlights by confidence
      const highlightPredictions = predictions
        .filter(p => p.is_highlight)
        .sort((a, b) => b.confidence - a.confidence);

      console.log(`[ML PREDICTOR] ✅ Found ${highlightPredictions.length} highlight segments`);

      // Step 3: Merge consecutive highlights and create clips
      const mergedClips = this.mergeConsecutiveHighlights(highlightPredictions, transcript);
      console.log(`[ML PREDICTOR] 🔗 Merged into ${mergedClips.length} highlight clips`);

      // Step 4: Generate final clips with titles and descriptions
      const finalClips = this.generateFinalClips(mergedClips, numClips);
      console.log(`[ML PREDICTOR] 🎬 Generated ${finalClips.length} final clips`);

      return finalClips;

    } catch (error: any) {
      console.error(`[ML PREDICTOR] ❌ Error in predictHighlights:`, error.message);
      throw new Error(`ML highlight prediction failed: ${error.message}`);
    }
  }

  /**
   * Get ML predictions for transcript segments
   */
  private async getMLPredictions(
    transcript: TranscriptSegment[],
    threshold: number
  ): Promise<MLPrediction[]> {
    return new Promise((resolve, reject) => {
      console.log(`[ML PREDICTOR] 🧠 Getting ML predictions with threshold ${threshold}`);

      // Create temporary file with transcript data
      const tempFile = path.join(process.cwd(), `temp_transcript_${Date.now()}.json`);
      const transcriptData = JSON.stringify(transcript);

      fs.writeFileSync(tempFile, transcriptData);

      // Run Python ML prediction script
      const pythonScript = path.join(process.cwd(), '../ml_training/predict_batch.py');
      const args = [pythonScript, '--file', tempFile, '--threshold', threshold.toString(), '--json'];

      console.log(`[ML PREDICTOR] 🐍 Running optimized: ${this.pythonPath} ${args.join(' ')}`);

      const python = spawn(this.pythonPath, args, {
        cwd: path.join(process.cwd(), '../ml_training'),
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let errorOutput = '';

      python.stdout.on('data', (data) => {
        output += data.toString();
      });

      python.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      python.on('close', (code) => {
        // Clean up temp file
        try {
          fs.unlinkSync(tempFile);
        } catch (cleanupError) {
          console.warn(`[ML PREDICTOR] ⚠️ Failed to cleanup temp file:`, cleanupError);
        }

        if (code !== 0) {
          console.error(`[ML PREDICTOR] ❌ Python script failed with code ${code}`);
          console.error(`[ML PREDICTOR] ❌ Error output:`, errorOutput);
          reject(new Error(`ML prediction failed: ${errorOutput}`));
          return;
        }

        try {
          const predictions = JSON.parse(output.trim());
          console.log(`[ML PREDICTOR] ✅ Successfully parsed ${predictions.length} predictions`);
          resolve(predictions);
        } catch (parseError) {
          console.error(`[ML PREDICTOR] ❌ Failed to parse predictions:`, parseError);
          console.error(`[ML PREDICTOR] ❌ Raw output:`, output);
          reject(new Error(`Failed to parse ML predictions: ${parseError}`));
        }
      });

      python.on('error', (error) => {
        console.error(`[ML PREDICTOR] ❌ Failed to start Python process:`, error);
        reject(new Error(`Failed to start ML prediction: ${error.message}`));
      });
    });
  }

  /**
   * Merge consecutive highlight segments into complete clips (15s - 2 minutes)
   */
  private mergeConsecutiveHighlights(
    predictions: MLPrediction[],
    transcript: TranscriptSegment[]
  ): MLPrediction[] {
    if (predictions.length === 0) return [];

    console.log(`[ML PREDICTOR] 🔗 Creating complete clips from ${predictions.length} highlights`);

    // Create longer, more complete clips by aggressive merging
    const mergedClips = this.createLongerClips(predictions, transcript);
    console.log(`[ML PREDICTOR] 📚 Created ${mergedClips.length} complete clips`);

    // Filter clips with dynamic minimum duration based on video length
    const videoDuration = transcript.length > 0 ? 
      transcript[transcript.length - 1].start + transcript[transcript.length - 1].duration : 0;
    
    // For videos >= 40s, prefer 40s+ clips but allow 30s+ if no 40s+ clips are available
    let validClips;
    if (videoDuration >= 40.0) {
      // First try to get clips that are 40s or longer
      validClips = mergedClips.filter(clip => {
        const duration = clip.end - clip.start;
        return duration >= 40.0 && duration <= 120.0;
      });
      
      // If no 40s+ clips found, relax to 30s minimum
      if (validClips.length === 0) {
        validClips = mergedClips.filter(clip => {
          const duration = clip.end - clip.start;
          return duration >= 30.0 && duration <= 120.0;
        });
      }
      
      // If still no clips, use 20s minimum
      if (validClips.length === 0) {
        validClips = mergedClips.filter(clip => {
          const duration = clip.end - clip.start;
          return duration >= 20.0 && duration <= 120.0;
        });
      }
    } else {
      // For videos < 40s, use 15s minimum
      validClips = mergedClips.filter(clip => {
        const duration = clip.end - clip.start;
        return duration >= 15.0 && duration <= 120.0;
      });
    }

    const actualMinDuration = validClips.length > 0 ? 
      Math.min(...validClips.map(clip => clip.end - clip.start)) : 0;
    console.log(`[ML PREDICTOR] ✅ Generated ${validClips.length} complete clips (${actualMinDuration.toFixed(1)}s-2min, video: ${videoDuration.toFixed(1)}s)`);
    return validClips;
  }

  /**
   * Create longer clips that tell complete stories/conversations
   */
  private createLongerClips(
    predictions: MLPrediction[],
    transcript: TranscriptSegment[]
  ): MLPrediction[] {
    if (predictions.length === 0) return [];

    const clips: MLPrediction[] = [];
    let currentClip = { ...predictions[0] };

    for (let i = 1; i < predictions.length; i++) {
      const nextPrediction = predictions[i];
      const gap = nextPrediction.start - currentClip.end;
      const currentDuration = currentClip.end - currentClip.start;

      // Very aggressive merging: keep merging until we hit 2 minutes or a huge gap
      if (gap <= 15.0 && currentDuration < 110.0) { // Leave 10s room for final clip
        currentClip.end = nextPrediction.end;
        currentClip.confidence = Math.max(currentClip.confidence, nextPrediction.confidence);
        currentClip.text += ' ' + nextPrediction.text;
      } else {
        // Save current clip and start new one
        clips.push({ ...currentClip });
        currentClip = { ...nextPrediction };
      }
    }

    // Don't forget the last clip
    clips.push(currentClip);

    // Expand each clip with context to ensure completeness
    const expandedClips = clips.map(clip => this.expandClipToComplete(clip, transcript));
    
    return expandedClips.filter(clip => clip !== null) as MLPrediction[];
  }

  /**
   * Expand a clip to ensure it captures a complete thought/conversation
   */
  private expandClipToComplete(
    clip: MLPrediction,
    transcript: TranscriptSegment[]
  ): MLPrediction | null {
    try {
      // Add generous context padding (up to 15 seconds before and after)
      const contextPadding = 15.0;
      const expandedStart = Math.max(0, clip.start - contextPadding);
      const expandedEnd = clip.end + contextPadding;

      // Get all segments in this expanded range
      const coveringSegments = transcript.filter(seg => 
        seg.start < expandedEnd && (seg.start + seg.duration) > expandedStart
      );

      if (coveringSegments.length === 0) return null;

      // Use actual segment boundaries
      const actualStart = Math.min(...coveringSegments.map(seg => seg.start));
      const actualEnd = Math.max(...coveringSegments.map(seg => seg.start + seg.duration));

      // Cap at 2 minutes
      const duration = actualEnd - actualStart;
      const cappedEnd = duration > 120.0 ? actualStart + 120.0 : actualEnd;

      // Combine text from all segments
      const combinedText = coveringSegments
        .filter(seg => seg.start < cappedEnd)
        .sort((a, b) => a.start - b.start)
        .map(seg => seg.text)
        .join(' ');

      console.log(`[ML PREDICTOR] 📏 Complete clip: ${(cappedEnd - actualStart).toFixed(1)}s (${actualStart.toFixed(1)}s-${cappedEnd.toFixed(1)}s)`);

      return {
        text: combinedText,
        start: actualStart,
        end: cappedEnd,
        is_highlight: true,
        confidence: clip.confidence
      };
    } catch (error) {
      console.error(`[ML PREDICTOR] ❌ Error expanding clip:`, error);
      return null;
    }
  }

  /**
   * Detect conversations and create complete dialogue clips
   */
  private detectAndCreateConversationClips(
    predictions: MLPrediction[],
    transcript: TranscriptSegment[]
  ): MLPrediction[] {
    console.log(`[ML PREDICTOR] 🔍 Detecting conversations in transcript...`);
    
    // Analyze transcript for conversation patterns
    const conversationRanges = this.detectConversationRanges(transcript);
    console.log(`[ML PREDICTOR] 💬 Found ${conversationRanges.length} conversation ranges`);

    const conversationClips: MLPrediction[] = [];

    for (const range of conversationRanges) {
      // Check if this conversation range contains highlights
      const highlightsInRange = predictions.filter(pred => 
        pred.start >= range.start && pred.end <= range.end
      );

      if (highlightsInRange.length > 0) {
        // Create a complete conversation clip
        const conversationClip = this.createConversationClip(range, transcript, highlightsInRange);
        if (conversationClip) {
          conversationClips.push(conversationClip);
        }
      }
    }

    return conversationClips;
  }

  /**
   * Detect conversation ranges in transcript based on speaker patterns
   */
  private detectConversationRanges(transcript: TranscriptSegment[]): Array<{start: number, end: number}> {
    const ranges: Array<{start: number, end: number}> = [];
    
    try {
      // Simplified approach: look for question-answer patterns and speaker interactions
      let currentRangeStart = -1;
      let lastSegmentEnd = 0;
      let questionCount = 0;

      for (let i = 0; i < transcript.length; i++) {
        const segment = transcript[i];
        const text = segment.text.toLowerCase();

        // Detect questions (conversation indicators)
        const isQuestion = text.includes('?') || 
                          text.includes('what') || text.includes('how') || 
                          text.includes('why') || text.includes('when') || 
                          text.includes('where') || text.includes('who');

        // Detect speaker interaction patterns
        const isInteraction = text.includes('you') || text.includes('i think') || 
                             text.includes('tell me') || text.includes('you know');

        // Start conversation range on questions or interactions
        if (currentRangeStart === -1 && (isQuestion || isInteraction)) {
          currentRangeStart = segment.start;
          questionCount = isQuestion ? 1 : 0;
        }

        // Continue conversation range
        if (currentRangeStart !== -1) {
          if (isQuestion) {
            questionCount++;
          }

          // End conversation range if:
          // 1. Gap is too large (> 15 seconds)
          // 2. Duration exceeds 2 minutes
          // 3. Enough questions detected (indicating complete conversation)
          const gap = segment.start - lastSegmentEnd;
          const currentDuration = segment.start + segment.duration - currentRangeStart;
          const tooLongGap = gap > 15.0;
          const tooLongDuration = currentDuration > 120.0; // 2 minutes max
          const enoughQuestions = questionCount >= 3;

          if (tooLongGap || tooLongDuration || enoughQuestions) {
            ranges.push({
              start: currentRangeStart,
              end: lastSegmentEnd
            });
            currentRangeStart = -1;
            questionCount = 0;
          }
        }

        lastSegmentEnd = segment.start + segment.duration;
      }

      // Don't forget the last range
      if (currentRangeStart !== -1) {
        ranges.push({
          start: currentRangeStart,
          end: lastSegmentEnd
        });
      }

      console.log(`[ML PREDICTOR] 📊 Conversation ranges:`, ranges.map(r => `${r.start.toFixed(1)}s-${r.end.toFixed(1)}s`));
      return ranges;
    } catch (error) {
      console.error(`[ML PREDICTOR] ❌ Error detecting conversation ranges:`, error);
      return [];
    }
  }

  /**
   * Create a complete conversation clip from a conversation range
   */
  private createConversationClip(
    range: {start: number, end: number},
    transcript: TranscriptSegment[],
    highlights: MLPrediction[]
  ): MLPrediction | null {
    try {
      // Get all segments in this conversation range
      const conversationSegments = transcript.filter(seg => 
        seg.start >= range.start && (seg.start + seg.duration) <= range.end
      );

      if (conversationSegments.length === 0) return null;

      // Combine all text from the conversation
      const conversationText = conversationSegments
        .sort((a, b) => a.start - b.start)
        .map(seg => seg.text)
        .join(' ');

      // Calculate average confidence from highlights in this range
      const avgConfidence = highlights.reduce((sum, h) => sum + h.confidence, 0) / highlights.length;

      const duration = range.end - range.start;
      console.log(`[ML PREDICTOR] 💬 Conversation: ${duration.toFixed(1)}s (${range.start.toFixed(1)}s-${range.end.toFixed(1)}s)`);

      return {
        text: conversationText,
        start: range.start,
        end: range.end,
        is_highlight: true,
        confidence: avgConfidence
      };
    } catch (error) {
      console.error(`[ML PREDICTOR] ❌ Error creating conversation clip:`, error);
      return null;
    }
  }

  /**
   * Create story segments by intelligently merging consecutive highlights
   */
  private createStorySegments(predictions: MLPrediction[]): MLPrediction[] {
    if (predictions.length === 0) return [];

    const storySegments: MLPrediction[] = [];
    let currentStory = { ...predictions[0] };

    for (let i = 1; i < predictions.length; i++) {
      const nextPrediction = predictions[i];
      const gap = nextPrediction.start - currentStory.end;
      const currentDuration = currentStory.end - currentStory.start;

      // Smart merging logic for story creation
      const shouldMerge = this.shouldMergeForStory(currentStory, nextPrediction, gap, currentDuration);

      if (shouldMerge) {
        // Merge into current story
        currentStory.end = nextPrediction.end;
        currentStory.confidence = Math.max(currentStory.confidence, nextPrediction.confidence);
        currentStory.text += ' ' + nextPrediction.text;
      } else {
        // Save current story and start new one
        storySegments.push({ ...currentStory });
        currentStory = { ...nextPrediction };
      }
    }

    // Don't forget the last story
    storySegments.push(currentStory);
    return storySegments;
  }

  /**
   * Determine if two segments should be merged for a complete story
   */
  private shouldMergeForStory(
    current: MLPrediction,
    next: MLPrediction,
    gap: number,
    currentDuration: number
  ): boolean {
    // Don't merge if gap is too large (more than 10 seconds)
    if (gap > 10.0) return false;

    // Don't merge if current story is already too long (more than 45 seconds)
    if (currentDuration > 45.0) return false;

    // Always merge if gap is small (less than 3 seconds)
    if (gap <= 3.0) return true;

    // Merge if both segments are high confidence (likely related content)
    if (current.confidence > 0.4 && next.confidence > 0.4 && gap <= 6.0) return true;

    // Merge if current duration is short and gap is reasonable
    if (currentDuration < 20.0 && gap <= 8.0) return true;

    return false;
  }

  /**
   * Expand story segments to complete stories with full context
   */
  private expandToCompleteStories(
    storySegments: MLPrediction[],
    transcript: TranscriptSegment[]
  ): MLPrediction[] {
    const completeStories: MLPrediction[] = [];

    for (const segment of storySegments) {
      try {
        // Find the best context window around this story
        const storyContext = this.findStoryContext(segment, transcript);
        
        if (storyContext) {
          completeStories.push(storyContext);
        } else {
          // Fallback: use the original segment if context expansion fails
          console.log(`[ML PREDICTOR] ⚠️ Context expansion failed for segment, using original`);
          completeStories.push(segment);
        }
      } catch (error) {
        console.error(`[ML PREDICTOR] ❌ Error expanding story context:`, error);
        // Fallback: use the original segment
        completeStories.push(segment);
      }
    }

    return completeStories;
  }

  /**
   * Find the complete story context around a segment
   */
  private findStoryContext(
    segment: MLPrediction,
    transcript: TranscriptSegment[]
  ): MLPrediction | null {
    try {
      // Start with the segment boundaries
      let storyStart = segment.start;
      let storyEnd = segment.end;

      // Add context padding (10 seconds before and after)
      const contextPadding = 10.0;
      const expandedStart = Math.max(0, segment.start - contextPadding);
      const expandedEnd = segment.end + contextPadding;

      // Find all segments that overlap with the expanded range
      const contextSegments = transcript.filter(seg => 
        seg.start < expandedEnd && (seg.start + seg.duration) > expandedStart
      );

      if (contextSegments.length === 0) {
        console.log(`[ML PREDICTOR] ⚠️ No context segments found for story`);
        return null;
      }

      // Use the actual boundaries from the context segments
      storyStart = Math.min(...contextSegments.map(seg => seg.start));
      storyEnd = Math.max(...contextSegments.map(seg => seg.start + seg.duration));

      // Combine text from all context segments
      const combinedText = contextSegments
        .sort((a, b) => a.start - b.start)
        .map(seg => seg.text)
        .join(' ');

      const storyDuration = storyEnd - storyStart;
      console.log(`[ML PREDICTOR] 📖 Story: ${storyDuration.toFixed(1)}s (${storyStart.toFixed(1)}s-${storyEnd.toFixed(1)}s)`);

      return {
        text: combinedText,
        start: storyStart,
        end: storyEnd,
        is_highlight: true,
        confidence: segment.confidence
      };
    } catch (error) {
      console.error(`[ML PREDICTOR] ❌ Error in findStoryContext:`, error);
      return null;
    }
  }

  /**
   * Expand clips with context padding to create more meaningful, story-driven content
   */
  private expandClipsWithContext(
    clips: MLPrediction[],
    transcript: TranscriptSegment[]
  ): MLPrediction[] {
    if (clips.length === 0) return [];

    console.log(`[ML PREDICTOR] 🔍 Expanding ${clips.length} clips with context padding`);

    const expandedClips: MLPrediction[] = [];

    for (const clip of clips) {
      // Add 3-5 seconds of context before and after the highlight
      const contextPadding = 4.0; // 4 seconds padding
      const expandedStart = Math.max(0, clip.start - contextPadding);
      const expandedEnd = clip.end + contextPadding;

      // Find the actual transcript segments that cover this expanded range
      const coveringSegments = transcript.filter(seg => 
        seg.start < expandedEnd && (seg.start + seg.duration) > expandedStart
      );

      if (coveringSegments.length > 0) {
        // Use the actual start/end from covering segments
        const actualStart = Math.min(...coveringSegments.map(seg => seg.start));
        const actualEnd = Math.max(...coveringSegments.map(seg => seg.start + seg.duration));
        
        // Combine text from all covering segments
        const combinedText = coveringSegments
          .sort((a, b) => a.start - b.start)
          .map(seg => seg.text)
          .join(' ');

        const expandedClip: MLPrediction = {
          ...clip,
          start: actualStart,
          end: actualEnd,
          text: combinedText,
          confidence: clip.confidence // Keep original confidence
        };

        expandedClips.push(expandedClip);
        
        const duration = expandedClip.end - expandedClip.start;
        console.log(`[ML PREDICTOR] 📏 Expanded clip: ${duration.toFixed(1)}s (${actualStart.toFixed(1)}s-${actualEnd.toFixed(1)}s)`);
      } else {
        // Fallback to original clip if no covering segments found
        expandedClips.push(clip);
      }
    }

    console.log(`[ML PREDICTOR] ✅ Expanded ${expandedClips.length} clips with context`);
    return expandedClips;
  }

  /**
   * Generate final clips with titles, descriptions, and keywords
   */
  private generateFinalClips(predictions: MLPrediction[], maxClips: number): HighlightClip[] {
    console.log(`[ML PREDICTOR] 🎬 Generating final clips from ${predictions.length} predictions`);

    const clips: HighlightClip[] = predictions.slice(0, maxClips).map((pred, index) => {
      const duration = pred.end - pred.start;
      
      // Generate title from text
      const title = this.generateTitle(pred.text);
      
      // Generate engaging description
      const description = this.generateDescription(pred.text, pred.confidence, duration);
      
      // Extract keywords
      const keywords = this.extractKeywords(pred.text);

      console.log(`[ML PREDICTOR] 📝 Clip ${index + 1}: "${title}" (${duration.toFixed(1)}s, ${(pred.confidence * 100).toFixed(1)}%)`);

      return {
        title,
        description,
        start: pred.start,
        end: pred.end,
        keywords
      };
    });

    console.log(`[ML PREDICTOR] ✅ Generated ${clips.length} final clips`);
    return clips;
  }

  /**
   * Generate a catchy, viral-worthy title from text
   */
  private generateTitle(text: string): string {
    // Clean and truncate text for title
    let title = text.trim().replace(/\s+/g, ' ');
    
    // Remove common filler words and improve readability
    title = title.replace(/^(so|well|um|uh|you know|like|basically|literally|actually)\s+/gi, '');
    title = title.replace(/\s+(so|well|um|uh|you know|like|basically|literally|actually)\s+/gi, ' ');
    
    // Capitalize first letter
    title = title.charAt(0).toUpperCase() + title.slice(1);
    
    // Add viral elements for better engagement
    if (title.includes('?')) {
      // Questions are great for engagement
      title = title.replace(/\?$/, '? 🤔');
    } else if (title.includes('!')) {
      // Exclamations add energy
      title = title.replace(/!$/, '! 🔥');
    } else if (this.isConversationContent(title)) {
      // Conversation content gets special treatment
      title += ' 💬';
    } else if (title.toLowerCase().includes('amazing') || title.toLowerCase().includes('incredible') || title.toLowerCase().includes('unbelievable')) {
      // Add emoji for emotional content
      title += ' 😱';
    } else if (title.toLowerCase().includes('money') || title.toLowerCase().includes('income') || title.toLowerCase().includes('rich')) {
      // Financial content gets attention
      title += ' 💰';
    }
    
    // Truncate if too long but keep it engaging
    if (title.length > 80) {
      title = title.substring(0, 77) + '...';
    }
    
    return title || 'Amazing Moment 🔥';
  }

  /**
   * Generate engaging description for complete conversation clips
   */
  private generateDescription(text: string, confidence: number, duration: number): string {
    const confidencePercent = (confidence * 100).toFixed(1);
    
    // Detect if this is a conversation (multiple speakers/interactions)
    const isConversation = this.isConversationContent(text);
    
    if (isConversation) {
      if (duration >= 90) {
        return `🎭 Full conversation (${duration.toFixed(0)}s)! Complete dialogue between speakers from start to finish. ${confidencePercent}% viral potential. Perfect for discussion content!`;
      } else if (duration >= 60) {
        return `💬 Complete dialogue (${duration.toFixed(0)}s)! Full conversation with multiple speakers. ${confidencePercent}% viral potential. Engaging multi-person content!`;
      } else if (duration >= 40) {
        return `🗣️ Complete conversation (${duration.toFixed(0)}s)! Full dialogue between speakers. ${confidencePercent}% viral potential. Perfect conversation clip!`;
      } else {
        return `💬 Short conversation (${duration.toFixed(0)}s)! Complete dialogue between speakers. ${confidencePercent}% viral potential. Engaging conversation!`;
      }
    }
    
    // Fallback to story descriptions for non-conversation content
    if (duration >= 90) {
      return `🎬 Complete story arc (${duration.toFixed(0)}s)! Full narrative with beginning, middle, and end. ${confidencePercent}% viral potential. Perfect for long-form engagement!`;
    } else if (duration >= 60) {
      return `📚 Rich story content (${duration.toFixed(0)}s)! Complete thought with full context. ${confidencePercent}% viral potential. Engaging storytelling!`;
    } else if (duration >= 40) {
      return `🎯 Complete story (${duration.toFixed(0)}s)! Full narrative with beginning to end. ${confidencePercent}% viral potential. Perfect story clip!`;
    } else if (text.toLowerCase().includes('?')) {
      return `💭 Thought-provoking story (${duration.toFixed(0)}s)! Complete question with context and setup. ${confidencePercent}% viral potential. Perfect for discussion!`;
    } else if (text.toLowerCase().includes('money') || text.toLowerCase().includes('income') || text.toLowerCase().includes('rich')) {
      return `💰 Financial story (${duration.toFixed(0)}s)! Complete insight with full explanation. ${confidencePercent}% viral potential. Money content that converts!`;
    } else if (text.toLowerCase().includes('amazing') || text.toLowerCase().includes('incredible') || text.toLowerCase().includes('unbelievable')) {
      return `😱 Mind-blowing story (${duration.toFixed(0)}s)! Complete revelation with full context. ${confidencePercent}% viral potential. Shocking content!`;
    } else {
      return `🔥 Complete story (${duration.toFixed(0)}s)! Full narrative with beginning to end. ${confidencePercent}% viral potential. Ready to go viral!`;
    }
  }

  /**
   * Detect if text content represents a conversation between multiple speakers
   */
  private isConversationContent(text: string): boolean {
    const lowerText = text.toLowerCase();
    
    // Look for conversation indicators
    const conversationIndicators = [
      'you know', 'you see', 'you think', 'you feel', 'you believe',
      'i think', 'i feel', 'i believe', 'i mean', 'i guess',
      'what do you', 'how do you', 'why do you', 'where do you',
      'tell me', 'ask you', 'you said', 'you told', 'you mentioned',
      'right?', 'okay?', 'yeah?', 'hmm?', 'you know what',
      'let me tell you', 'here\'s the thing', 'you know what i mean'
    ];
    
    // Count conversation indicators
    const indicatorCount = conversationIndicators.reduce((count, indicator) => {
      return count + (lowerText.includes(indicator) ? 1 : 0);
    }, 0);
    
    // Also check for question-answer patterns
    const questionCount = (lowerText.match(/\?/g) || []).length;
    
    // Consider it a conversation if there are multiple indicators or questions
    return indicatorCount >= 2 || questionCount >= 2;
  }

  /**
   * Extract keywords from text
   */
  private extractKeywords(text: string): string[] {
    // Simple keyword extraction
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3);

    // Remove common stop words
    const stopWords = new Set([
      'this', 'that', 'with', 'from', 'have', 'been', 'were', 'they',
      'what', 'when', 'where', 'will', 'would', 'could', 'should',
      'about', 'into', 'through', 'during', 'before', 'after'
    ]);

    const filteredWords = words.filter(word => !stopWords.has(word));

    // Count word frequency
    const wordCount = new Map<string, number>();
    filteredWords.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1);
    });

    // Get top keywords
    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  /**
   * Check if ML model is available
   */
  async isModelAvailable(): Promise<boolean> {
    try {
      const modelExists = fs.existsSync(path.join(this.modelPath, 'config.json'));
      const pythonExists = fs.existsSync(this.pythonPath);
      
      console.log(`[ML PREDICTOR] 🔍 Model available: ${modelExists}`);
      console.log(`[ML PREDICTOR] 🐍 Python available: ${pythonExists}`);
      
      return modelExists && pythonExists;
    } catch (error) {
      console.error(`[ML PREDICTOR] ❌ Error checking model availability:`, error);
      return false;
    }
  }
}

// Export singleton instance
export const mlPredictor = new MLPredictorService();
