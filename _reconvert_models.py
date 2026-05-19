"""
Reconvert CIFAR-10 Keras models to TFLite using ONLY builtin ops.

Problem: The current .tflite models were converted with SELECT_TF_OPS,
producing Flex ops (FlexConv2D, FlexRelu, etc.) that react-native-fast-tflite
cannot execute. This script converts from the original Keras saved models
using only TFLITE_BUILTINS.

Requirements:
    pip install tensorflow

Usage:
    # Point to your saved Keras models:
    python _reconvert_models.py path/to/basic.keras path/to/deep.keras path/to/optimized.keras

    # Or convert a single model:
    python _reconvert_models.py --model optimized_cnn --input path/to/model.keras
"""

import argparse
import os
import sys
import shutil

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
import numpy as np

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "model")
BACKUP_DIR = os.path.join(OUTPUT_DIR, "_backup_flex")


def convert_keras_to_tflite(keras_path: str, output_path: str) -> None:
    """Convert a Keras model to TFLite with only builtin ops and float32 output."""
    print(f"  Loading Keras model: {keras_path}")
    model = tf.keras.models.load_model(keras_path)
    model.summary()

    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]
    # Keep float32 — no float16 or quantization
    converter.optimizations = []
    converter.inference_output_type = tf.float32
    converter.inference_input_type = tf.float32

    print("  Converting...")
    tflite_model = converter.convert()

    # Verify the converted model
    interp = tf.lite.Interpreter(model_content=tflite_model)
    interp.allocate_tensors()
    inp = interp.get_input_details()[0]
    out = interp.get_output_details()[0]
    print(f"  Input:  shape={list(inp['shape'])}, dtype={inp['dtype']}")
    print(f"  Output: shape={list(out['shape'])}, dtype={out['dtype']}")

    # Sanity check with random input
    dummy = np.random.rand(*inp["shape"]).astype(np.float32) * 255.0
    interp.set_tensor(inp["index"], dummy)
    interp.invoke()
    result = interp.get_tensor(out["index"])
    print(f"  Test output sum: {result.sum():.4f} (should be ~1.0 for softmax)")

    with open(output_path, "wb") as f:
        f.write(tflite_model)
    print(f"  Saved: {output_path} ({len(tflite_model):,} bytes)")


def main():
    parser = argparse.ArgumentParser(description="Convert Keras models to TFLite (builtins only)")
    parser.add_argument(
        "keras_models",
        nargs="*",
        help="Paths to 3 Keras saved models in order: basic, deep, optimized",
    )
    parser.add_argument("--model", choices=["basic_cnn", "deep_cnn", "optimized_cnn"])
    parser.add_argument("--input", help="Path to a single Keras model file")
    args = parser.parse_args()

    os.makedirs(BACKUP_DIR, exist_ok=True)

    model_map = {
        "basic_cnn": "basic_model.tflite",
        "deep_cnn": "deep_model.tflite",
        "optimized_cnn": "optimized_model.tflite",
    }

    if args.model and args.input:
        # Single model conversion
        out_name = model_map[args.model]
        out_path = os.path.join(OUTPUT_DIR, out_name)
        # Backup existing
        if os.path.exists(out_path):
            shutil.copy2(out_path, os.path.join(BACKUP_DIR, out_name))
        print(f"\n=== {args.model} -> {out_name} ===")
        convert_keras_to_tflite(args.input, out_path)

    elif len(args.keras_models) == 3:
        # Batch conversion
        for model_id, keras_path in zip(["basic_cnn", "deep_cnn", "optimized_cnn"], args.keras_models):
            out_name = model_map[model_id]
            out_path = os.path.join(OUTPUT_DIR, out_name)
            if os.path.exists(out_path):
                shutil.copy2(out_path, os.path.join(BACKUP_DIR, out_name))
            print(f"\n=== {model_id} -> {out_name} ===")
            convert_keras_to_tflite(keras_path, out_path)

    else:
        print("Usage:")
        print("  Batch:  python _reconvert_models.py basic.keras deep.keras optimized.keras")
        print("  Single: python _reconvert_models.py --model optimized_cnn --input path/to/model.keras")
        print()
        print("Your current models use SELECT_TF_OPS (Flex delegate) which")
        print("react-native-fast-tflite does not support.")
        print()
        print("Flex ops found in current models:")
        print("  basic_model.tflite:     FlexBiasAdd, FlexConv2D, FlexMatMul, FlexMaxPool, FlexRelu, FlexSoftmax")
        print("  optimized_model.tflite: FlexAddV2, FlexConv2D, FlexRelu, FlexSoftmax")
        print()
        print("If you don't have the original Keras models, you can also convert")
        print("inline in your training script:")
        print()
        print("    converter = tf.lite.TFLiteConverter.from_keras_model(model)")
        print("    converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]")
        print("    tflite_bytes = converter.convert()")
        sys.exit(1)


if __name__ == "__main__":
    main()
