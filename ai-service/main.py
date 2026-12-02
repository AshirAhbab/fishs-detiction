"""
Fish Species Classifier — FastAPI AI Service
Deep Learning Based Bengali Freshwater Fish Recognition
Local AI Inference Service serving 7 PyTorch models.
"""

import os
import json
import logging
from pathlib import Path
from typing import Optional, Dict, Any, List
from contextlib import asynccontextmanager

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from preprocessing import preprocess_image
from model_loader import ModelRegistry, RESEARCH_VALIDATION_ACCURACIES, TORCH_AVAILABLE

if TORCH_AVAILABLE:
    import torch

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("fish_classifier_api")

# Paths
BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
CLASS_NAMES_PATH = BASE_DIR / "class_names.json"
SPECIES_INFO_PATH = BASE_DIR / "species_info.json"

# Confidence threshold for unknown species rejection (60.0% -> 0.60)
CONFIDENCE_THRESHOLD = 0.60
MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

# Initialize Registry
registry = ModelRegistry(MODELS_DIR, CLASS_NAMES_PATH)

# Load species metadata
species_info_data: Dict[str, Any] = {}
if SPECIES_INFO_PATH.exists():
    with open(SPECIES_INFO_PATH, "r", encoding="utf-8") as f:
        species_info_data = json.load(f)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load all models once into memory
    logger.info("Initializing Fish Species Classifier AI Service...")
    logger.info(f"Models Directory: {MODELS_DIR}")
    if TORCH_AVAILABLE:
        registry.load_all_models()
    else:
        logger.warning("Torch is not installed. AI Service is running in standby mode.")
    yield
    # Shutdown
    logger.info("Shutting down AI Service...")


app = FastAPI(
    title="Fish Species Classifier AI Service",
    description="Local PyTorch inference API for Bengali Freshwater Fish Recognition (Bele, Chela, Guchi, Shorputi).",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_species_details(predicted_class: str) -> Dict[str, Any]:
    """Retrieves full biological & visual features for a predicted species."""
    key = predicted_class.lower()
    return species_info_data.get(key, {
        "english": predicted_class.capitalize(),
        "bengali": "অজানা প্রজাতি",
        "scientific": "Unknown species",
        "habitat": "Not available",
        "features": ["No visual feature details available."],
        "key_features_summary": "Details not available."
    })


def run_single_inference(model_name: str, tensor: Any) -> Dict[str, Any]:
    """Runs a preprocessed tensor through a specific loaded model."""
    model = registry.get_model(model_name)
    if model is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model '{model_name}' is not loaded. {registry.load_errors.get(model_name, '')}"
        )

    with torch.no_grad():
        outputs = model(tensor.to(registry.device))
        probs = torch.softmax(outputs[0], dim=0)

    classes = registry.class_names
    probabilities = {
        classes[i]: round(float(probs[i]), 4)
        for i in range(len(classes))
    }

    # Find highest probability
    top_class = max(probabilities, key=probabilities.get)
    confidence = probabilities[top_class]

    is_low_confidence = confidence < CONFIDENCE_THRESHOLD
    meta = RESEARCH_VALIDATION_ACCURACIES.get(model_name, {})

    return {
        "model": model_name,
        "predicted_class": top_class,
        "confidence": confidence,
        "probabilities": probabilities,
        "val_accuracy": meta.get("val_accuracy", 0.0),
        "rank": meta.get("rank", 99),
        "is_best": meta.get("is_best", False),
        "is_low_confidence": is_low_confidence,
        "rejection_notice": "Confidence-Based Unknown Species Rejection" if is_low_confidence else None
    }


@app.get("/health", summary="Health and System Status")
async def health_check():
    loaded_names = list(registry.loaded_models.keys())
    device_str = str(registry.device)
    cuda_available = torch.cuda.is_available() if TORCH_AVAILABLE else False
    device_name = torch.cuda.get_device_name(0) if cuda_available else "CPU Execution"

    return {
        "status": "online",
        "framework": "PyTorch + FastAPI",
        "torch_available": TORCH_AVAILABLE,
        "device": device_str,
        "cuda_available": cuda_available,
        "hardware_accelerator": device_name,
        "loaded_models_count": len(loaded_names),
        "loaded_models": loaded_names,
        "classes": registry.class_names,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
        "load_errors": registry.load_errors
    }


@app.get("/models", summary="List All 7 Research Models & Validation Accuracies")
async def list_models():
    results = []
    for name, meta in sorted(RESEARCH_VALIDATION_ACCURACIES.items(), key=lambda x: x[1]["rank"]):
        results.append({
            "name": name,
            "rank": meta["rank"],
            "val_accuracy": meta["val_accuracy"],
            "is_best": meta["is_best"],
            "parameters": meta["parameters"],
            "description": meta["description"],
            "is_loaded": name in registry.loaded_models
        })
    return {"models": results}


@app.get("/species-info", summary="Supported Fish Species Details")
async def get_all_species_info():
    return {
        "classes": registry.class_names,
        "species": species_info_data
    }


async def validate_upload(file: UploadFile) -> bytes:
    """Validates file presence, mime type, and size."""
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No fish image file provided.")

    valid_extensions = (".jpg", ".jpeg", ".png", ".webp")
    ext = Path(file.filename).suffix.lower()
    if ext not in valid_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Supported formats: JPG, JPEG, PNG, WEBP."
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    if len(content) > MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Image size exceeds 10 MB limit ({len(content) / (1024*1024):.2f} MB)."
        )

    return content


@app.post("/predict", summary="Inference with a Single Model")
async def predict_single(
    file: UploadFile = File(...),
    model: str = Form("ConvNeXt-Tiny")
):
    if not TORCH_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="PyTorch is not available. Please install dependencies in requirements.txt."
        )

    content = await validate_upload(file)

    try:
        tensor = preprocess_image(content)
    except Exception as e:
        logger.error(f"Image preprocessing failed: {e}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Image preprocessing failed: {str(e)}")

    if model not in registry.loaded_models:
        # Fallback to ConvNeXt-Tiny if requested model is unavailable
        if "ConvNeXt-Tiny" in registry.loaded_models:
            model = "ConvNeXt-Tiny"
        elif registry.loaded_models:
            model = list(registry.loaded_models.keys())[0]
        else:
            raise HTTPException(status_code=503, detail="No models are currently loaded in memory.")

    result = run_single_inference(model, tensor)
    result["species_info"] = get_species_details(result["predicted_class"])
    return result


@app.post("/predict-all", summary="Run Uploaded Image Through All 7 Models")
async def predict_all(file: UploadFile = File(...)):
    if not TORCH_AVAILABLE:
        raise HTTPException(
            status_code=503,
            detail="PyTorch is not available. Please install dependencies in requirements.txt."
        )

    content = await validate_upload(file)

    try:
        tensor = preprocess_image(content)
    except Exception as e:
        logger.error(f"Image preprocessing failed: {e}", exc_info=True)
        raise HTTPException(status_code=400, detail=f"Image preprocessing failed: {str(e)}")

    if not registry.loaded_models:
        raise HTTPException(status_code=503, detail="No models are currently loaded in memory.")

    all_results: List[Dict[str, Any]] = []

    # Sort models by research validation accuracy rank (ConvNeXt-Tiny first)
    sorted_model_names = sorted(
        RESEARCH_VALIDATION_ACCURACIES.keys(),
        key=lambda m: RESEARCH_VALIDATION_ACCURACIES[m]["rank"]
    )

    for model_name in sorted_model_names:
        if model_name in registry.loaded_models:
            try:
                res = run_single_inference(model_name, tensor)
                all_results.append(res)
            except Exception as e:
                logger.error(f"Inference error on {model_name}: {e}")
                all_results.append({
                    "model": model_name,
                    "predicted_class": "error",
                    "confidence": 0.0,
                    "probabilities": {},
                    "val_accuracy": RESEARCH_VALIDATION_ACCURACIES[model_name]["val_accuracy"],
                    "rank": RESEARCH_VALIDATION_ACCURACIES[model_name]["rank"],
                    "is_best": RESEARCH_VALIDATION_ACCURACIES[model_name]["is_best"],
                    "is_low_confidence": True,
                    "error": str(e)
                })

    # ConvNeXt-Tiny is designated primary best-performing model
    primary_result = next((r for r in all_results if r["model"] == "ConvNeXt-Tiny" and "error" not in r), None)
    if not primary_result and all_results:
        primary_result = all_results[0]

    predicted_class = primary_result["predicted_class"] if primary_result else "unknown"
    is_low_confidence = primary_result["is_low_confidence"] if primary_result else True

    return {
        "final_prediction": {
            "model": primary_result["model"] if primary_result else "ConvNeXt-Tiny",
            "predicted_class": predicted_class,
            "confidence": primary_result["confidence"] if primary_result else 0.0,
            "val_accuracy": primary_result["val_accuracy"] if primary_result else 99.38,
            "is_best": True,
            "is_low_confidence": is_low_confidence,
            "rejection_notice": (
                "Confidence-Based Unknown Species Rejection: Prediction confidence is below 60%. "
                "This indicates a possible out-of-distribution or unknown fish species."
            ) if is_low_confidence else None,
            "species_info": get_species_details(predicted_class) if not is_low_confidence else {
                "english": "Unknown Fish Species",
                "bengali": "অজানা প্রজাতির মাছ",
                "scientific": "Out-of-Distribution / Unidentified",
                "habitat": "Unknown or wild non-target waters",
                "features": [
                    "Fish image confidence did not reach the 60% decision threshold.",
                    f"Closest visual resemblance: {predicted_class.capitalize()} ({primary_result['confidence']*100:.1f}%)" if primary_result else "Inconclusive.",
                    "The model rejected classification to prevent false positives."
                ],
                "key_features_summary": "Low confidence detection. Confidence-based unknown rejection activated."
            }
        },
        "model_results": all_results,
        "is_low_confidence": is_low_confidence,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
        "total_models_evaluated": len(all_results)
    }
