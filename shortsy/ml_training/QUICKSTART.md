# ⚡ Quick Start Guide

Get your highlight classifier trained and running in 5 minutes!

## 🚀 Installation (1 minute)

```bash
cd shortsy/ml_training
pip install -r requirements.txt
```

## 🎓 Train the Model (2-5 minutes)

```bash
# Basic training (2 epochs, ~3 minutes on GPU)
python train.py

# Better accuracy (3 epochs)
python train.py --epochs 3
```

**Output:**
```
HIGHLIGHT CLASSIFIER TRAINING
Configuration:
  Model: distilbert-base-uncased
  Epochs: 2
  
STEP 1: Loading datasets...
✅ Loaded 100 examples

STEP 2: Training model...
Epoch 1/2: 100%|████████| 50/50 [00:45<00:00]
Epoch 2/2: 100%|████████| 50/50 [00:43<00:00]

TRAINING COMPLETE!
Accuracy: 0.8750
F1 Score: 0.8571

✅ Model saved to ./models/highlight_classifier
```

## 🔮 Make Predictions (30 seconds)

```bash
# Test single text
python predict.py "This is the most incredible breakthrough in history!"
```

**Output:**
```
Highlight Detected ✅ (Confidence: 87%)
```

## 🔗 Use in Python

```python
from model_trainer import HighlightPredictor

# Load model
predictor = HighlightPredictor('./models/highlight_classifier')

# Predict
text = "Amazing discovery shocks scientists!"
is_highlight, confidence = predictor.predict_highlight(text)

print(f"Highlight: {is_highlight}, Confidence: {confidence:.1%}")
# Output: Highlight: True, Confidence: 92.3%
```

## 📊 Expected Performance

- **Accuracy**: 85-92%
- **Training Time**: 2-5 minutes (GPU) or 10-15 minutes (CPU)
- **Inference Speed**: <10ms per text

## 🎯 Next Steps

1. ✅ Train the model: `python train.py`
2. ✅ Test predictions: `python predict.py "Your text"`
3. ✅ Integrate with Shortsy: See `integration_example.py`
4. ✅ Deploy: Use in production!

## 💡 Pro Tips

**Better Accuracy:**
```bash
python train.py --model bert-base-uncased --epochs 5
```

**Batch Predictions:**
```bash
# Create file with texts (one per line)
echo "Amazing moment captured!" > test.txt
echo "Just some regular talk." >> test.txt

# Predict all at once
python predict.py --file test.txt
```

**Integration Example:**
```python
# See integration_example.py for full code
from integration_example import select_highlights_with_ml

highlights = select_highlights_with_ml(your_transcript)
```

## 🐛 Troubleshooting

**No module named 'transformers':**
```bash
pip install -r requirements.txt
```

**CUDA out of memory:**
```bash
python train.py --batch-size 8 --no-cuda
```

**Model not found:**
```bash
# Train first!
python train.py
```

## ✅ That's It!

You now have a working highlight classifier. Check out the full [README.md](README.md) for advanced usage.

---

Questions? Check the [main README](README.md) or [open an issue](https://github.com/yourusername/shortsy/issues).

