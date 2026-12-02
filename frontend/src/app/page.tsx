"use client";

import React, { useState, useEffect } from "react";
import { Header } from "../components/Header";
import { UploadCard } from "../components/UploadCard";
import { FishInfoCard } from "../components/FishInfoCard";
import { PredictionCard } from "../components/PredictionCard";
import { ModelComparisonCard } from "../components/ModelComparisonCard";
import { FinalPrediction, ModelComparisonItem, SingleModelResult } from "../lib/types";
import { predictAllModels, predictSingleModel, checkBackendHealth } from "../lib/api";
import { RESEARCH_MODELS, SPECIES_METADATA } from "../lib/speciesData";
import { AlertCircle, WifiOff } from "lucide-react";

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [testingModelName, setTestingModelName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Model comparison items containing both static benchmark and live inference outputs
  const [modelsData, setModelsData] = useState<ModelComparisonItem[]>(() =>
    RESEARCH_MODELS.map((m) => ({ ...m }))
  );

  const [activeDisplayModel, setActiveDisplayModel] = useState<string | null>(null);
  const [finalPrediction, setFinalPrediction] = useState<FinalPrediction | null>(null);
  const [isLowConfidence, setIsLowConfidence] = useState(false);
  const [isHighestConfidence, setIsHighestConfidence] = useState(true);

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  // Check backend health on initial mount
  useEffect(() => {
    async function checkHealth() {
      const health = await checkBackendHealth();
      setBackendOnline(health.online);
    }
    checkHealth();
  }, []);

  const clearModelOutputs = () => {
    setModelsData(RESEARCH_MODELS.map((m) => ({ ...m })));
    setFinalPrediction(null);
    setActiveDisplayModel(null);
    setIsLowConfidence(false);
  };

  const handleFileSelect = (file: File) => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setErrorMessage(null);
    clearModelOutputs();
  };

  const handleRemoveImage = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setErrorMessage(null);
    clearModelOutputs();
  };

  const handleReset = () => {
    handleRemoveImage();
  };

  const handleSampleSelect = async (speciesKey: string) => {
    setErrorMessage(null);
    try {
      const samplePath = `/images/species/${speciesKey.toLowerCase()}.jpg`;
      const response = await fetch(samplePath);
      if (!response.ok) {
        throw new Error(`Sample image for ${speciesKey} not found.`);
      }

      const blob = await response.blob();
      const file = new File([blob], `${speciesKey}_sample.jpg`, { type: "image/jpeg" });
      handleFileSelect(file);
    } catch (err: any) {
      setErrorMessage(`Failed to load sample image: ${err.message}`);
    }
  };

  // Helper to format a model result into FinalPrediction state
  const formatAsFinalPrediction = (res: SingleModelResult): FinalPrediction => {
    const englishName =
      res.predicted_class.charAt(0).toUpperCase() + res.predicted_class.slice(1);
    const speciesInfo =
      res.species_info ||
      SPECIES_METADATA[res.predicted_class.toLowerCase()] || {
        english: englishName,
        bengali: "মাছ",
        scientific: "Bengali freshwater fish",
        habitat: "Freshwater water bodies of Bangladesh",
        features: ["Morphological features match model prediction."],
      };

    return {
      model: res.model,
      predicted_class: res.predicted_class,
      confidence: res.confidence,
      val_accuracy: res.val_accuracy,
      is_best: res.is_best,
      is_low_confidence: res.is_low_confidence,
      rejection_notice: res.rejection_notice,
      species_info: speciesInfo,
    };
  };

  // Test a single individual model
  const handleTestSingle = async (modelName: string) => {
    if (!selectedFile) {
      setErrorMessage("Please select or upload a fish image first.");
      return;
    }

    setTestingModelName(modelName);
    setErrorMessage(null);

    try {
      const result = await predictSingleModel(selectedFile, modelName);

      // Update the specific model's row in modelsData
      setModelsData((prev) =>
        prev.map((m) =>
          m.model === modelName
            ? {
                ...m,
                predicted_class: result.predicted_class,
                confidence: result.confidence,
                probabilities: result.probabilities,
                is_low_confidence: result.is_low_confidence,
                rejection_notice: result.rejection_notice,
                species_info: result.species_info,
                error: undefined,
              }
            : m
        )
      );

      // Update top prediction card with this model's result
      setActiveDisplayModel(modelName);
      setFinalPrediction(formatAsFinalPrediction(result));
      setIsLowConfidence(result.is_low_confidence);
      setIsHighestConfidence(false);
    } catch (err: any) {
      console.error(`Inference failed on ${modelName}:`, err);
      setErrorMessage(
        err.message || `Failed to run inference on ${modelName}. Ensure Python AI service is running.`
      );
      setModelsData((prev) =>
        prev.map((m) => (m.model === modelName ? { ...m, error: err.message } : m))
      );
    } finally {
      setTestingModelName(null);
    }
  };

  // Run all 7 models simultaneously
  const handleRunAll = async () => {
    if (!selectedFile) {
      setErrorMessage("Please select or upload a fish image first.");
      return;
    }

    setIsLoadingAll(true);
    setErrorMessage(null);

    try {
      const response = await predictAllModels(selectedFile);

      // Merge all 7 outputs into the table rows
      setModelsData((prev) =>
        prev.map((m) => {
          const match = response.model_results.find((r) => r.model === m.model);
          if (match) {
            return {
              ...m,
              predicted_class: match.predicted_class,
              confidence: match.confidence,
              probabilities: match.probabilities,
              is_low_confidence: match.is_low_confidence,
              rejection_notice: match.rejection_notice,
              species_info: match.species_info,
              error: match.error,
            };
          }
          return m;
        })
      );

      // Find the model with the HIGHEST CONFIDENCE among all evaluated models
      const validResults = response.model_results.filter((r) => !r.error && r.confidence > 0);
      let topResult: SingleModelResult | undefined;

      if (validResults.length > 0) {
        topResult = validResults.reduce((max, curr) =>
          curr.confidence > max.confidence ? curr : max
        );
      } else {
        topResult = response.model_results[0];
      }

      if (topResult) {
        setActiveDisplayModel(topResult.model);
        setFinalPrediction(formatAsFinalPrediction(topResult));
        setIsLowConfidence(topResult.is_low_confidence);
        setIsHighestConfidence(true);
      }
    } catch (err: any) {
      console.error("Run all models failed:", err);
      setErrorMessage(
        err.message ||
          "Failed to connect to backend AI service. Ensure Python AI service is running on port 8001."
      );
    } finally {
      setIsLoadingAll(false);
    }
  };

  // Click on a table row to view that model's prediction in the top card
  const handleSelectDisplayModel = (modelName: string) => {
    const item = modelsData.find((m) => m.model === modelName);
    if (!item || item.confidence === undefined) return;

    setActiveDisplayModel(modelName);

    const speciesInfo =
      item.species_info ||
      SPECIES_METADATA[item.predicted_class?.toLowerCase() || ""] || {
        english: item.predicted_class || "Fish",
        bengali: "মাছ",
        scientific: "Bengali freshwater fish",
        habitat: "Freshwater rivers and lakes of Bangladesh",
        features: ["Biological features correspond to predicted species."],
      };

    setFinalPrediction({
      model: item.model,
      predicted_class: item.predicted_class || "",
      confidence: item.confidence,
      val_accuracy: item.val_accuracy,
      is_best: item.is_best,
      is_low_confidence: item.is_low_confidence || false,
      rejection_notice: item.rejection_notice,
      species_info: speciesInfo,
    });
    setIsLowConfidence(item.is_low_confidence || false);

    // Check if this model is indeed the highest confidence among all run
    const maxConf = Math.max(
      ...modelsData.filter((m) => m.confidence !== undefined).map((m) => m.confidence || 0)
    );
    setIsHighestConfidence(item.confidence >= maxConf - 0.0001);
  };

  const activeSpeciesInfo = finalPrediction
    ? finalPrediction.species_info ||
      SPECIES_METADATA[finalPrediction.predicted_class.toLowerCase()] ||
      null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70">
      <Header />

      <main className="flex-1 max-w-[1560px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Backend connectivity alert if offline */}
        {backendOnline === false && (
          <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start space-x-3 text-xs sm:text-sm">
            <WifiOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold">Local AI Service Notice:</span> Could not connect to
              the API gateway at{" "}
              <code className="bg-amber-100/80 px-1.5 py-0.5 rounded font-mono text-xs">
                http://localhost:5001
              </code>
              . For live inference, please verify that Python AI service (port 8001) and Node.js
              API (port 5001) are active.
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start space-x-3 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold">Notice:</span> {errorMessage}
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-500 hover:text-red-800 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Two-Column Layout: Left fixed compact width, Right expanded to fit all columns seamlessly */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start w-full">
          {/* ================= LEFT COLUMN (Upload & Fish Information) ================= */}
          <div className="w-full lg:w-[380px] xl:w-[410px] shrink-0 flex flex-col space-y-6 order-1 lg:order-1">
            {/* Upload Fish Image Card */}
            <UploadCard
              selectedFile={selectedFile}
              previewUrl={previewUrl}
              onFileSelect={handleFileSelect}
              onRemove={handleRemoveImage}
              isLoading={isLoadingAll || testingModelName !== null}
              onSampleSelect={handleSampleSelect}
            />

            {/* Fish Information Card (Desktop: left column; Mobile: below model comparison) */}
            <div className="hidden lg:block">
              <FishInfoCard
                speciesInfo={activeSpeciesInfo}
                predictedClass={finalPrediction?.predicted_class || null}
                isLowConfidence={isLowConfidence}
              />
            </div>
          </div>

          {/* ================= RIGHT COLUMN (Expanded Prediction & Unified Model Comparison) ================= */}
          <div className="flex-1 min-w-0 w-full flex flex-col space-y-6 order-2 lg:order-2">
            {/* Prediction Result Card showing highest confidence / selected model output */}
            <PredictionCard
              prediction={finalPrediction}
              isLoading={isLoadingAll}
              activeModelName={activeDisplayModel}
              isHighestConfidence={isHighestConfidence}
            />

            {/* Unified Model Performance Comparison Card (Fits all columns comfortably) */}
            <ModelComparisonCard
              models={modelsData}
              onRunAll={handleRunAll}
              onTestSingle={handleTestSingle}
              onReset={handleReset}
              isLoadingAll={isLoadingAll}
              testingModelName={testingModelName}
              hasImage={!!selectedFile}
              activeDisplayModel={activeDisplayModel}
              onSelectDisplayModel={handleSelectDisplayModel}
            />

            {/* Fish Information Card on Mobile */}
            <div className="block lg:hidden">
              <FishInfoCard
                speciesInfo={activeSpeciesInfo}
                predictedClass={finalPrediction?.predicted_class || null}
                isLowConfidence={isLowConfidence}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200/80 bg-white/60 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Fish Species Classifier — Deep Learning Based Bengali Freshwater Fish Recognition
          </span>
          <span className="text-slate-400">
            Self-Hosted Local AI System • Final-Year Thesis Project
          </span>
        </div>
      </footer>
    </div>
  );
}
