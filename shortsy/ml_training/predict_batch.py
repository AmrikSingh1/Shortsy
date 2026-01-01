#!/usr/bin/env python3
"""
Batch prediction script for transcript segments.
Called from TypeScript backend to get ML predictions for highlight detection.
"""

import sys
import json
import argparse
from model_trainer import HighlightPredictor
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


def parse_args():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(description="Batch prediction for transcript segments")
    
    parser.add_argument(
        '--file',
        type=str,
        help='Input JSON file with transcript segments'
    )
    
    parser.add_argument(
        '--threshold',
        type=float,
        default=0.6,
        help='Confidence threshold for positive prediction (default: 0.6)'
    )
    
    parser.add_argument(
        '--json',
        action='store_true',
        help='Output results as JSON'
    )
    
    return parser.parse_args()


def predict_transcript_segments(transcript_segments, threshold=0.6):
    """
    Predict highlights for transcript segments.
    
    Args:
        transcript_segments: List of transcript segments with 'text', 'start', 'duration'
        threshold: Confidence threshold for highlight detection
    
    Returns:
        List of predictions with is_highlight and confidence
    """
    try:
        # Load the trained model
        logger.info("Loading ML model...")
        predictor = HighlightPredictor('./models/highlight_classifier')
        logger.info("Model loaded successfully!")
        
        # Extract texts for batch prediction
        texts = [seg['text'] for seg in transcript_segments]
        
        # Get batch predictions
        logger.info(f"Predicting highlights for {len(texts)} segments...")
        predictions = predictor.predict_batch(texts, threshold)
        
        # Format results
        results = []
        for i, (segment, (is_highlight, confidence)) in enumerate(zip(transcript_segments, predictions)):
            result = {
                'text': segment['text'],
                'start': segment['start'],
                'end': segment['start'] + segment['duration'],
                'is_highlight': bool(is_highlight),
                'confidence': float(confidence)
            }
            results.append(result)
        
        logger.info(f"Completed predictions: {sum(1 for r in results if r['is_highlight'])}/{len(results)} highlights detected")
        return results
        
    except Exception as e:
        logger.error(f"Error during prediction: {e}")
        raise


def main():
    """Main function."""
    args = parse_args()
    
    try:
        # Read transcript data
        if args.file:
            with open(args.file, 'r', encoding='utf-8') as f:
                transcript_segments = json.load(f)
        else:
            # Read from stdin
            transcript_segments = json.load(sys.stdin)
        
        logger.info(f"Loaded {len(transcript_segments)} transcript segments")
        
        # Get predictions
        results = predict_transcript_segments(transcript_segments, args.threshold)
        
        # Output results
        if args.json:
            print(json.dumps(results, indent=2))
        else:
            # Human-readable output
            for i, result in enumerate(results, 1):
                status = "✅ HIGHLIGHT" if result['is_highlight'] else "❌ NOT HIGHLIGHT"
                print(f"{i}. {status} ({result['confidence']:.1%} confidence)")
                print(f"   [{result['start']:.1f}s-{result['end']:.1f}s] {result['text'][:80]}...")
                print()
        
        logger.info("Prediction completed successfully!")
        
    except Exception as e:
        logger.error(f"Prediction failed: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
