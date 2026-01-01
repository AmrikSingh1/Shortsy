# 📖 Usage Examples

Comprehensive examples for using the Highlight Classifier in various scenarios.

## Table of Contents
- [Basic Training](#basic-training)
- [Making Predictions](#making-predictions)
- [Integration with Shortsy](#integration-with-shortsy)
- [Advanced Usage](#advanced-usage)
- [Production Deployment](#production-deployment)

---

## Basic Training

### Example 1: Train with Default Settings

```bash
python train.py
```

**Output:**
```
HIGHLIGHT CLASSIFIER TRAINING
Configuration:
  Model: distilbert-base-uncased
  Epochs: 2
  Batch size: 16
  
Loading datasets...
✅ Loaded 100 examples
Training model...
Epoch 1/2: 100%|████████| Loss: 0.3421
Epoch 2/2: 100%|████████| Loss: 0.1834

TRAINING COMPLETE!
Accuracy: 0.8750
F1 Score: 0.8571
```

### Example 2: Train with Better Accuracy

```bash
python train.py --model bert-base-uncased --epochs 5 --batch-size 32
```

### Example 3: Train on CPU Only

```bash
python train.py --no-cuda --batch-size 8
```

---

## Making Predictions

### Example 1: Single Text Prediction

```bash
python predict.py "This breakthrough discovery shocked the scientific community!"
```

**Output:**
```
Highlight Detected ✅ (Confidence: 92%)
```

### Example 2: Non-Highlight Detection

```bash
python predict.py "Let me give you some background information first."
```

**Output:**
```
Not a Highlight ❌ (Confidence: 85%)
```

### Example 3: Batch Predictions from File

Create a file `test_transcripts.txt`:
```
This is the most incredible moment I've ever witnessed!
Thanks for watching today's episode.
The research revealed something nobody expected.
Please like and subscribe for more content.
This emotional story will bring tears to your eyes.
```

Run predictions:
```bash
python predict.py --file test_transcripts.txt --verbose
```

**Output:**
```
1. ✅ 91% | This is the most incredible moment I've ever witnessed!
2. ❌ 15% | Thanks for watching today's episode.
3. ✅ 88% | The research revealed something nobody expected.
4. ❌ 12% | Please like and subscribe for more content.
5. ✅ 85% | This emotional story will bring tears to your eyes.

Summary: 3/5 highlights detected (60.0%)
```

### Example 4: Adjust Confidence Threshold

```bash
python predict.py --threshold 0.8 "Moderately interesting content"
```

---

## Integration with Shortsy

### Example 1: Replace OpenAI with ML Model

**Before (backend/src/services/ai.ts):**
```typescript
import OpenAI from 'openai';

export async function selectHighlights(transcript: TranscriptSegment[]) {
  // OpenAI API call
  const completion = await openai.chat.completions.create({...});
  return highlights;
}
```

**After (with ML integration):**
```typescript
import { PythonShell } from 'python-shell';

export async function selectHighlightsML(
  transcript: TranscriptSegment[]
): Promise<HighlightClip[]> {
  const highlights: HighlightClip[] = [];
  
  for (const segment of transcript) {
    const options = {
      mode: 'json',
      pythonPath: 'python3',
      scriptPath: '../ml_training',
      args: [segment.text]
    };
    
    const results = await PythonShell.run('predict.py', options);
    const prediction = JSON.parse(results[0]);
    
    if (prediction.is_highlight) {
      highlights.push({
        title: segment.text.substring(0, 50),
        start: segment.start,
        end: segment.start + segment.duration,
        // ...
      });
    }
  }
  
  return highlights;
}
```

### Example 2: Python Integration in Backend

Create `backend/src/ai/ml_predictor.py`:
```python
from model_trainer import HighlightPredictor
import json
import sys

def predict_highlights(transcript_segments):
    """
    Predict highlights from transcript segments.
    
    Args:
        transcript_segments: List of {"text": str, "start": float, "duration": float}
    
    Returns:
        List of highlight segments
    """
    predictor = HighlightPredictor('../ml_training/models/highlight_classifier')
    
    highlights = []
    for segment in transcript_segments:
        is_highlight, confidence = predictor.predict_highlight(
            segment['text'],
            threshold=0.7
        )
        
        if is_highlight:
            highlights.append({
                'text': segment['text'],
                'start': segment['start'],
                'end': segment['start'] + segment['duration'],
                'confidence': confidence
            })
    
    return highlights

if __name__ == '__main__':
    # Read from stdin
    transcript = json.loads(sys.stdin.read())
    highlights = predict_highlights(transcript)
    print(json.dumps(highlights))
```

Call from TypeScript:
```typescript
import { spawn } from 'child_process';

async function getMLHighlights(transcript: TranscriptSegment[]) {
  return new Promise((resolve, reject) => {
    const python = spawn('python3', ['src/ai/ml_predictor.py']);
    
    let output = '';
    python.stdout.on('data', (data) => output += data);
    python.stderr.on('data', (data) => console.error(data.toString()));
    
    python.on('close', (code) => {
      if (code === 0) {
        resolve(JSON.parse(output));
      } else {
        reject(new Error('ML prediction failed'));
      }
    });
    
    // Send transcript data
    python.stdin.write(JSON.stringify(transcript));
    python.stdin.end();
  });
}
```

### Example 3: Hybrid Approach (ML + OpenAI)

```typescript
export async function selectHighlightsHybrid(
  transcript: TranscriptSegment[]
): Promise<HighlightClip[]> {
  // Step 1: ML pre-filtering (fast, cheap)
  const mlCandidates = await getMLHighlights(transcript);
  
  // Filter top 15 candidates by confidence
  const topCandidates = mlCandidates
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 15);
  
  // Step 2: OpenAI refinement (slower, better quality)
  const refinedHighlights = await selectHighlights(topCandidates);
  
  return refinedHighlights;
}
```

**Benefits:**
- ✅ Faster processing (ML filters most content)
- ✅ Lower OpenAI costs (fewer API calls)
- ✅ Better quality (GPT refines final selection)

---

## Advanced Usage

### Example 1: Custom Training Data

```python
from data_loader import load_and_prepare_datasets
from model_trainer import train_highlight_model

# Load base datasets
data, stats = load_and_prepare_datasets()

# Add your custom data
custom_highlights = [
    {"source": "youtube", "text": "Your viral moment text", "is_highlight": True},
    {"source": "youtube", "text": "Regular content", "is_highlight": False},
    # Add 100+ examples for best results
]

# Combine
all_data = data + custom_highlights

# Train
trainer, metrics = train_highlight_model(
    all_data,
    model_name='bert-base-uncased',
    num_epochs=3
)
```

### Example 2: Fine-tune on Your Domain

```python
# Load your YouTube transcripts with labels
your_data = [
    {"text": "Tech review highlight", "is_highlight": True},
    {"text": "Tech review intro", "is_highlight": False},
    # ... more examples
]

# Fine-tune existing model
from transformers import Trainer, TrainingArguments

trainer = Trainer(
    model=existing_model,
    args=TrainingArguments(
        output_dir='./models/tech_highlights',
        num_train_epochs=2,
        learning_rate=1e-5  # Lower LR for fine-tuning
    ),
    train_dataset=your_dataset
)

trainer.train()
```

### Example 3: Multi-label Classification

Extend the model to predict highlight type:

```python
# Modify model for 4 classes: joke, insight, story, action
model = AutoModelForSequenceClassification.from_pretrained(
    'distilbert-base-uncased',
    num_labels=4
)

# Train with multi-label data
labels = [
    [1, 0, 0, 0],  # joke
    [0, 1, 0, 0],  # insight
    [0, 0, 1, 0],  # story
    [0, 0, 0, 1],  # action
]
```

### Example 4: Export to ONNX for Production

```python
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

# Load model
model = AutoModelForSequenceClassification.from_pretrained(
    './models/highlight_classifier'
)
tokenizer = AutoTokenizer.from_pretrained(
    './models/highlight_classifier'
)

# Create dummy input
dummy_text = "test"
dummy_input = tokenizer(dummy_text, return_tensors='pt')

# Export to ONNX
torch.onnx.export(
    model,
    tuple(dummy_input.values()),
    './models/highlight_classifier.onnx',
    input_names=['input_ids', 'attention_mask'],
    output_names=['logits'],
    dynamic_axes={
        'input_ids': {0: 'batch_size', 1: 'sequence_length'},
        'attention_mask': {0: 'batch_size', 1: 'sequence_length'},
        'logits': {0: 'batch_size'}
    }
)

# Use ONNX for faster inference
import onnxruntime as ort

session = ort.InferenceSession('./models/highlight_classifier.onnx')
outputs = session.run(None, {
    'input_ids': dummy_input['input_ids'].numpy(),
    'attention_mask': dummy_input['attention_mask'].numpy()
})
```

---

## Production Deployment

### Example 1: Docker Container

Create `Dockerfile`:
```dockerfile
FROM python:3.10-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy model and code
COPY models/ ./models/
COPY *.py ./

# Run prediction server
CMD ["python", "predict.py", "--file", "/data/input.txt"]
```

Build and run:
```bash
docker build -t highlight-classifier .
docker run -v $(pwd)/data:/data highlight-classifier
```

### Example 2: FastAPI Server

Create `server.py`:
```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from model_trainer import HighlightPredictor
from typing import List

app = FastAPI()
predictor = HighlightPredictor('./models/highlight_classifier')

class PredictionRequest(BaseModel):
    texts: List[str]
    threshold: float = 0.5

class PredictionResponse(BaseModel):
    predictions: List[dict]

@app.post("/predict", response_model=PredictionResponse)
async def predict(request: PredictionRequest):
    try:
        results = predictor.predict_batch(
            request.texts,
            request.threshold
        )
        
        predictions = [
            {
                "text": text,
                "is_highlight": is_hl,
                "confidence": conf
            }
            for text, (is_hl, conf) in zip(request.texts, results)
        ]
        
        return {"predictions": predictions}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

Run server:
```bash
pip install fastapi uvicorn
python server.py
```

Use from Shortsy:
```typescript
async function predictHighlights(texts: string[]) {
  const response = await fetch('http://localhost:8000/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texts, threshold: 0.7 })
  });
  
  const { predictions } = await response.json();
  return predictions;
}
```

### Example 3: AWS Lambda Deployment

Create `lambda_handler.py`:
```python
import json
from model_trainer import HighlightPredictor

# Load model once (cold start)
predictor = None

def lambda_handler(event, context):
    global predictor
    
    if predictor is None:
        predictor = HighlightPredictor('./models/highlight_classifier')
    
    # Parse input
    body = json.loads(event['body'])
    texts = body['texts']
    threshold = body.get('threshold', 0.5)
    
    # Predict
    results = predictor.predict_batch(texts, threshold)
    
    # Format response
    predictions = [
        {
            "text": text,
            "is_highlight": bool(is_hl),
            "confidence": float(conf)
        }
        for text, (is_hl, conf) in zip(texts, results)
    ]
    
    return {
        'statusCode': 200,
        'body': json.dumps({'predictions': predictions})
    }
```

---

## Performance Optimization

### Example 1: Batch Processing

```python
# Instead of this (slow):
for text in texts:
    result = predictor.predict_highlight(text)

# Do this (fast):
results = predictor.predict_batch(texts)
```

**Speed improvement:** 10-50x faster

### Example 2: GPU Acceleration

```python
# Ensure model is on GPU
predictor = HighlightPredictor('./models/highlight_classifier')
print(f"Using device: {predictor.device}")  # Should show 'cuda'

# Process large batches
batch_size = 64  # Adjust based on GPU memory
results = predictor.predict_batch(texts, batch_size=batch_size)
```

### Example 3: Quantization for Speed

```python
import torch
from transformers import AutoModelForSequenceClassification

model = AutoModelForSequenceClassification.from_pretrained(
    './models/highlight_classifier'
)

# Quantize to int8 (2-4x faster, smaller size)
quantized_model = torch.quantization.quantize_dynamic(
    model,
    {torch.nn.Linear},
    dtype=torch.qint8
)

# Save quantized model
torch.save(quantized_model.state_dict(), './models/quantized_model.pt')
```

---

## Need More Help?

- 📖 Full documentation: [README.md](README.md)
- ⚡ Quick start: [QUICKSTART.md](QUICKSTART.md)
- 🔗 Integration: [integration_example.py](integration_example.py)
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/shortsy/issues)

---

**Happy highlighting! 🎬✨**

