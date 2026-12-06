"""
Fish Species Classifier — Hugging Face Gradio Space (ZeroGPU Optimized)
Deep Learning Based Bengali Freshwater Fish Recognition
Serves 7 PyTorch models: ConvNeXt-Tiny, EfficientNet-B0, ResNet50,
DenseNet121, MobileNetV3-Small, ResNet18, and ShuffleNetV2.
"""

import json
import logging
from pathlib import Path
from typing import Dict, Any, Tuple

import gradio as gr
import torch
from PIL import Image

try:
    import spaces
except ImportError:
    # Local fallback when running outside Hugging Face ZeroGPU
    class _SpacesFallback:
        @staticmethod
        def GPU(duration: int = 10):
            def decorator(fn):
                return fn
            return decorator
    spaces = _SpacesFallback()

from model_loader import ModelRegistry, RESEARCH_VALIDATION_ACCURACIES
from preprocessing import preprocess_image

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("fish_classifier_gradio")

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
CLASS_NAMES_PATH = BASE_DIR / "class_names.json"
SPECIES_INFO_PATH = BASE_DIR / "species_info.json"

CONFIDENCE_THRESHOLD = 0.60

# Load species metadata if available
species_info: Dict[str, Any] = {}
if SPECIES_INFO_PATH.exists():
    with open(SPECIES_INFO_PATH, "r", encoding="utf-8") as f:
        species_info = json.load(f)

# Load all 7 models ONCE globally on CPU (no CUDA calls outside @spaces.GPU)
registry = ModelRegistry(MODELS_DIR, CLASS_NAMES_PATH)
registry.device = torch.device("cpu")
registry.load_all_models()

MODEL_NAMES = list(RESEARCH_VALIDATION_ACCURACIES.keys())
DISPLAY_CLASSES = [c.capitalize() for c in registry.class_names]


@spaces.GPU(duration=10)
def predict_fish(
    image: Image.Image,
    mode: str,
    selected_model: str,
) -> Tuple[Dict[str, float], str]:
    """
    Runs inference on ZeroGPU (or CPU locally) without reloading weights.
    """
    if image is None:
        return {}, "Please upload, paste, or capture a fish image."

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    input_tensor = preprocess_image(image).to(device)

    models_to_run = MODEL_NAMES if mode == "All 7 Models (Ensemble)" else [selected_model]

    all_probs = []
    rows = []

    with torch.no_grad():
        for name in models_to_run:
            model = registry.loaded_models.get(name)
            if model is None:
                rows.append(f"| {name} | Error (not loaded) | - |")
                continue

            model.to(device)
            logits = model(input_tensor)
            probs = torch.softmax(logits, dim=1)[0].detach().cpu()
            all_probs.append(probs)

            top_idx = int(torch.argmax(probs).item())
            top_conf = float(probs[top_idx].item()) * 100
            top_label = DISPLAY_CLASSES[top_idx]
            rows.append(f"| {name} | **{top_label}** | {top_conf:.2f}% |")

    if not all_probs:
        return {}, "No models were able to run inference."

    # Probability-averaged ensemble (or single model)
    avg_probs = torch.stack(all_probs, dim=0).mean(dim=0)
    label_confidences = {
        DISPLAY_CLASSES[i]: float(avg_probs[i].item())
        for i in range(len(DISPLAY_CLASSES))
    }

    best_idx = int(torch.argmax(avg_probs).item())
    best_species = DISPLAY_CLASSES[best_idx]
    best_conf = float(avg_probs[best_idx].item())

    status_note = (
        f"**Predicted Species:** {best_species} ({best_conf * 100:.2f}%)"
        if best_conf >= CONFIDENCE_THRESHOLD
        else f"**Uncertain / Unknown** (Top match: {best_species} at {best_conf * 100:.2f}%, below 60% threshold)"
    )

    table_header = "| Model | Top Prediction | Confidence |\n|---|---|---|\n"
    breakdown = f"{status_note}\n\n{table_header}" + "\n".join(rows)

    return label_confidences, breakdown


with gr.Blocks(title="Bengali Freshwater Fish Species Classifier") as demo:
    gr.Markdown(
        """
        # Bengali Freshwater Fish Species Classifier
        Classify **Bele**, **Chela**, **Guchi**, and **Shorputi** using 7 PyTorch deep learning models.
        """
    )

    with gr.Row():
        with gr.Column(scale=1):
            image_input = gr.Image(
                type="pil",
                label="Upload Fish Image",
                sources=["upload", "webcam", "clipboard"],
            )
            mode_radio = gr.Radio(
                choices=["All 7 Models (Ensemble)", "Single Model"],
                value="All 7 Models (Ensemble)",
                label="Inference Mode",
            )
            model_dropdown = gr.Dropdown(
                choices=MODEL_NAMES,
                value="ConvNeXt-Tiny",
                label="Select Model (for Single Model mode)",
                visible=False,
            )
            predict_btn = gr.Button("Classify Fish", variant="primary")

        with gr.Column(scale=1):
            label_output = gr.Label(num_top_classes=4, label="Species Confidence")
            breakdown_output = gr.Markdown(label="Model Breakdown")

    mode_radio.change(
        fn=lambda m: gr.update(visible=(m == "Single Model")),
        inputs=mode_radio,
        outputs=model_dropdown,
    )

    predict_btn.click(
        fn=predict_fish,
        inputs=[image_input, mode_radio, model_dropdown],
        outputs=[label_output, breakdown_output],
    )


if __name__ == "__main__":
    demo.launch()
