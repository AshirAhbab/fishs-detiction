import { PredictAllResponse, SingleModelResult, SpeciesInfo } from "./types";

declare global {
  interface Window {
    ort?: any;
  }
}

async function getOrt(): Promise<any> {
  if (typeof window === "undefined") {
    throw new Error("ONNX Runtime Web can only run in the browser.");
  }
  if (window.ort) return window.ort;

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load ONNX Runtime Web"));
    document.head.appendChild(script);
  });

  return window.ort;
}

const HF_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://cisomo-fish-species-classifier.hf.space"
).replace(/\/$/, "");

const CACHE_NAME = "fish-species-onnx-v1";
const CONFIDENCE_THRESHOLD = 0.6;

interface OnnxModelMeta {
  name: string;
  filename: string;
  size_mb: number;
  val_accuracy: number;
  parameters: string;
  is_best: boolean;
}

interface OnnxConfig {
  input_size: number;
  mean: [number, number, number];
  std: [number, number, number];
  confidence_threshold: number;
  classes: string[];
  models: OnnxModelMeta[];
}

const DEFAULT_SPECIES_INFO: Record<string, SpeciesInfo> = {
  bele: {
    english: "Bele (Tank Goby)",
    bengali: "বেলে মাছ",
    scientific: "Glossogobius giuris",
    habitat: "Freshwater rivers, beels, and estuaries across Bangladesh",
    features: ["Elongated cylindrical body", "Large mouth with prominent lower jaw", "Fused pelvic fins forming a disc"],
  },
  chela: {
    english: "Chela (Silver Razorbelly Minnow)",
    bengali: "চেলা মাছ",
    scientific: "Salmostoma bacaila",
    habitat: "Rivers, streams, and floodplains",
    features: ["Slender compressed silvery body", "Keeled belly", "Upward-directed mouth"],
  },
  guchi: {
    english: "Guchi (Barred Spiny Eel)",
    bengali: "গুচি বাম",
    scientific: "Macrognathus pancalus",
    habitat: "Slow-moving rivers, beels, and muddy canals",
    features: ["Eel-like elongated body", "Pointed snout", "Row of dorsal spines"],
  },
  shorputi: {
    english: "Shorputi (Olive Barb)",
    bengali: "সরপুঁটি",
    scientific: "Systomus sarana",
    habitat: "Rivers, ponds, and haors",
    features: ["Deep compressed silvery-olive body", "Two pairs of barbels", "Large cycloid scales"],
  },
};

let cachedConfig: OnnxConfig | null = null;
const sessionCache = new Map<string, any>();

async function getConfig(): Promise<OnnxConfig> {
  if (cachedConfig) return cachedConfig;
  const res = await fetch(`${HF_BASE_URL}/models/config.json`);
  if (!res.ok) {
    throw new Error(`Failed to load model config from ${HF_BASE_URL} (${res.status})`);
  }
  cachedConfig = await res.json();
  return cachedConfig!;
}

async function fetchModelBuffer(meta: OnnxModelMeta): Promise<ArrayBuffer> {
  const url = `${HF_BASE_URL}/models/${meta.filename}`;
  const cache = typeof window !== "undefined" && "caches" in window
    ? await caches.open(CACHE_NAME)
    : null;

  if (cache) {
    const cached = await cache.match(url);
    if (cached) {
      return await cached.arrayBuffer();
    }
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${meta.name} (${res.status})`);
  }
  const buffer = await res.arrayBuffer();

  if (cache) {
    await cache.put(
      url,
      new Response(buffer, { headers: { "Content-Type": "application/octet-stream" } })
    );
  }
  return buffer;
}

async function getSession(meta: OnnxModelMeta): Promise<any> {
  if (sessionCache.has(meta.name)) {
    return sessionCache.get(meta.name)!;
  }

  const ort = await getOrt();
  ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";

  const buffer = await fetchModelBuffer(meta);
  let session: any;
  try {
    session = await ort.InferenceSession.create(buffer, {
      executionProviders: ["webgpu", "wasm"],
    });
  } catch {
    session = await ort.InferenceSession.create(buffer, {
      executionProviders: ["wasm"],
    });
  }

  sessionCache.set(meta.name, session);
  return session;
}

async function preprocessFile(file: File, config: OnnxConfig): Promise<any> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const size = config.input_size || 224;
  const maxDim = Math.max(img.width, img.height);

  const padCanvas = document.createElement("canvas");
  padCanvas.width = maxDim;
  padCanvas.height = maxDim;
  const padCtx = padCanvas.getContext("2d")!;
  padCtx.fillStyle = "#ffffff";
  padCtx.fillRect(0, 0, maxDim, maxDim);
  padCtx.drawImage(
    img,
    Math.floor((maxDim - img.width) / 2),
    Math.floor((maxDim - img.height) / 2)
  );

  const resizeCanvas = document.createElement("canvas");
  resizeCanvas.width = size;
  resizeCanvas.height = size;
  const resizeCtx = resizeCanvas.getContext("2d")!;
  resizeCtx.drawImage(padCanvas, 0, 0, size, size);

  const { data } = resizeCtx.getImageData(0, 0, size, size);
  const floatData = new Float32Array(3 * size * size);
  const [meanR, meanG, meanB] = config.mean;
  const [stdR, stdG, stdB] = config.std;
  const plane = size * size;

  for (let i = 0; i < plane; i++) {
    floatData[i] = (data[i * 4] / 255 - meanR) / stdR;
    floatData[plane + i] = (data[i * 4 + 1] / 255 - meanG) / stdG;
    floatData[2 * plane + i] = (data[i * 4 + 2] / 255 - meanB) / stdB;
  }

  const ort = await getOrt();
  return new ort.Tensor("float32", floatData, [1, 3, size, size]);
}

function softmax(logits: Float32Array): number[] {
  const maxVal = Math.max(...Array.from(logits));
  const exps = Array.from(logits, (v) => Math.exp(v - maxVal));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

async function runModel(
  meta: OnnxModelMeta,
  rank: number,
  inputTensor: any,
  config: OnnxConfig
): Promise<SingleModelResult> {
  const session = await getSession(meta);
  const outputs = await session.run({ input: inputTensor });
  const probs = softmax(outputs.logits.data as Float32Array);

  const probabilities: Record<string, number> = {};
  let bestIdx = 0;
  probs.forEach((p, idx) => {
    const label = config.classes[idx];
    probabilities[label] = p;
    if (p > probs[bestIdx]) bestIdx = idx;
  });

  const predictedClass = config.classes[bestIdx];
  const confidence = probs[bestIdx];
  const isLowConfidence = confidence < (config.confidence_threshold || CONFIDENCE_THRESHOLD);

  return {
    model: meta.name,
    predicted_class: predictedClass,
    confidence,
    probabilities,
    val_accuracy: meta.val_accuracy,
    rank,
    is_best: meta.is_best,
    is_low_confidence: isLowConfidence,
    rejection_notice: isLowConfidence
      ? `Confidence (${(confidence * 100).toFixed(1)}%) is below 60% threshold.`
      : null,
    species_info: DEFAULT_SPECIES_INFO[predictedClass.toLowerCase()],
  };
}

export async function predictSingleModel(
  file: File,
  modelName: string = "ConvNeXt-Tiny"
): Promise<SingleModelResult> {
  const config = await getConfig();
  const idx = config.models.findIndex((m) => m.name === modelName);
  const meta = idx >= 0 ? config.models[idx] : config.models[0];
  const inputTensor = await preprocessFile(file, config);
  return runModel(meta, idx >= 0 ? idx + 1 : 1, inputTensor, config);
}

export async function predictAllModels(file: File): Promise<PredictAllResponse> {
  const config = await getConfig();
  const inputTensor = await preprocessFile(file, config);

  const modelResults: SingleModelResult[] = [];
  for (let i = 0; i < config.models.length; i++) {
    const res = await runModel(config.models[i], i + 1, inputTensor, config);
    modelResults.push(res);
  }

  const bestResult =
    modelResults.find((r) => r.is_best) ||
    [...modelResults].sort((a, b) => b.confidence - a.confidence)[0];

  return {
    final_prediction: {
      model: bestResult.model,
      predicted_class: bestResult.predicted_class,
      confidence: bestResult.confidence,
      val_accuracy: bestResult.val_accuracy,
      is_best: bestResult.is_best,
      is_low_confidence: bestResult.is_low_confidence,
      rejection_notice: bestResult.rejection_notice,
      species_info:
        bestResult.species_info ||
        DEFAULT_SPECIES_INFO[bestResult.predicted_class.toLowerCase()],
    },
    model_results: modelResults,
    is_low_confidence: bestResult.is_low_confidence,
    confidence_threshold: config.confidence_threshold || CONFIDENCE_THRESHOLD,
    total_models_evaluated: modelResults.length,
  };
}

export async function checkBackendHealth(): Promise<{ online: boolean; details?: any }> {
  try {
    const config = await getConfig();
    return {
      online: true,
      details: { mode: "client-side-onnx", models: config.models.length },
    };
  } catch {
    return { online: false };
  }
}
