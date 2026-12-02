"""
Model Loader and Registry Module
Initializes all 7 PyTorch neural architectures and loads trained checkpoints once at startup.
Supports CPU and automatic CUDA GPU acceleration.
"""

import os
import json
import logging
from pathlib import Path
from typing import Dict, Any, Tuple, Optional

logger = logging.getLogger("fish_classifier.model_loader")

try:
    import torch
    import torch.nn as nn
    from torchvision import models
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False
    logger.warning("PyTorch / torchvision not installed in current python environment.")

# Standard research validation accuracies (informational comparison)
RESEARCH_VALIDATION_ACCURACIES: Dict[str, Dict[str, Any]] = {
    "ConvNeXt-Tiny": {
        "val_accuracy": 99.38,
        "rank": 1,
        "is_best": True,
        "filename": "convnext_tiny_fish_species_model.pth",
        "parameters": "28.6M",
        "description": "Modern ConvNet architecture with 7x7 depthwise convolutions and inverted bottleneck design."
    },
    "EfficientNet-B0": {
        "val_accuracy": 98.45,
        "rank": 2,
        "is_best": False,
        "filename": "efficientnet_b0_fish_species_model.pth",
        "parameters": "5.3M",
        "description": "Compound-scaled lightweight architecture balancing depth, width, and resolution."
    },
    "ResNet50": {
        "val_accuracy": 97.83,
        "rank": 3,
        "is_best": False,
        "filename": "resnet50_fish_species_model.pth",
        "parameters": "25.6M",
        "description": "50-layer deep residual network with bottleneck residual building blocks."
    },
    "DenseNet121": {
        "val_accuracy": 95.67,
        "rank": 4,
        "is_best": False,
        "filename": "densenet121_fish_species_model.pth",
        "parameters": "8.0M",
        "description": "Densely connected convolutional network connecting each layer to every subsequent layer."
    },
    "MobileNetV3-Small": {
        "val_accuracy": 95.67,
        "rank": 5,
        "is_best": False,
        "filename": "mobilenet_v3_small_fish_species_model.pth",
        "parameters": "2.5M",
        "description": "Hardware-aware neural architecture search model with Squeeze-and-Excitation attention."
    },
    "ResNet18": {
        "val_accuracy": 95.36,
        "rank": 6,
        "is_best": False,
        "filename": "resnet18_fish_species_model.pth",
        "parameters": "11.7M",
        "description": "Classic 18-layer residual network with skip connections for efficient gradient flow."
    },
    "ShuffleNetV2": {
        "val_accuracy": 91.02,
        "rank": 7,
        "is_best": False,
        "filename": "shufflenet_v2_fish_species_model.pth",
        "parameters": "2.3M",
        "description": "Extremely lightweight network employing channel split and channel shuffle operations."
    }
}

class ModelRegistry:
    def __init__(self, models_dir: Path, class_names_path: Path):
        self.models_dir = Path(models_dir)
        self.class_names_path = Path(class_names_path)
        self.class_names = self._load_class_names()
        self.device = self._get_device()
        self.loaded_models: Dict[str, Any] = {}
        self.load_errors: Dict[str, str] = {}

    def _get_device(self):
        if not TORCH_AVAILABLE:
            return "cpu"
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info(f"Using inference device: {device}")
        return device

    def _load_class_names(self):
        if self.class_names_path.exists():
            with open(self.class_names_path, "r", encoding="utf-8") as f:
                classes = json.load(f)
                return [c.lower() for c in classes]
        # Default 4 classes
        return ["bele", "chela", "guchi", "shorputi"]

    def _build_architecture(self, model_name: str, state_dict: Optional[dict] = None) -> Any:
        """
        Reconstructs the PyTorch model architecture matching the trained weights.
        """
        num_classes = len(self.class_names)

        if model_name == "MobileNetV3-Small":
            model = models.mobilenet_v3_small(weights=None)
            in_features = model.classifier[3].in_features
            model.classifier[3] = nn.Sequential(
                nn.Dropout(p=0.5),
                nn.Linear(in_features, num_classes)
            )
            return model

        elif model_name == "ResNet18":
            model = models.resnet18(weights=None)
            in_features = model.fc.in_features
            model.fc = nn.Sequential(
                nn.Dropout(p=0.5),
                nn.Linear(in_features, num_classes)
            )
            return model

        elif model_name == "ResNet50":
            model = models.resnet50(weights=None)
            in_features = model.fc.in_features
            model.fc = nn.Sequential(
                nn.Dropout(p=0.5),
                nn.Linear(in_features, num_classes)
            )
            return model

        elif model_name == "EfficientNet-B0":
            model = models.efficientnet_b0(weights=None)
            in_features = model.classifier[1].in_features
            model.classifier[1] = nn.Sequential(
                nn.Dropout(p=0.5),
                nn.Linear(in_features, num_classes)
            )
            return model

        elif model_name == "DenseNet121":
            model = models.densenet121(weights=None)
            in_features = model.classifier.in_features
            model.classifier = nn.Sequential(
                nn.Dropout(p=0.5),
                nn.Linear(in_features, num_classes)
            )
            return model

        elif model_name == "ShuffleNetV2":
            model = models.shufflenet_v2_x1_0(weights=None)
            in_features = model.fc.in_features
            model.fc = nn.Sequential(
                nn.Dropout(p=0.5),
                nn.Linear(in_features, num_classes)
            )
            return model

        elif model_name == "ConvNeXt-Tiny":
            model = models.convnext_tiny(weights=None)
            in_features = model.classifier[2].in_features
            
            # Check state dict to see if classifier[2] was wrapped in Sequential or direct Linear
            has_sequential_head = False
            if state_dict is not None:
                has_sequential_head = any("classifier.2.1.weight" in k for k in state_dict.keys())
            
            if has_sequential_head:
                model.classifier[2] = nn.Sequential(
                    nn.Dropout(p=0.5),
                    nn.Linear(in_features, num_classes)
                )
            else:
                model.classifier[2] = nn.Linear(in_features, num_classes)
            return model

        else:
            raise ValueError(f"Unknown architecture: {model_name}")

    def load_all_models(self) -> Dict[str, Any]:
        """
        Loads all 7 models from disk into memory.
        """
        if not TORCH_AVAILABLE:
            logger.error("Cannot load models because PyTorch is not available.")
            return {}

        for model_name, meta in RESEARCH_VALIDATION_ACCURACIES.items():
            filename = meta["filename"]
            model_path = self.models_dir / filename

            # Also check alternative filenames if user had fish_species_model.pth
            if not model_path.exists():
                alt_name = "fish_species_model.pth" if "mobilenet" in filename.lower() else filename
                if (self.models_dir / alt_name).exists():
                    model_path = self.models_dir / alt_name

            if not model_path.exists():
                msg = f"Model checkpoint not found at {model_path}"
                logger.warning(msg)
                self.load_errors[model_name] = msg
                continue

            try:
                checkpoint = torch.load(model_path, map_location=self.device, weights_only=False)
                state_dict = checkpoint["model_state_dict"] if (isinstance(checkpoint, dict) and "model_state_dict" in checkpoint) else checkpoint

                model = self._build_architecture(model_name, state_dict=state_dict)
                model.load_state_dict(state_dict, strict=True)
                model.to(self.device)
                model.eval()

                self.loaded_models[model_name] = model
                logger.info(f"Successfully loaded {model_name} from {model_path.name}")
            except Exception as e:
                err_msg = f"Failed to load {model_name}: {str(e)}"
                logger.error(err_msg, exc_info=True)
                self.load_errors[model_name] = err_msg

        logger.info(f"Loaded {len(self.loaded_models)}/{len(RESEARCH_VALIDATION_ACCURACIES)} models.")
        return self.loaded_models

    def get_model(self, model_name: str):
        return self.loaded_models.get(model_name)
