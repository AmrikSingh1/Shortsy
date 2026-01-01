"""
Data loader module for TVSum and PodSumm datasets.
Loads and standardizes datasets from Hugging Face.
"""

from datasets import load_dataset
from typing import Dict, List, Tuple
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def load_tvsum_dataset() -> List[Dict]:
    """
    Load and process TVSum dataset for visual highlights.
    
    TVSum contains user-annotated video summaries with importance scores.
    We extract segments with high importance scores as highlights.
    
    Returns:
        List of standardized examples with text, source, and is_highlight labels
    """
    logger.info("Loading TVSum dataset from Hugging Face...")
    
    try:
        # Load the dataset
        dataset = load_dataset("yalesong/tvsum", trust_remote_code=True)
        
        logger.info(f"TVSum dataset loaded. Available splits: {dataset.keys()}")
        
        standardized_data = []
        
        # Process each split (usually 'train')
        for split_name, split_data in dataset.items():
            logger.info(f"Processing TVSum split '{split_name}' with {len(split_data)} examples")
            
            for idx, example in enumerate(split_data):
                # TVSum has video_id, category, title, and frame-level importance scores
                video_id = example.get('video_id', f'tvsum_{idx}')
                category = example.get('category', 'unknown')
                title = example.get('title', '')
                
                # The dataset has frame-level annotations with importance scores (0-5 scale)
                # We'll use the title and category as text features
                # Note: You may need to adjust based on actual TVSum structure
                
                # Combine title and category for text representation
                text = f"{title} ({category})"
                
                # If importance scores are available, determine if it's a highlight
                # Typically, TVSum has 'user_summary' or 'importance_scores'
                importance_scores = example.get('user_summary', [])
                
                if importance_scores and len(importance_scores) > 0:
                    # Calculate average importance (threshold: >3 for highlight)
                    avg_importance = sum(importance_scores) / len(importance_scores)
                    is_highlight = avg_importance > 3.0
                else:
                    # If no scores, use category heuristics
                    # Some categories are more likely to be highlights
                    highlight_categories = ['VT', 'VU', 'GA', 'MS']  # Sports, user-generated, etc.
                    is_highlight = any(cat in category for cat in highlight_categories)
                
                standardized_data.append({
                    "source": "tvsum",
                    "text": text if text.strip() else f"Video: {video_id}",
                    "is_highlight": is_highlight
                })
        
        logger.info(f"Processed {len(standardized_data)} examples from TVSum")
        return standardized_data
        
    except Exception as e:
        logger.error(f"Error loading TVSum dataset: {e}")
        logger.warning("TVSum dataset may not be available or structured differently. Using fallback...")
        
        # Fallback: Create synthetic TVSum-style data for demonstration
        return create_tvsum_fallback()


def load_podsum_dataset() -> List[Dict]:
    """
    Load and process PodSumm dataset for conversational/emotional highlights.
    
    PodSumm contains podcast transcripts with annotated summaries.
    We extract segments marked as summary-worthy as highlights.
    
    Returns:
        List of standardized examples with text, source, and is_highlight labels
    """
    logger.info("Loading PodSumm dataset from Hugging Face...")
    
    try:
        # Load the dataset
        # Note: The actual dataset name might be "spotify-research/podsum" or similar
        dataset = load_dataset("spotify-research/podsum", trust_remote_code=True)
        
        logger.info(f"PodSumm dataset loaded. Available splits: {dataset.keys()}")
        
        standardized_data = []
        
        for split_name, split_data in dataset.items():
            logger.info(f"Processing PodSumm split '{split_name}' with {len(split_data)} examples")
            
            for idx, example in enumerate(split_data):
                # PodSumm typically has transcript segments and summary annotations
                transcript = example.get('transcript', example.get('text', ''))
                summary = example.get('summary', '')
                
                # If this segment appears in the summary, it's a highlight
                is_highlight = len(summary) > 0
                
                # Use transcript as text
                text = transcript.strip()
                
                if text:  # Only add if there's actual text
                    standardized_data.append({
                        "source": "podsum",
                        "text": text,
                        "is_highlight": is_highlight
                    })
        
        logger.info(f"Processed {len(standardized_data)} examples from PodSumm")
        return standardized_data
        
    except Exception as e:
        logger.error(f"Error loading PodSumm dataset: {e}")
        logger.warning("PodSumm dataset may not be available. Using fallback...")
        
        # Fallback: Create synthetic PodSumm-style data
        return create_podsum_fallback()


def create_tvsum_fallback() -> List[Dict]:
    """Create synthetic TVSum-style data for testing when dataset unavailable."""
    logger.info("Creating TVSum fallback data...")
    
    # Simulate visual highlight examples
    highlights = [
        "Amazing basketball dunk compilation (Sports)",
        "Incredible skateboarding tricks (Action Sports)",
        "Epic soccer goals of the season (Sports)",
        "Stunning wildlife moments (Documentary)",
        "Hilarious dog compilation (Pets & Animals)",
    ]
    
    non_highlights = [
        "Tutorial on setting up software (How-to)",
        "Product unboxing and review (Review)",
        "News anchor reading headlines (News)",
        "Weather forecast update (News)",
        "Traffic camera footage (Surveillance)",
    ]
    
    data = []
    
    for text in highlights:
        data.append({"source": "tvsum", "text": text, "is_highlight": True})
    
    for text in non_highlights:
        data.append({"source": "tvsum", "text": text, "is_highlight": False})
    
    # Add some variations
    data.extend([
        {"source": "tvsum", "text": "Concert highlight reel (Music)", "is_highlight": True},
        {"source": "tvsum", "text": "Cooking show recipe steps (Cooking)", "is_highlight": False},
        {"source": "tvsum", "text": "Gaming epic moments compilation (Gaming)", "is_highlight": True},
        {"source": "tvsum", "text": "Software installation walkthrough (Tutorial)", "is_highlight": False},
    ])
    
    return data


def create_podsum_fallback() -> List[Dict]:
    """Create synthetic PodSumm-style data for testing when dataset unavailable."""
    logger.info("Creating PodSumm fallback data...")
    
    # Simulate podcast highlight examples
    highlights = [
        "And that's when I realized - the entire business model was based on a lie. It was shocking.",
        "This breakthrough could completely change how we understand the human brain.",
        "The most important lesson I learned was this: success comes from helping others succeed.",
        "I couldn't believe what happened next - it was the craziest coincidence of my life.",
        "This single decision saved the company from bankruptcy and turned everything around.",
    ]
    
    non_highlights = [
        "So, um, yeah, we were just talking about the weather and stuff.",
        "Let me give you some background information about the company's history.",
        "Before we get started, I should mention that this episode is sponsored by...",
        "Can you repeat that? I didn't quite catch what you said.",
        "Thanks for having me on the show today, it's great to be here.",
    ]
    
    data = []
    
    for text in highlights:
        data.append({"source": "podsum", "text": text, "is_highlight": True})
    
    for text in non_highlights:
        data.append({"source": "podsum", "text": text, "is_highlight": False})
    
    # Add more variations
    data.extend([
        {"source": "podsum", "text": "That was the moment everything clicked and my life changed forever.", "is_highlight": True},
        {"source": "podsum", "text": "Well, I think we covered most of the topics for today.", "is_highlight": False},
        {"source": "podsum", "text": "The research revealed something nobody expected - it challenged decades of assumptions.", "is_highlight": True},
        {"source": "podsum", "text": "Moving on to the next question from our audience...", "is_highlight": False},
    ])
    
    return data


def combine_datasets(tvsum_data: List[Dict], podsum_data: List[Dict]) -> Dict:
    """
    Combine TVSum and PodSumm datasets into a unified format.
    
    Args:
        tvsum_data: Processed TVSum examples
        podsum_data: Processed PodSumm examples
    
    Returns:
        Dictionary with combined data and statistics
    """
    logger.info("Combining datasets...")
    
    combined = tvsum_data + podsum_data
    
    # Calculate statistics
    total = len(combined)
    highlights = sum(1 for item in combined if item['is_highlight'])
    non_highlights = total - highlights
    tvsum_count = len(tvsum_data)
    podsum_count = len(podsum_data)
    
    logger.info(f"Combined dataset statistics:")
    logger.info(f"  Total examples: {total}")
    logger.info(f"  TVSum examples: {tvsum_count}")
    logger.info(f"  PodSumm examples: {podsum_count}")
    logger.info(f"  Highlights: {highlights} ({highlights/total*100:.1f}%)")
    logger.info(f"  Non-highlights: {non_highlights} ({non_highlights/total*100:.1f}%)")
    
    return {
        "data": combined,
        "stats": {
            "total": total,
            "highlights": highlights,
            "non_highlights": non_highlights,
            "tvsum_count": tvsum_count,
            "podsum_count": podsum_count
        }
    }


def load_and_prepare_datasets() -> Tuple[List[Dict], Dict]:
    """
    Main function to load both datasets and prepare them for training.
    
    Returns:
        Tuple of (combined_data, statistics)
    """
    logger.info("Starting dataset loading and preparation...")
    
    # Load individual datasets
    tvsum_data = load_tvsum_dataset()
    podsum_data = load_podsum_dataset()
    
    # Combine datasets
    result = combine_datasets(tvsum_data, podsum_data)
    
    logger.info("Dataset preparation complete!")
    
    return result["data"], result["stats"]


if __name__ == "__main__":
    # Test the data loader
    data, stats = load_and_prepare_datasets()
    
    print("\n" + "="*50)
    print("DATASET LOADING TEST")
    print("="*50)
    print(f"\nLoaded {stats['total']} examples")
    print(f"\nSample examples:")
    
    for i, example in enumerate(data[:5]):
        print(f"\n{i+1}. Source: {example['source']}")
        print(f"   Text: {example['text'][:100]}...")
        print(f"   Highlight: {'✅' if example['is_highlight'] else '❌'}")

