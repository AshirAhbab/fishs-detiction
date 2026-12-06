"""
Convert all 7 PyTorch fish species models (.pth) to single-file FP32 ONNX models
and verify numerical parity (< 1e-5 tolerance) against PyTorch using onnxruntime.
"""

import json
import time
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import torch
from PIL import Image

from model_loader import ModelRegistry, RESEARCH_VALIDATION_ACCURACIES
from preprocessing import preprocess_image

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
CLASS_NAMES_PATH = BASE_DIR / "class_names.json"
WEB_MODELS_DIR = BASE_DIR.parent / "web" / "models"


def main():
    start_time = time.time()
    WEB_MODELS_DIR.mkdir(parents=True, exist_ok=True)

    registry = ModelRegistry(MODELS_DIR, CLASS_NAMES_PATH)
    registry.device = torch.device("cpu")
    registry.load_all_models()

    # Create a deterministic synthetic RGB test image (320x240) for parity verification
    rng = np.random.default_rng(42)
    test_img_arr = rng.integers(0, 256, size=(240, 320, 3), dtype=np.uint8)
    test_img = Image.fromarray(test_img_arr, mode="RGB")
    input_tensor = preprocess_image(test_img)  # (1, 3, 224, 224)
    input_np = input_tensor.numpy()

    config_models = []

    for model_name, meta in RESEARCH_VALIDATION_ACCURACIES.items():
        model = registry.loaded_models.get(model_name)
        if model is None:
            raise RuntimeError(f"Model '{model_name}' failed to load: {registry.load_errors.get(model_name)}")

        model.eval()
        onnx_filename = meta["filename"].replace(".pth", ".onnx")
        onnx_path = WEB_MODELS_DIR / onnx_filename

        print(f"\nExporting {model_name} -> {onnx_path.name} ...")
        with torch.no_grad():
            pt_logits = model(input_tensor)
            pt_probs = torch.softmax(pt_logits, dim=1).numpy()[0]

        # Export to ONNX (opset 17, single file, FP32)
        torch.onnx.export(
            model,
            input_tensor,
            str(onnx_path),
            export_params=True,
            opset_version=17,
            do_constant_folding=True,
            input_names=["input"],
            output_names=["logits"],
            dynamic_axes={"input": {0: "batch_size"}, "logits": {0: "batch_size"}},
        )

        # Ensure single-file ONNX (no external .data file)
        onnx_model = onnx.load(str(onnx_path))
        onnx.save_model(onnx_model, str(onnx_path), save_as_external_data=False)

        # Remove any leftover .data file if torch created one
        data_file = Path(str(onnx_path) + ".data")
        if data_file.exists():
            data_file.unlink()

        # Verify with onnxruntime
        session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
        ort_logits = session.run(["logits"], {"input": input_np})[0]
        exp_logits = np.exp(ort_logits - np.max(ort_logits, axis=1, keepdims=True))
        ort_probs = (exp_logits / np.sum(exp_logits, axis=1, keepdims=True))[0]

        max_diff = float(np.max(np.abs(pt_probs - ort_probs)))
        pt_top = int(np.argmax(pt_probs))
        ort_top = int(np.argmax(ort_probs))

        print(f"  Size: {onnx_path.stat().st_size / (1024 * 1024):.2f} MB | Top class match: {pt_top == ort_top} | Max prob diff: {max_diff:.2e}")
        if pt_top != ort_top or max_diff > 1e-5:
            raise AssertionError(f"Parity check failed for {model_name}: max_diff={max_diff}")

        config_models.append({
            "name": model_name,
            "filename": onnx_filename,
            "size_mb": round(onnx_path.stat().st_size / (1024 * 1024), 2),
            "val_accuracy": meta["val_accuracy"],
            "parameters": meta["parameters"],
            "is_best": meta["is_best"],
        })

    config = {
        "input_size": 224,
        "color_format": "RGB",
        "square_pad": True,
        "pad_color": [255, 255, 255],
        "mean": [0.485, 0.456, 0.406],
        "std": [0.229, 0.224, 0.225],
        "confidence_threshold": 0.60,
        "classes": [c.capitalize() for c in registry.class_names],
        "models": config_models,
    }

    config_path = WEB_MODELS_DIR / "config.json"
    with open(config_path, "w", encoding="utf-8") as f:
        json.dump(config, f, indent=2)

    elapsed = time.time() - start_time
    print(f"\nAll 7 models exported and verified in {elapsed:.1f}s! Config saved to {config_path}")


if __name__ == "__main__":
    main()
