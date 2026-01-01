#!/usr/bin/env python3
"""
Prediction script for Highlight Classifier.

Usage:
    # Predict single text
    python predict.py "This is an amazing moment!"
    
    # Predict from file (one text per line)
    python predict.py --file inputs.txt
    
    # Use custom model path
    python predict.py --model ./my_model "Your text here"
    
    # Adjust confidence threshold
    python predict.py --threshold 0.7 "Your text here"
"""

import argparse
import sys
from model_trainer import HighlightPredictor
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def parse_args():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(
        description="Predict highlights using trained classifier",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Predict single text
  python predict.py "This is an incredible breakthrough!"
  
  # Predict from file
  python predict.py --file transcripts.txt
  
  # Use custom model and threshold
  python predict.py --model ./my_model --threshold 0.7 "Your text"
  
  # Batch prediction with detailed output
  python predict.py --file inputs.txt --verbose
        """
    )
    
    parser.add_argument(
        'text',
        nargs='?',
        type=str,
        help='Text to classify (if not using --file)'
    )
    
    parser.add_argument(
        '--model',
        type=str,
        default='./models/highlight_classifier',
        help='Path to trained model directory (default: ./models/highlight_classifier)'
    )
    
    parser.add_argument(
        '--file',
        type=str,
        help='Input file with one text per line'
    )
    
    parser.add_argument(
        '--threshold',
        type=float,
        default=0.5,
        help='Confidence threshold for positive prediction (default: 0.5)'
    )
    
    parser.add_argument(
        '--verbose',
        action='store_true',
        help='Show detailed output'
    )
    
    return parser.parse_args()


def predict_single(predictor: HighlightPredictor, text: str, threshold: float, verbose: bool = False):
    """
    Predict highlight for a single text.
    
    Args:
        predictor: HighlightPredictor instance
        text: Input text
        threshold: Confidence threshold
        verbose: Show detailed output
    """
    is_highlight, confidence = predictor.predict_highlight(text, threshold)
    
    if verbose:
        status = "✅ HIGHLIGHT DETECTED" if is_highlight else "❌ NOT A HIGHLIGHT"
        print(f"\n{status}")
        print(f"Confidence: {confidence:.2%}")
        print(f"Text: \"{text}\"")
        print()
    else:
        if is_highlight:
            print(f"Highlight Detected ✅ (Confidence: {confidence:.2%})")
        else:
            print(f"Not a Highlight ❌ (Confidence: {1-confidence:.2%})")


def predict_batch(predictor: HighlightPredictor, texts: list, threshold: float, verbose: bool = False):
    """
    Predict highlights for multiple texts.
    
    Args:
        predictor: HighlightPredictor instance
        texts: List of input texts
        threshold: Confidence threshold
        verbose: Show detailed output
    """
    logger.info(f"Processing {len(texts)} texts...\n")
    
    # Get predictions
    results = predictor.predict_batch(texts, threshold)
    
    # Count highlights
    highlight_count = sum(1 for is_hl, _ in results if is_hl)
    
    # Display results
    for i, (text, (is_highlight, confidence)) in enumerate(zip(texts, results), 1):
        status = "✅" if is_highlight else "❌"
        
        if verbose:
            print(f"{i}. {status} {confidence:.1%} | {text[:80]}{'...' if len(text) > 80 else ''}")
        else:
            if is_highlight:
                print(f"{i}. Highlight ✅ ({confidence:.1%}): {text[:60]}...")
    
    print(f"\n{'='*60}")
    print(f"Summary: {highlight_count}/{len(texts)} highlights detected ({highlight_count/len(texts)*100:.1f}%)")
    print(f"{'='*60}\n")


def main():
    """Main prediction pipeline."""
    args = parse_args()
    
    # Validate inputs
    if not args.text and not args.file:
        print("Error: Please provide either text or --file argument")
        print("Use --help for usage information")
        sys.exit(1)
    
    try:
        # Load model
        logger.info(f"Loading model from {args.model}...")
        predictor = HighlightPredictor(args.model)
        logger.info("Model loaded successfully!\n")
        
        # Single text prediction
        if args.text:
            predict_single(predictor, args.text, args.threshold, args.verbose)
        
        # Batch prediction from file
        elif args.file:
            try:
                with open(args.file, 'r', encoding='utf-8') as f:
                    texts = [line.strip() for line in f if line.strip()]
                
                if not texts:
                    logger.error(f"No texts found in {args.file}")
                    sys.exit(1)
                
                predict_batch(predictor, texts, args.threshold, args.verbose)
                
            except FileNotFoundError:
                logger.error(f"File not found: {args.file}")
                sys.exit(1)
            except Exception as e:
                logger.error(f"Error reading file: {e}")
                sys.exit(1)
    
    except Exception as e:
        logger.error(f"Prediction failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()

