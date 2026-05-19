# CIFAR-10 Model Assets

Place your TFLite model files here:

- `basic_model.tflite` — Basic CNN (~90% accuracy, smallest/fastest)
- `optimized_model.tflite` — Optimized ResNet (~93-95% accuracy, best overall)
- `deep_model.tflite` — Deep CNN with SE-residual blocks (~94-96% accuracy, largest)

## Model Input/Output Spec

- **Input**: `(1, 32, 32, 3)` — float32, raw pixel values [0, 255] (preprocessing baked into model)
- **Output**: `(1, 10)` — float32, softmax probabilities for 10 CIFAR-10 classes
- **Ops**: TFLITE_BUILTINS only (no Flex/SELECT_TF_OPS)

## Classes

| Index | Class |
|-------|----------|
| 0 | Airplane |
| 1 | Automobile |
| 2 | Bird |
| 3 | Cat |
| 4 | Deer |
| 5 | Dog |
| 6 | Frog |
| 7 | Horse |
| 8 | Ship |
| 9 | Truck |

## Training

Trained with `cifar10_training_colab.py` using mixed_float16 precision, then rebuilt in float32 for export.
Preprocessing (per-channel normalization) is baked into the TFLite models — app sends raw 0-255 pixels.
