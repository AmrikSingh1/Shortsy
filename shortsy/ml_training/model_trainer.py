"""
Model training module for highlight classification.
Uses BERT/DistilBERT for binary classification of highlight-worthy segments.
"""

import torch
from torch.utils.data import Dataset, DataLoader
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    TrainingArguments,
    Trainer,
    DataCollatorWithPadding
)
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
import numpy as np
from typing import Dict, List, Tuple
import logging
import os

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class HighlightDataset(Dataset):
    """Custom Dataset for highlight classification."""
    
    def __init__(self, texts: List[str], labels: List[int], tokenizer, max_length: int = 128):
        """
        Initialize dataset.
        
        Args:
            texts: List of text segments
            labels: List of binary labels (0 or 1)
            tokenizer: HuggingFace tokenizer
            max_length: Maximum sequence length
        """
        self.texts = texts
        self.labels = labels
        self.tokenizer = tokenizer
        self.max_length = max_length
    
    def __len__(self):
        return len(self.texts)
    
    def __getitem__(self, idx):
        text = str(self.texts[idx])
        label = int(self.labels[idx])
        
        # Tokenize
        encoding = self.tokenizer(
            text,
            truncation=True,
            padding='max_length',
            max_length=self.max_length,
            return_tensors='pt'
        )
        
        return {
            'input_ids': encoding['input_ids'].flatten(),
            'attention_mask': encoding['attention_mask'].flatten(),
            'labels': torch.tensor(label, dtype=torch.long)
        }


def prepare_data_for_training(
    data: List[Dict],
    test_size: float = 0.2,
    random_state: int = 42
) -> Tuple[List[str], List[str], List[int], List[int]]:
    """
    Prepare and split data for training.
    
    Args:
        data: List of examples with 'text' and 'is_highlight' fields
        test_size: Fraction of data to use for testing
        random_state: Random seed for reproducibility
    
    Returns:
        Tuple of (train_texts, test_texts, train_labels, test_labels)
    """
    logger.info("Preparing data for training...")
    
    # Extract texts and labels
    texts = [item['text'] for item in data]
    labels = [1 if item['is_highlight'] else 0 for item in data]
    
    # Split into train and test sets
    train_texts, test_texts, train_labels, test_labels = train_test_split(
        texts, labels,
        test_size=test_size,
        random_state=random_state,
        stratify=labels  # Maintain class balance
    )
    
    logger.info(f"Training set: {len(train_texts)} examples")
    logger.info(f"Test set: {len(test_texts)} examples")
    logger.info(f"Train highlights: {sum(train_labels)} ({sum(train_labels)/len(train_labels)*100:.1f}%)")
    logger.info(f"Test highlights: {sum(test_labels)} ({sum(test_labels)/len(test_labels)*100:.1f}%)")
    
    return train_texts, test_texts, train_labels, test_labels


def compute_metrics(pred):
    """Compute accuracy, precision, recall, and F1 score."""
    labels = pred.label_ids
    preds = pred.predictions.argmax(-1)
    
    precision, recall, f1, _ = precision_recall_fscore_support(
        labels, preds, average='binary'
    )
    acc = accuracy_score(labels, preds)
    
    return {
        'accuracy': acc,
        'precision': precision,
        'recall': recall,
        'f1': f1
    }


def train_highlight_model(
    train_data: List[Dict],
    model_name: str = "distilbert-base-uncased",
    output_dir: str = "./models/highlight_classifier",
    num_epochs: int = 2,
    batch_size: int = 16,
    learning_rate: float = 2e-5,
    max_length: int = 128
) -> Tuple[Trainer, Dict]:
    """
    Train a highlight classification model.
    
    Args:
        train_data: List of training examples
        model_name: Name of pretrained model to use
        output_dir: Directory to save the trained model
        num_epochs: Number of training epochs
        batch_size: Training batch size
        learning_rate: Learning rate for optimizer
        max_length: Maximum sequence length
    
    Returns:
        Tuple of (trained trainer, evaluation metrics)
    """
    logger.info(f"Starting training with model: {model_name}")
    logger.info(f"Training for {num_epochs} epochs")
    
    # Prepare data
    train_texts, test_texts, train_labels, test_labels = prepare_data_for_training(train_data)
    
    # Load tokenizer and model
    logger.info(f"Loading tokenizer and model: {model_name}")
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(
        model_name,
        num_labels=2  # Binary classification
    )
    
    # Create datasets
    logger.info("Creating datasets...")
    train_dataset = HighlightDataset(train_texts, train_labels, tokenizer, max_length)
    test_dataset = HighlightDataset(test_texts, test_labels, tokenizer, max_length)
    
    # Data collator for dynamic padding
    data_collator = DataCollatorWithPadding(tokenizer=tokenizer)
    
    # Training arguments
    training_args = TrainingArguments(
        output_dir=output_dir,
        num_train_epochs=num_epochs,
        per_device_train_batch_size=batch_size,
        per_device_eval_batch_size=batch_size,
        learning_rate=learning_rate,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="f1",
        logging_dir=f"{output_dir}/logs",
        logging_steps=10,
        save_total_limit=2,
        push_to_hub=False,
        report_to="none",  # Disable wandb/tensorboard
    )
    
    # Initialize trainer
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=test_dataset,
        data_collator=data_collator,
        compute_metrics=compute_metrics,
    )
    
    # Train the model
    logger.info("Starting training...")
    logger.info("="*50)
    train_result = trainer.train()
    
    # Evaluate the model
    logger.info("\nEvaluating model on test set...")
    eval_result = trainer.evaluate()
    
    # Print results
    logger.info("\n" + "="*50)
    logger.info("TRAINING COMPLETE!")
    logger.info("="*50)
    logger.info(f"Training Loss: {train_result.training_loss:.4f}")
    logger.info(f"Accuracy: {eval_result['eval_accuracy']:.4f}")
    logger.info(f"Precision: {eval_result['eval_precision']:.4f}")
    logger.info(f"Recall: {eval_result['eval_recall']:.4f}")
    logger.info(f"F1 Score: {eval_result['eval_f1']:.4f}")
    logger.info("="*50)
    
    # Save the final model
    logger.info(f"\nSaving model to {output_dir}...")
    trainer.save_model(output_dir)
    tokenizer.save_pretrained(output_dir)
    
    logger.info(f"✅ Model saved successfully to {output_dir}")
    
    return trainer, eval_result


class HighlightPredictor:
    """Predictor class for highlight detection."""
    
    def __init__(self, model_path: str = "./models/highlight_classifier"):
        """
        Initialize predictor with trained model.
        
        Args:
            model_path: Path to saved model directory
        """
        logger.info(f"Loading model from {model_path}...")
        
        self.tokenizer = AutoTokenizer.from_pretrained(model_path)
        self.model = AutoModelForSequenceClassification.from_pretrained(model_path)
        
        # Set model to evaluation mode
        self.model.eval()
        
        # Move to GPU if available
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model.to(self.device)
        
        logger.info(f"Model loaded successfully on {self.device}")
    
    def predict_highlight(self, text: str, threshold: float = 0.5) -> Tuple[bool, float]:
        """
        Predict if a text segment is a highlight.
        
        Args:
            text: Input text to classify
            threshold: Confidence threshold for positive prediction
        
        Returns:
            Tuple of (is_highlight, confidence_score)
        """
        # Tokenize input
        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            padding=True,
            max_length=128
        ).to(self.device)
        
        # Make prediction
        with torch.no_grad():
            outputs = self.model(**inputs)
            logits = outputs.logits
            probabilities = torch.softmax(logits, dim=-1)
            
            # Get probability of being a highlight (class 1)
            highlight_prob = probabilities[0][1].item()
            
            # Determine if it's a highlight
            is_highlight = highlight_prob >= threshold
        
        return is_highlight, highlight_prob
    
    def predict_batch(
        self,
        texts: List[str],
        threshold: float = 0.5
    ) -> List[Tuple[bool, float]]:
        """
        Predict highlights for a batch of texts.
        
        Args:
            texts: List of text segments
            threshold: Confidence threshold
        
        Returns:
            List of (is_highlight, confidence) tuples
        """
        results = []
        
        # Process in batches for efficiency
        batch_size = 32
        for i in range(0, len(texts), batch_size):
            batch_texts = texts[i:i + batch_size]
            
            # Tokenize batch
            inputs = self.tokenizer(
                batch_texts,
                return_tensors="pt",
                truncation=True,
                padding=True,
                max_length=128
            ).to(self.device)
            
            # Make predictions
            with torch.no_grad():
                outputs = self.model(**inputs)
                logits = outputs.logits
                probabilities = torch.softmax(logits, dim=-1)
                
                # Get probabilities for class 1 (highlight)
                highlight_probs = probabilities[:, 1].cpu().numpy()
                
                # Determine highlights
                for prob in highlight_probs:
                    is_highlight = prob >= threshold
                    results.append((is_highlight, float(prob)))
        
        return results


def predict_highlight(text: str, model_path: str = "./models/highlight_classifier") -> str:
    """
    Simple prediction function for single text input.
    
    Args:
        text: Input text to classify
        model_path: Path to trained model
    
    Returns:
        String indicating if it's a highlight or not
    """
    predictor = HighlightPredictor(model_path)
    is_highlight, confidence = predictor.predict_highlight(text)
    
    if is_highlight:
        return f"Highlight Detected ✅ (Confidence: {confidence:.2%})"
    else:
        return f"Not a Highlight ❌ (Confidence: {1-confidence:.2%})"


if __name__ == "__main__":
    # Test with sample data
    print("\n" + "="*50)
    print("MODEL TRAINER TEST")
    print("="*50)
    
    # Create sample data
    sample_data = [
        {"text": "This is an amazing moment that everyone should see!", "is_highlight": True},
        {"text": "Just some regular conversation about nothing special.", "is_highlight": False},
        {"text": "This breakthrough changed everything we knew!", "is_highlight": True},
        {"text": "Let me give you some background information first.", "is_highlight": False},
    ] * 10  # Repeat to have enough data
    
    print(f"\nTraining on {len(sample_data)} sample examples...")
    print("Note: This is just a test. Use train.py for actual training.\n")

