#!/usr/bin/env python3
"""
Test script to verify installation and dependencies.
Run this after installing requirements to ensure everything works.
"""

import sys
import logging

logging.basicConfig(level=logging.INFO, format='%(message)s')
logger = logging.getLogger(__name__)


def test_python_version():
    """Test Python version."""
    version = sys.version_info
    logger.info(f"Testing Python version... {version.major}.{version.minor}.{version.micro}")
    
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        logger.error("❌ Python 3.8+ required")
        return False
    
    logger.info("✅ Python version OK")
    return True


def test_pytorch():
    """Test PyTorch installation."""
    logger.info("Testing PyTorch...")
    
    try:
        import torch
        logger.info(f"✅ PyTorch {torch.__version__} installed")
        
        # Test CUDA availability
        if torch.cuda.is_available():
            logger.info(f"✅ CUDA available: {torch.cuda.get_device_name(0)}")
        else:
            logger.info("ℹ️  CUDA not available (will use CPU)")
        
        return True
    except ImportError as e:
        logger.error(f"❌ PyTorch not installed: {e}")
        return False


def test_transformers():
    """Test Transformers installation."""
    logger.info("Testing Transformers...")
    
    try:
        import transformers
        logger.info(f"✅ Transformers {transformers.__version__} installed")
        
        # Test loading a small tokenizer
        from transformers import AutoTokenizer
        tokenizer = AutoTokenizer.from_pretrained("distilbert-base-uncased")
        logger.info("✅ Can load pretrained models")
        
        return True
    except ImportError as e:
        logger.error(f"❌ Transformers not installed: {e}")
        return False
    except Exception as e:
        logger.error(f"❌ Error loading model: {e}")
        return False


def test_datasets():
    """Test Datasets installation."""
    logger.info("Testing Datasets...")
    
    try:
        import datasets
        logger.info(f"✅ Datasets {datasets.__version__} installed")
        return True
    except ImportError as e:
        logger.error(f"❌ Datasets not installed: {e}")
        return False


def test_other_dependencies():
    """Test other dependencies."""
    logger.info("Testing other dependencies...")
    
    packages = [
        ('numpy', 'NumPy'),
        ('pandas', 'Pandas'),
        ('sklearn', 'Scikit-learn'),
        ('tqdm', 'tqdm'),
    ]
    
    all_ok = True
    for module_name, display_name in packages:
        try:
            module = __import__(module_name)
            version = getattr(module, '__version__', 'unknown')
            logger.info(f"✅ {display_name} {version}")
        except ImportError:
            logger.error(f"❌ {display_name} not installed")
            all_ok = False
    
    return all_ok


def test_data_loading():
    """Test data loading functionality."""
    logger.info("Testing data loading...")
    
    try:
        from data_loader import load_and_prepare_datasets
        
        # This will use fallback data if real datasets aren't available
        data, stats = load_and_prepare_datasets()
        
        if len(data) > 0:
            logger.info(f"✅ Data loading works ({stats['total']} examples)")
            return True
        else:
            logger.error("❌ No data loaded")
            return False
            
    except Exception as e:
        logger.error(f"❌ Data loading failed: {e}")
        return False


def test_tokenization():
    """Test tokenization functionality."""
    logger.info("Testing tokenization...")
    
    try:
        from transformers import AutoTokenizer
        
        tokenizer = AutoTokenizer.from_pretrained("distilbert-base-uncased")
        
        # Test tokenization
        text = "This is a test sentence for tokenization."
        tokens = tokenizer(text, return_tensors="pt")
        
        if 'input_ids' in tokens and 'attention_mask' in tokens:
            logger.info("✅ Tokenization works")
            return True
        else:
            logger.error("❌ Tokenization failed")
            return False
            
    except Exception as e:
        logger.error(f"❌ Tokenization error: {e}")
        return False


def main():
    """Run all tests."""
    logger.info("="*60)
    logger.info("INSTALLATION TEST")
    logger.info("="*60)
    logger.info("")
    
    tests = [
        ("Python Version", test_python_version),
        ("PyTorch", test_pytorch),
        ("Transformers", test_transformers),
        ("Datasets", test_datasets),
        ("Other Dependencies", test_other_dependencies),
        ("Data Loading", test_data_loading),
        ("Tokenization", test_tokenization),
    ]
    
    results = {}
    
    for test_name, test_func in tests:
        logger.info("")
        logger.info(f"--- {test_name} ---")
        results[test_name] = test_func()
    
    # Summary
    logger.info("")
    logger.info("="*60)
    logger.info("TEST SUMMARY")
    logger.info("="*60)
    
    passed = sum(results.values())
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        logger.info(f"{status} - {test_name}")
    
    logger.info("")
    logger.info(f"Results: {passed}/{total} tests passed")
    
    if passed == total:
        logger.info("")
        logger.info("🎉 All tests passed! You're ready to train.")
        logger.info("")
        logger.info("Next steps:")
        logger.info("  1. Train the model: python train.py")
        logger.info("  2. Make predictions: python predict.py \"Your text\"")
        return 0
    else:
        logger.info("")
        logger.info("❌ Some tests failed. Please fix the issues above.")
        logger.info("")
        logger.info("Common fixes:")
        logger.info("  - Reinstall dependencies: pip install -r requirements.txt")
        logger.info("  - Check Python version: python3 --version")
        logger.info("  - Install PyTorch: pip install torch")
        return 1


if __name__ == "__main__":
    sys.exit(main())

