"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { FinalPrediction } from "../lib/types";

interface PredictionCardProps {
  prediction: FinalPrediction | null;
  isLoading: boolean;
  activeModelName?: string | null;
  isHighestConfidence?: boolean;
}

export function PredictionCard({
  prediction,
  isLoading,
  activeModelName,
  isHighestConfidence = true,
}: PredictionCardProps) {
  const isLowConfidence = prediction?.is_low_confidence || false;
  const confidencePercent = prediction ? (prediction.confidence * 100).toFixed(1) : "0.0";
  const displayModelName = activeModelName || prediction?.model || "ConvNeXt-Tiny";
  const valAccuracy = prediction?.val_accuracy ? `${prediction.val_accuracy.toFixed(2)}%` : "99.38%";

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition-all">
      {/* Dark teal banner header matching mock-up */}
      <div className="bg-teal-800 px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white">
        <div className="flex items-center space-x-2.5">
          <div className="w-5 h-5 rounded-full bg-teal-700/80 flex items-center justify-center border border-teal-500/50">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-200 stroke-[2.5]" />
          </div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight">
            Prediction Result
          </h2>
        </div>

        {/* Dynamic model badge */}
        <div className="flex items-center space-x-1.5 self-start sm:self-center">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-teal-900/70 text-teal-200 border border-teal-700/70 flex items-center gap-1">
            {isHighestConfidence && (
              <Sparkles className="w-3 h-3 text-teal-300" />
            )}
            <span>
              {isHighestConfidence ? "Highest Confidence Model" : "Evaluated Model"}:{" "}
              <strong className="text-white">{displayModelName}</strong> ({valAccuracy})
            </span>
          </span>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {isLoading ? (
          <div className="py-10 px-6 rounded-xl bg-teal-50/40 border border-teal-100 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-10 h-10 text-teal-700 animate-spin mb-3 stroke-[2.2]" />
            <p className="text-base font-bold text-slate-800">
              Analyzing fish image...
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Executing parallel neural inference across PyTorch architectures
            </p>
          </div>
        ) : prediction ? (
          isLowConfidence ? (
            /* Low confidence / Unknown Species Rejection display */
            <div className="rounded-xl p-5 bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start space-x-3.5">
                <div className="w-12 h-12 rounded-xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <span className="inline-block px-2 py-0.5 text-[11px] font-bold rounded bg-amber-200/70 text-amber-900 uppercase tracking-wide mb-1">
                    Confidence-Based Unknown Species Rejection
                  </span>
                  <h3 className="text-xl font-extrabold text-amber-950">
                    Low Confidence — Possible Unknown Fish
                  </h3>
                  <p className="text-xs text-amber-800 mt-1 max-w-md leading-relaxed">
                    Confidence is below the 60.0% threshold. The uploaded image does not match
                    target species (Bele, Chela, Guchi, Shorputi) with sufficient certainty.
                    <br />
                    <span className="text-[11px] text-amber-700 italic">
                      *Note: This is a confidence threshold and not a scientifically validated OOD detection system.
                    </span>
                  </p>
                </div>
              </div>

              <div className="sm:text-right shrink-0 min-w-[110px] pl-2 border-l border-amber-200 sm:border-l-0">
                <span className="text-xs font-semibold text-amber-800 block">
                  Top Resemblance
                </span>
                <span className="text-2xl font-black text-amber-950 block">
                  {confidencePercent}%
                </span>
                <span className="text-xs text-amber-700 font-medium capitalize">
                  {prediction.predicted_class}
                </span>
              </div>
            </div>
          ) : (
            /* Confident Prediction matching mock-up card */
            <div className="rounded-2xl p-5 sm:p-6 bg-teal-50/70 border border-teal-200/80 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xs">
              <div className="flex items-center space-x-4 w-full sm:w-auto">
                {/* Fish Icon in mint rounded box matching mock-up */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-teal-100/90 border border-teal-300/80 flex items-center justify-center text-teal-800 shadow-xs shrink-0">
                  <svg
                    className="w-10 h-10 sm:w-12 sm:h-12 text-teal-800 stroke-[1.8]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                  >
                    <path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.46-3.44 6-7 6s-7.56-2.54-8.5-6Z" />
                    <path d="M18 12v.5" />
                    <path d="M16 17.93a9.77 9.77 0 0 1 0-11.86" />
                    <path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 4.5 0 6.5-1 2-1 5 0 6.5C5.58 18.03 7 16 7 13.33v-2.66Z" />
                    <circle cx="10" cy="11.5" r="1.2" fill="currentColor" />
                  </svg>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                    PREDICTED SPECIES
                  </span>
                  <div className="flex items-baseline space-x-2.5 mt-0.5">
                    <h3 className="text-2xl sm:text-3xl font-black text-teal-950 tracking-tight capitalize">
                      {prediction.species_info?.english || prediction.predicted_class}
                    </h3>
                    <span className="text-xl sm:text-2xl font-bold text-teal-800 font-sans">
                      {prediction.species_info?.bengali}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-slate-600 italic mt-1">
                    Scientific Name:{" "}
                    <span className="text-slate-900 font-semibold not-italic">
                      {prediction.species_info?.scientific}
                    </span>
                  </p>
                </div>
              </div>

              {/* Confidence metric column with large bold percentage and progress bar */}
              <div className="w-full sm:w-48 text-left sm:text-right shrink-0">
                <span className="text-xs font-bold text-slate-600 block uppercase tracking-wider">
                  CONFIDENCE
                </span>
                <span className="text-3xl sm:text-4xl font-black text-teal-900 block tracking-tight mt-0.5">
                  {confidencePercent}%
                </span>

                {/* Progress bar matching mock-up */}
                <div className="w-full bg-slate-200/80 rounded-full h-2.5 mt-2 overflow-hidden">
                  <div
                    className="bg-teal-700 h-2.5 rounded-full transition-all duration-500 shadow-sm"
                    style={{ width: `${Math.min(100, Math.max(0, prediction.confidence * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          )
        ) : (
          /* Initial empty placeholder state */
          <div className="py-8 px-6 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mb-2.5">
              <CheckCircle2 className="w-6 h-6 stroke-[1.8]" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              No Fish Image Evaluated Yet
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Upload a freshwater fish photo and click "Run All Models" or "Test" on any architecture.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
