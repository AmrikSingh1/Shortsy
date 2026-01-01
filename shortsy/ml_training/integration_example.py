"""
Example integration with Shortsy backend.

This shows how to use the trained highlight classifier
in your existing Shortsy video processing pipeline.
"""

from model_trainer import HighlightPredictor
from typing import List, Dict, Tuple
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Example transcript segment structure (matches your TypeScript interface)
class TranscriptSegment:
    def __init__(self, text: str, start: float, duration: float):
        self.text = text
        self.start = start
        self.duration = duration
        self.end = start + duration


class HighlightClip:
    def __init__(self, title: str, description: str, start: float, end: float, keywords: List[str]):
        self.title = title
        self.description = description
        self.start = start
        self.end = end
        self.keywords = keywords


def select_highlights_with_ml(
    transcript: List[TranscriptSegment],
    model_path: str = "./models/highlight_classifier",
    confidence_threshold: float = 0.7,
    min_duration: float = 15.0,
    max_duration: float = 45.0,
    max_clips: int = 10
) -> List[HighlightClip]:
    """
    Select highlight clips using the trained ML model.
    
    Args:
        transcript: List of transcript segments
        model_path: Path to trained model
        confidence_threshold: Minimum confidence for highlight
        min_duration: Minimum clip duration in seconds
        max_duration: Maximum clip duration in seconds
        max_clips: Maximum number of clips to return
    
    Returns:
        List of highlight clips
    """
    logger.info(f"Analyzing {len(transcript)} segments for highlights...")
    
    # Load predictor
    predictor = HighlightPredictor(model_path)
    
    # Extract texts for batch prediction
    texts = [seg.text for seg in transcript]
    
    # Get predictions
    predictions = predictor.predict_batch(texts, confidence_threshold)
    
    # Find highlight segments
    highlight_segments = []
    for segment, (is_highlight, confidence) in zip(transcript, predictions):
        if is_highlight:
            highlight_segments.append({
                'segment': segment,
                'confidence': confidence
            })
    
    logger.info(f"Found {len(highlight_segments)} potential highlight segments")
    
    # Merge consecutive highlights into clips
    clips = merge_consecutive_segments(
        highlight_segments,
        min_duration=min_duration,
        max_duration=max_duration
    )
    
    # Sort by confidence and take top N
    clips.sort(key=lambda x: x['avg_confidence'], reverse=True)
    top_clips = clips[:max_clips]
    
    # Convert to HighlightClip objects
    result = []
    for i, clip in enumerate(top_clips):
        # Generate title from first segment
        title = generate_title(clip['segments'][0]['segment'].text)
        
        # Extract keywords
        keywords = extract_keywords(clip['segments'])
        
        result.append(HighlightClip(
            title=title,
            description=f"ML-detected highlight (confidence: {clip['avg_confidence']:.1%})",
            start=clip['start'],
            end=clip['end'],
            keywords=keywords
        ))
    
    logger.info(f"Selected {len(result)} highlight clips")
    return result


def merge_consecutive_segments(
    segments: List[Dict],
    min_duration: float = 15.0,
    max_duration: float = 45.0,
    gap_threshold: float = 2.0
) -> List[Dict]:
    """
    Merge consecutive highlight segments into clips.
    
    Args:
        segments: List of highlight segments with confidence
        min_duration: Minimum clip duration
        max_duration: Maximum clip duration
        gap_threshold: Maximum gap between segments to merge
    
    Returns:
        List of merged clips
    """
    if not segments:
        return []
    
    clips = []
    current_clip = {
        'segments': [segments[0]],
        'start': segments[0]['segment'].start,
        'end': segments[0]['segment'].end,
        'confidences': [segments[0]['confidence']]
    }
    
    for seg_data in segments[1:]:
        seg = seg_data['segment']
        
        # Check if this segment is close to current clip
        gap = seg.start - current_clip['end']
        current_duration = current_clip['end'] - current_clip['start']
        
        if gap <= gap_threshold and current_duration < max_duration:
            # Merge into current clip
            current_clip['segments'].append(seg_data)
            current_clip['end'] = seg.end
            current_clip['confidences'].append(seg_data['confidence'])
        else:
            # Save current clip if it meets duration requirements
            clip_duration = current_clip['end'] - current_clip['start']
            if clip_duration >= min_duration:
                current_clip['avg_confidence'] = sum(current_clip['confidences']) / len(current_clip['confidences'])
                clips.append(current_clip)
            
            # Start new clip
            current_clip = {
                'segments': [seg_data],
                'start': seg.start,
                'end': seg.end,
                'confidences': [seg_data['confidence']]
            }
    
    # Don't forget the last clip
    clip_duration = current_clip['end'] - current_clip['start']
    if clip_duration >= min_duration:
        current_clip['avg_confidence'] = sum(current_clip['confidences']) / len(current_clip['confidences'])
        clips.append(current_clip)
    
    return clips


def generate_title(text: str, max_length: int = 50) -> str:
    """Generate a catchy title from text."""
    # Simple title generation - you can enhance this
    text = text.strip()
    
    if len(text) <= max_length:
        return text
    
    # Find sentence end
    for i in range(max_length, min(len(text), max_length + 20)):
        if text[i] in '.!?':
            return text[:i+1]
    
    # Truncate at word boundary
    words = text[:max_length].split()
    return ' '.join(words[:-1]) + '...'


def extract_keywords(segments: List[Dict], top_k: int = 5) -> List[str]:
    """Extract keywords from segments."""
    # Simple keyword extraction - can be enhanced with NLP
    from collections import Counter
    import re
    
    # Combine all text
    all_text = ' '.join([s['segment'].text for s in segments])
    
    # Extract words (simple approach)
    words = re.findall(r'\b[a-zA-Z]{4,}\b', all_text.lower())
    
    # Remove common words
    stopwords = {'this', 'that', 'with', 'from', 'have', 'been', 'were', 'they', 'what', 'when', 'where'}
    words = [w for w in words if w not in stopwords]
    
    # Get most common
    counter = Counter(words)
    return [word for word, _ in counter.most_common(top_k)]


def hybrid_approach(
    transcript: List[TranscriptSegment],
    use_ml_prefilter: bool = True
) -> List[HighlightClip]:
    """
    Hybrid approach: ML pre-filtering + OpenAI refinement.
    
    This combines the speed of ML with the quality of GPT.
    
    Args:
        transcript: List of transcript segments
        use_ml_prefilter: Whether to use ML for pre-filtering
    
    Returns:
        List of refined highlight clips
    """
    if use_ml_prefilter:
        # Step 1: ML pre-filtering (fast, cheap)
        logger.info("Step 1: ML pre-filtering...")
        ml_highlights = select_highlights_with_ml(
            transcript,
            confidence_threshold=0.6,  # Lower threshold for pre-filtering
            max_clips=15  # Get more candidates
        )
        
        # Step 2: Use OpenAI to refine and rank (slower, more accurate)
        logger.info("Step 2: OpenAI refinement...")
        # Here you would call your existing selectHighlights() function
        # with the pre-filtered segments
        
        logger.info(f"Hybrid approach selected {len(ml_highlights)} clips")
        return ml_highlights
    else:
        # Pure ML approach
        return select_highlights_with_ml(transcript)


# Example usage
if __name__ == "__main__":
    print("\n" + "="*60)
    print("INTEGRATION EXAMPLE")
    print("="*60 + "\n")
    
    # Example transcript (simulate YouTube transcript)
    example_transcript = [
        TranscriptSegment("Welcome to today's video everyone.", 0.0, 3.0),
        TranscriptSegment("Before we start, please like and subscribe.", 3.0, 3.5),
        TranscriptSegment("This is the most incredible discovery I've ever seen!", 6.5, 4.0),
        TranscriptSegment("It completely changes how we understand the world.", 10.5, 3.5),
        TranscriptSegment("Scientists were absolutely shocked by the results.", 14.0, 3.0),
        TranscriptSegment("Now let me give you some background information.", 17.0, 3.0),
        TranscriptSegment("The study was conducted over 10 years.", 20.0, 2.5),
        TranscriptSegment("And the breakthrough moment came when they realized...", 22.5, 4.0),
        TranscriptSegment("The entire theory was wrong from the beginning!", 26.5, 3.5),
        TranscriptSegment("Thanks for watching, see you next time.", 30.0, 2.5),
    ]
    
    print("Example transcript loaded with {} segments\n".format(len(example_transcript)))
    
    # Check if model exists
    import os
    if not os.path.exists('./models/highlight_classifier'):
        print("⚠️  Model not found. Please train the model first:")
        print("   python train.py\n")
    else:
        print("Detecting highlights...\n")
        
        try:
            highlights = select_highlights_with_ml(
                example_transcript,
                confidence_threshold=0.6,
                min_duration=5.0,
                max_clips=5
            )
            
            print("\n" + "="*60)
            print("DETECTED HIGHLIGHTS")
            print("="*60 + "\n")
            
            for i, clip in enumerate(highlights, 1):
                print(f"{i}. {clip.title}")
                print(f"   Time: {clip.start:.1f}s - {clip.end:.1f}s ({clip.end - clip.start:.1f}s)")
                print(f"   Description: {clip.description}")
                print(f"   Keywords: {', '.join(clip.keywords)}")
                print()
            
        except Exception as e:
            print(f"❌ Error: {e}")
            print("Make sure the model is trained and available.")

