# CIFAR-10 Object Classifier App

A mobile-based image classification application built using the CIFAR-10 dataset and multiple deep learning architectures. The project includes training different models, converting them into TensorFlow Lite, and integrating them into an Android APK for real-time object classification.

## Download APK

📱 **Download APK:** [Download Here](https://github.com/FazeFlynn/Cifar-10/releases/latest)


## Features

- Trained multiple classification models:
  - Base CNN model
  - Pre-activation ResNet model
  - EfficientNetV2B0 transfer learning model
- Applied advanced augmentation techniques:
  - MixUp
  - CutMix
  - Cutout
- Used FP16 optimization for faster inference and reduced model size
- Converted trained models into `.tflite` format
- Integrated TensorFlow Lite models into an Android APK
- Supports image selection from:
  - Camera
  - Device gallery
- Built preprocessing pipeline for images:
  - Capture/select image
  - Crop image region
  - Resize to model input dimensions
  - Normalize pixel values
  - Apply model preprocessing
  - Feed processed image into classifier
- Real-time object prediction directly on the device

## Why APK Instead of a Web App?

I chose a native Android APK instead of a web application because:

- Lower operational cost (no server/model hosting required)
- Easier access to camera and gallery APIs
- Faster on-device inference with TensorFlow Lite
- Works offline
- Better mobile user experience with real-time interactions

## Tech Stack

- TensorFlow
- Keras
- TensorFlow Lite (TFLite)
- Android
- Python
- NumPy
- Matplotlib


## Project Workflow

```text
CIFAR-10 Dataset
        ↓
Train Multiple Models
        ↓
Apply Augmentations
        ↓
Optimize Models
        ↓
Convert to TFLite
        ↓
Integrate into Android App
        ↓
Capture/Select Image
        ↓
Preprocess Image
        ↓
Run Inference
        ↓
Predict Object Class
```

## Models Used

| Model | Purpose |
|--------|----------|
| Base CNN | Initial benchmark model |
| Pre-activation ResNet | Deep feature extraction |
| EfficientNetV2B0 | High-accuracy transfer learning |

## CIFAR-10 Classes

- Airplane
- Automobile
- Bird
- Cat
- Deer
- Dog
- Frog
- Horse
- Ship
- Truck

---

Built to demonstrate complete ML deployment from training multiple models to real-world mobile inference using TensorFlow Lite.
