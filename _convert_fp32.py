"""
Convert mixed-precision (float16) Keras models to TFLite with TFLITE_BUILTINS only.

The original models were trained with tf.keras.mixed_precision float16 policy,
so the converter sees f16 ops (tf.Relu on f16, tf.Softmax on f16) that can't be
lowered to TFLite builtins. This script:
  1. Loads the Keras model
  2. Resets the global dtype policy to float32
  3. Clones the model under float32 policy (transferring weights)
  4. Converts the float32 clone to TFLite with TFLITE_BUILTINS only
"""

import os
import sys
import shutil

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
import numpy as np

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "model")
BACKUP_DIR = os.path.join(OUTPUT_DIR, "_backup_flex")


def convert_model(keras_path: str, output_name: str) -> None:
    out_path = os.path.join(OUTPUT_DIR, output_name)

    # Backup existing model
    os.makedirs(BACKUP_DIR, exist_ok=True)
    if os.path.exists(out_path):
        shutil.copy2(out_path, os.path.join(BACKUP_DIR, output_name))
        print(f"  Backed up existing {output_name}")

    # Reset global policy to float32
    tf.keras.mixed_precision.set_global_policy("float32")

    print(f"  Loading: {keras_path}")
    model = tf.keras.models.load_model(keras_path)
    print(f"  Original model dtype policy: {model.dtype_policy}")

    # Clone model under float32 to strip all mixed precision casts
    tf.keras.mixed_precision.set_global_policy("float32")

    # Method: save weights, rebuild with float32, load weights
    # First, get the config and rebuild
    try:
        # Try cloning directly with float32 policy
        with tf.keras.utils.custom_object_scope({}):
            fp32_model = tf.keras.models.clone_model(model)
        # Copy weights
        fp32_model.set_weights(model.get_weights())
    except Exception as e:
        print(f"  clone_model failed ({e}), trying alternative approach...")
        # Alternative: save to SavedModel, reload
        tmp_dir = os.path.join(OUTPUT_DIR, "_tmp_saved_model")
        model.save(tmp_dir)
        fp32_model = tf.keras.models.load_model(tmp_dir)
        shutil.rmtree(tmp_dir, ignore_errors=True)

    fp32_model.compile()
    print(f"  Float32 model ready. Policy: {fp32_model.dtype_policy}")

    # Build a concrete function with explicit float32 input
    input_shape = model.input_shape  # (None, 32, 32, 3)
    concrete_input = tf.TensorSpec(
        shape=[1] + list(input_shape[1:]), dtype=tf.float32
    )

    @tf.function(input_signature=[concrete_input])
    def serving_fn(x):
        return fp32_model(x, training=False)

    # Convert using concrete function
    converter = tf.lite.TFLiteConverter.from_concrete_functions(
        [serving_fn.get_concrete_function()]
    )
    converter.target_spec.supported_ops = [tf.lite.OpsSet.TFLITE_BUILTINS]
    converter.optimizations = []
    converter.inference_input_type = tf.float32
    converter.inference_output_type = tf.float32

    print("  Converting to TFLite (builtins only)...")
    tflite_model = converter.convert()

    # Verify
    interp = tf.lite.Interpreter(model_content=tflite_model)
    interp.allocate_tensors()
    inp_detail = interp.get_input_details()[0]
    out_detail = interp.get_output_details()[0]
    print(f"  Input:  shape={list(inp_detail['shape'])}, dtype={inp_detail['dtype']}")
    print(f"  Output: shape={list(out_detail['shape'])}, dtype={out_detail['dtype']}")

    # Sanity check
    dummy = np.random.rand(*inp_detail["shape"]).astype(np.float32)
    interp.set_tensor(inp_detail["index"], dummy)
    interp.invoke()
    result = interp.get_tensor(out_detail["index"])
    print(f"  Test output sum: {result.sum():.4f} (should be ~1.0 for softmax)")

    with open(out_path, "wb") as f:
        f.write(tflite_model)
    print(f"  Saved: {out_path} ({len(tflite_model):,} bytes)\n")


def main():
    models_dir = sys.argv[1] if len(sys.argv) > 1 else None
    if not models_dir:
        print("Usage: python _convert_fp32.py <models_directory>")
        sys.exit(1)

    conversions = [
        ("basic_model.h5", "basic_model.tflite"),
        ("new_deep_model.h5", "deep_model.tflite"),
        ("optimized_model.h5", "optimized_model.tflite"),
    ]

    for h5_name, tflite_name in conversions:
        h5_path = os.path.join(models_dir, h5_name)
        if not os.path.exists(h5_path):
            print(f"  SKIP: {h5_path} not found")
            continue
        print(f"\n=== {h5_name} -> {tflite_name} ===")
        convert_model(h5_path, tflite_name)

    print("Done! Run `python _inspect_models.py` to verify no Flex ops remain.")


if __name__ == "__main__":
    main()
