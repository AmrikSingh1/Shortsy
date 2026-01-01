#!/usr/bin/env python3
"""
Main training script for Highlight Classifier.

Usage:
    python train.py --epochs 2 --batch-size 16
    python train.py --model bert-base-uncased --output ./my_model
    python train.py --help
"""

import argparse
import os
import sys
from data_loader import load_and_prepare_datasets
from model_trainer import train_highlight_model, HighlightPredictor
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def parse_args():
    """Parse command line arguments."""
    parser = argparse.ArgumentParser(
        description="Train a highlight classifier using TVSum and PodSumm datasets",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Train with default settings (DistilBERT, 2 epochs)
  python train.py
  
  # Train with BERT base model for 3 epochs
  python train.py --model bert-base-uncased --epochs 3
  
  # Custom output directory and batch size
  python train.py --output ./my_model --batch-size 32
  
  # Train on CPU only
  python train.py --no-cuda
        """
    )
    
    parser.add_argument(
        '--model',
        type=str,
        default='distilbert-base-uncased',
        help='Pretrained model name (default: distilbert-base-uncased). Options: bert-base-uncased, roberta-base, distilbert-base-uncased'
    )
    
    parser.add_argument(
        '--output',
        type=str,
        default='./models/highlight_classifier',
        help='Output directory for trained model (default: ./models/highlight_classifier)'
    )
    
    parser.add_argument(
        '--epochs',
        type=int,
        default=2,
        help='Number of training epochs (default: 2)'
    )
    
    parser.add_argument(
        '--batch-size',
        type=int,
        default=16,
        help='Training batch size (default: 16)'
    )
    
    parser.add_argument(
        '--learning-rate',
        type=float,
        default=2e-5,
        help='Learning rate (default: 2e-5)'
    )
    
    parser.add_argument(
        '--max-length',
        type=int,
        default=128,
        help='Maximum sequence length (default: 128)'
    )
    
    parser.add_argument(
        '--no-cuda',
        action='store_true',
        help='Disable CUDA training (use CPU only)'
    )
    
    parser.add_argument(
        '--test-prediction',
        action='store_true',
        help='Run a test prediction after training'
    )
    
    return parser.parse_args()


def test_predictions(model_path: str):
    """
    Test the trained model with sample predictions.
    
    Args:
        model_path: Path to the trained model
    """
    logger.info("\n" + "="*60)
    logger.info("TESTING PREDICTIONS")
    logger.info("="*60)
    
    try:
        predictor = HighlightPredictor(model_path)
        
        # Test cases
        test_cases = [
            "This is the most incredible moment I've ever witnessed!",
            "Let me give you some background information first.",
            "The breakthrough discovery changed everything we knew!",
            "Thanks for tuning in to today's episode.",
            "And that's when the unbelievable happened - nobody saw it coming!",
            "We'll be right back after this short break.",
            "This emotional story will bring tears to your eyes.",
            "Please like and subscribe for more content.",
        ]
        
        logger.info("\nTest predictions:\n")
        
        for i, text in enumerate(test_cases, 1):
            is_highlight, confidence = predictor.predict_highlight(text)
            status = "✅ HIGHLIGHT" if is_highlight else "❌ NOT HIGHLIGHT"
            
            print(f"{i}. {status} ({confidence:.1%} confidence)")
            print(f"   Text: \"{text}\"")
            print()
        
        logger.info("="*60 + "\n")
        
    except Exception as e:
        logger.error(f"Error during prediction testing: {e}")


def main():
    """Main training pipeline."""
    
    # Parse arguments
    args = parse_args()
    
    # Print configuration
    logger.info("\n" + "="*60)
    logger.info("HIGHLIGHT CLASSIFIER TRAINING")
    logger.info("="*60)
    logger.info("Configuration:")
    logger.info(f"  Model: {args.model}")
    logger.info(f"  Output directory: {args.output}")
    logger.info(f"  Epochs: {args.epochs}")
    logger.info(f"  Batch size: {args.batch_size}")
    logger.info(f"  Learning rate: {args.learning_rate}")
    logger.info(f"  Max sequence length: {args.max_length}")
    logger.info(f"  CUDA: {'Disabled' if args.no_cuda else 'Enabled (if available)'}")
    logger.info("="*60 + "\n")
    
    # Set CUDA visibility if disabled
    if args.no_cuda:
        os.environ["CUDA_VISIBLE_DEVICES"] = ""
    
    try:
        # Step 1: Load and prepare datasets
        logger.info("STEP 1: Loading datasets...")
        data, stats = load_and_prepare_datasets()
        
        if len(data) == 0:
            logger.error("No data loaded! Please check your dataset configuration.")
            sys.exit(1)
        
        logger.info(f"✅ Loaded {stats['total']} examples\n")
        
        # Step 2: Train model
        logger.info("STEP 2: Training model...")
        trainer, eval_metrics = train_highlight_model(
            train_data=data,
            model_name=args.model,
            output_dir=args.output,
            num_epochs=args.epochs,
            batch_size=args.batch_size,
            learning_rate=args.learning_rate,
            max_length=args.max_length
        )
        
        logger.info(f"✅ Training complete!\n")
        
        # Step 3: Test predictions (if requested)
        if args.test_prediction:
            test_predictions(args.output)
        
        # Print final summary
        logger.info("\n" + "="*60)
        logger.info("TRAINING SUMMARY")
        logger.info("="*60)
        logger.info(f"Model saved to: {args.output}")
        logger.info(f"Final Accuracy: {eval_metrics['eval_accuracy']:.2%}")
        logger.info(f"Final F1 Score: {eval_metrics['eval_f1']:.4f}")
        logger.info("\nTo use the trained model:")
        logger.info(f"  from model_trainer import HighlightPredictor")
        logger.info(f"  predictor = HighlightPredictor('{args.output}')")
        logger.info(f"  is_highlight, confidence = predictor.predict_highlight('Your text here')")
        logger.info("="*60 + "\n")
        
        logger.info("🎉 All done! Your highlight classifier is ready to use.")
        
    except KeyboardInterrupt:
        logger.warning("\n\nTraining interrupted by user.")
        sys.exit(1)
    except Exception as e:
        logger.error(f"\n❌ Training failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()

