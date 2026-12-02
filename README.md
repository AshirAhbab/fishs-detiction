# Fish Species Classifier — Deep Learning Based Bengali Freshwater Fish Recognition

An academic, self-hosted AI demonstration system developed for final-year thesis evaluation. The application performs real-time classification of indigenous Bangladeshi freshwater fish species without retraining any models. It reconstructs and evaluates seven PyTorch deep learning architectures, identifies species taxonomy and biological characteristics, and enforces a confidence-based threshold for unknown/out-of-distribution fish rejection.

---

## 1. System Architecture

The application adopts a modular 3-tier local microservice architecture:

```mermaid
flowchart LR
    User[User / Presentation] -->|Web UI| FE[Next.js 14 Frontend\nPort 3000]
    FE -->|HTTP / FormData| NodeAPI[Node.js API Gateway\nPort 5000]
    NodeAPI -->|Forward / Validate| PythonAI[Python FastAPI AI Service\nPort 8000]
    PythonAI -->|Inference| Models[(7 PyTorch .pth Models)]
```

- **Frontend (`/frontend`)**: Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide icons. Implements a responsive, academic one-page dashboard strictly mirroring the thesis specification.
- **Node.js API (`/node-api`)**: Express & TypeScript gateway handling image payload buffering, request validation, and proxying.
- **Python AI Service (`/ai-service`)**: FastAPI, PyTorch, torchvision, and Pillow. Reconstructs identical model backbones, runs aspect-ratio preserving letterbox preprocessing, and executes inference on CPU or CUDA GPU.

---

## 2. Supported Fish Species

The classifier is trained on four indigenous Bangladeshi freshwater fish classes (`class_names.json`):

| Species | Bengali Name | Scientific Name | Habitat | Key Visual Identification |
|---|---|---|---|---|
| **Bele** | বেলে মাছ | *Glossogobius giuris* (Tank Goby) | Rivers, canals, estuaries, and beels | Cylindrical body, depressed/flat head, large mouth, mottled brownish spots |
| **Chela** | চেলা মাছ | *Salmophasia phulo* / *Chela cachius* | Surface waters of ponds and streams | Compressed silvery body, razor-sharp ventral keel, upturned mouth |
| **Guchi** | গুচি বাইম | *Macrognathus pancalus* (Striped Spiny Eel) | Muddy bottoms and flooded paddy fields | Slender eel-like body, pointed fleshy snout, row of dorsal spines |
| **Shorputi** | সরপুঁটি | *Puntius sophore* (Pool Barb / Olive Barb) | Rivers, beels, floodplains, and ponds | Deep rhomboid body, shiny silvery scales, pale orange/yellowish fins |

---

## 3. Evaluated Model Benchmarks

Seven deep learning architectures are integrated and benchmarked based on research validation accuracy. **ConvNeXt-Tiny** is established as the primary benchmark model:

| Rank | Model Architecture | Validation Accuracy | Parameters | Role in Application |
|:---:|---|:---:|:---:|---|
| **1** | **ConvNeXt-Tiny** | **99.38%** | 28.6M | **Best Performing Model (Primary)** |
| 2 | EfficientNet-B0 | 98.45% | 5.3M | Research Comparison |
| 3 | ResNet50 | 97.83% | 25.6M | Research Comparison |
| 4 | DenseNet121 | 95.67% | 8.0M | Research Comparison |
| 5 | MobileNetV3-Small | 95.67% | 2.5M | Research Comparison (Frozen Backbone) |
| 6 | ResNet18 | 95.36% | 11.7M | Research Comparison |
| 7 | ShuffleNetV2 | 91.02% | 2.3M | Research Comparison |

---

## 4. Preprocessing Pipeline

To eliminate aspect-ratio distortion during inference, images are processed with the identical training pipeline:

1. **Letterbox Padding (`SquarePad`)**: The image is padded into a 1:1 square aspect ratio using white fill `(255, 255, 255)` along the shorter axis.
2. **Resize**: Rescaled to 224 × 224 pixels.
3. **Tensor Normalization**: Converted to float32 tensor and normalized with ImageNet statistics:
   $$\mu = [0.485, 0.456, 0.406], \quad \sigma = [0.229, 0.224, 0.225]$$

---

## 5. Confidence-Based Unknown Species Rejection

When evaluating non-target or out-of-distribution fish (such as Tilapia, Rui, or Pangas), the primary model outputs low confidence across all 4 target classes:

- **Threshold**: **60.0% (0.60)**
- **Behavior**: If $\max(P(\text{class})) < 0.60$, the system displays:
  > **Low Confidence — Possible Unknown Fish**
  >
  > *Confidence-Based Unknown Species Rejection*
- **Thesis Note**: This mechanism operates strictly as a calibrated decision confidence threshold, not as an empirical out-of-distribution (OOD) statistical detector.

---

## 6. Directory Structure

```text
fish-species-classifier/
├── ai-service/
│   ├── models/                               # PyTorch checkpoint weights (.pth)
│   │   ├── convnext_tiny_fish_species_model.pth
│   │   ├── densenet121_fish_species_model.pth
│   │   ├── efficientnet_b0_fish_species_model.pth
│   │   ├── mobilenet_v3_small_fish_species_model.pth
│   │   ├── resnet18_fish_species_model.pth
│   │   ├── resnet50_fish_species_model.pth
│   │   └── shufflenet_v2_fish_species_model.pth
│   ├── class_names.json                      # Target class mapping
│   ├── species_info.json                     # Bengali, scientific, habitat, features
│   ├── preprocessing.py                      # SquarePad and inference normalization
│   ├── model_loader.py                       # Torchvision architecture reconstruction
│   ├── main.py                               # FastAPI application endpoints
│   ├── requirements.txt                      # Python dependencies
│   └── .env.example                          # Port and host configuration
│
├── node-api/
│   ├── src/
│   │   └── server.ts                         # Express gateway & upload buffering
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── app/                              # Next.js App Router (layout & page)
│   │   ├── components/                       # Header, UploadCard, FishInfoCard, etc.
│   │   └── lib/                              # API client and metadata types
│   ├── public/
│   │   ├── images/species/                   # Visual fish thumbnails
│   │   └── samples/                          # Quick demonstration test images
│   ├── package.json
│   └── tailwind.config.js
│
├── start-all.bat                             # One-click Windows starter
├── start-all.sh                              # One-click Linux/macOS starter
└── README.md
```

---

## 7. Local Setup and Installation

### Prerequisites
- Python 3.10+ (with pip)
- Node.js 18+ and npm

### Step 1: Start Python AI Service
```bash
cd ai-service
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
*Health verification:* Open `http://localhost:8000/health` in your browser.

### Step 2: Start Node.js API Gateway
```bash
cd node-api
npm install
npm run dev
```
*Gateway running at:* `http://localhost:5000`

### Step 3: Start Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
*Web Dashboard running at:* `http://localhost:3000`

---

## 8. Windows One-Click Execution

For convenient presentation and defense demonstrations, double-click:
```bash
start-all.bat
```
This automatically launches all three microservices in their own titled terminal windows and opens `http://localhost:3000`.

---

## 9. API Endpoints Reference

### Python AI Service (`http://localhost:8000`)
- `GET /health`: Model status, CUDA acceleration info, loaded architecture count.
- `GET /models`: Returns the 7 research architectures, parameter counts, and validation accuracies.
- `GET /species-info`: Returns full scientific taxonomy and visual identification points.
- `POST /predict`: Multipart form-data (`file`, optional `model`). Returns prediction and confidence for the specified model.
- `POST /predict-all`: Multipart form-data (`file`). Evaluates the fish photo across all 7 models simultaneously.

### Node API Gateway (`http://localhost:5000`)
- `GET /api/health`
- `GET /api/models`
- `GET /api/species-info`
- `POST /api/predict`
- `POST /api/predict-all`

---

## 10. Thesis Defense Demonstration Flow

1. Open `http://localhost:3000` on the presentation screen.
2. **Demonstrate Upload**: Drag and drop a fish image (or click one of the quick test sample buttons: *Bele*, *Chela*, *Guchi*, or *Shorputi*).
3. **Execute Inference**: Click **Run All Models**.
4. **Present Results**:
   - Highlight **ConvNeXt-Tiny** as the best-performing model (99.38% validation accuracy).
   - Review predicted species name, Bengali script, scientific binomial, and confidence score.
   - Examine the biological identification card (habitat in Bangladesh waters, visual markers).
   - Present the multi-model comparison table displaying individual inference predictions across ResNet, EfficientNet, DenseNet, MobileNet, and ShuffleNet.
5. **Demonstrate Unknown Rejection**: Upload a non-target fish image (or an unrelated object); show how the system detects confidence below 60% and activates the **Confidence-Based Unknown Species Rejection** guardrail.
6. Click **Reset** to return to clean state for the next image.
