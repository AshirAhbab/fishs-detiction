import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

// Configure Multer for memory storage (max 10 MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Supported formats: JPG, JPEG, PNG, WEBP."));
    }
  },
});

app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[Node API] ${req.method} ${req.originalUrl}`);
  next();
});

// Helper: forward request to Python AI Service
async function forwardToAiService(endpoint: string, method: string = "GET", body?: FormData) {
  const url = `${AI_SERVICE_URL}${endpoint}`;
  const response = await fetch(url, {
    method,
    body: body as any,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || `AI service responded with HTTP ${response.status}`);
  }
  return data;
}

// Routes

/**
 * Health Check
 */
app.get("/api/health", async (_req: Request, res: Response) => {
  let aiStatus: any = { status: "unreachable" };
  try {
    aiStatus = await forwardToAiService("/health");
  } catch (err: any) {
    aiStatus = { status: "offline", error: err.message };
  }

  res.json({
    node_api: {
      status: "online",
      port: PORT,
      ai_service_target: AI_SERVICE_URL,
    },
    ai_service: aiStatus,
  });
});

/**
 * List Models
 */
app.get("/api/models", async (_req: Request, res: Response) => {
  try {
    const data = await forwardToAiService("/models");
    res.json(data);
  } catch (err: any) {
    // Graceful fallback to static comparison if AI service is starting up
    res.json({
      models: [
        { name: "ConvNeXt-Tiny", rank: 1, val_accuracy: 99.38, is_best: true, is_loaded: false },
        { name: "EfficientNet-B0", rank: 2, val_accuracy: 98.45, is_best: false, is_loaded: false },
        { name: "ResNet50", rank: 3, val_accuracy: 97.83, is_best: false, is_loaded: false },
        { name: "DenseNet121", rank: 4, val_accuracy: 95.67, is_best: false, is_loaded: false },
        { name: "MobileNetV3-Small", rank: 5, val_accuracy: 95.67, is_best: false, is_loaded: false },
        { name: "ResNet18", rank: 6, val_accuracy: 95.36, is_best: false, is_loaded: false },
        { name: "ShuffleNetV2", rank: 7, val_accuracy: 91.02, is_best: false, is_loaded: false },
      ],
      notice: "Static metadata returned because AI service is currently offline.",
    });
  }
});

/**
 * Species Info
 */
app.get("/api/species-info", async (_req: Request, res: Response) => {
  try {
    const data = await forwardToAiService("/species-info");
    res.json(data);
  } catch (err: any) {
    res.status(503).json({
      error: "Unable to retrieve species info from AI service.",
      details: err.message,
    });
  }
});

/**
 * Single Model Predict
 */
app.post("/api/predict", upload.single("image"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided." });
    }

    const modelName = (req.body.model as string) || "ConvNeXt-Tiny";
    const formData = new FormData();
    const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
    formData.append("file", blob, req.file.originalname);
    formData.append("model", modelName);

    const result = await forwardToAiService("/predict", "POST", formData);
    return res.json(result);
  } catch (err: any) {
    console.error("Predict error:", err.message);
    return res.status(502).json({
      error: "AI inference failed. Please check that Python AI Service is running.",
      details: err.message,
    });
  }
});

/**
 * Predict with All 7 Models
 */
app.post("/api/predict-all", upload.single("image"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image file provided." });
    }

    const formData = new FormData();
    const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
    formData.append("file", blob, req.file.originalname);

    const result = await forwardToAiService("/predict-all", "POST", formData);
    return res.json(result);
  } catch (err: any) {
    console.error("Predict-all error:", err.message);
    return res.status(502).json({
      error: "AI inference across all models failed. Verify Python AI Service status.",
      details: err.message,
    });
  }
});

// Error handling middleware
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Internal Server Error:", err.message);
  res.status(500).json({
    error: err.message || "An unexpected error occurred in the Node API.",
  });
});

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🐟 Fish Species Classifier — Node.js API Gateway`);
  console.log(`🚀 Server listening on port ${PORT}`);
  console.log(`🔗 Targeting Python AI Service at ${AI_SERVICE_URL}`);
  console.log(`====================================================`);
});
