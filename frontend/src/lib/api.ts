import { PredictAllResponse, SingleModelResult } from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function predictAllModels(file: File): Promise<PredictAllResponse> {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/api/predict-all`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.detail || `Server returned error (${response.status})`);
  }

  return data;
}

export async function predictSingleModel(
  file: File,
  modelName: string = "ConvNeXt-Tiny"
): Promise<SingleModelResult> {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("model", modelName);

  const response = await fetch(`${API_BASE_URL}/api/predict`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.detail || `Server returned error (${response.status})`);
  }

  return data;
}

export async function checkBackendHealth(): Promise<{ online: boolean; details?: any }> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`, { method: "GET" });
    if (!res.ok) return { online: false };
    const data = await res.json();
    return { online: true, details: data };
  } catch {
    return { online: false };
  }
}
