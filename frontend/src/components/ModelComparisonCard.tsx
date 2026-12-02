"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Play,
  RotateCcw,
  Award,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { ModelComparisonItem } from "../lib/types";

interface ModelComparisonCardProps {
  models: ModelComparisonItem[];
  onRunAll: () => void;
  onTestSingle: (modelName: string) => void;
  onReset: () => void;
  isLoadingAll: boolean;
  testingModelName: string | null;
  hasImage: boolean;
  activeDisplayModel: string | null;
  onSelectDisplayModel: (modelName: string) => void;
}

export function ModelComparisonCard({
  models,
  onRunAll,
  onTestSingle,
  onReset,
  isLoadingAll,
  testingModelName,
  hasImage,
  activeDisplayModel,
  onSelectDisplayModel,
}: ModelComparisonCardProps) {
  const [expandedModel, setExpandedModel] = useState<string | null>(null);
  const [selectedDropdownModel, setSelectedDropdownModel] = useState<string>("ConvNeXt-Tiny");

  const isAnyLoading = isLoadingAll || testingModelName !== null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 transition-all">
      {/* Header matching the UI */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Model Performance Comparison</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200/80">
                7 Architectures
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live multi-model inference & research validation benchmark
            </p>
          </div>
        </div>

        {/* Quick individual model test dropdown */}
        <div className="flex items-center space-x-2 self-start sm:self-center">
          <select
            value={selectedDropdownModel}
            onChange={(e) => setSelectedDropdownModel(e.target.value)}
            disabled={isAnyLoading}
            className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-50"
          >
            {models.map((m) => (
              <option key={m.model} value={m.model}>
                {m.model} ({m.val_accuracy.toFixed(1)}%)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onTestSingle(selectedDropdownModel)}
            disabled={!hasImage || isAnyLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 shadow-2xs flex items-center space-x-1.5 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {testingModelName === selectedDropdownModel ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-700" />
                <span>Testing...</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-teal-700 stroke-none" />
                <span>Test Model</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Unified Table: Benchmark + Live Inference + Individual Test Action */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-sm table-auto">
          <thead>
            <tr className="text-xs font-semibold text-slate-400 border-b border-slate-100 bg-slate-50/60">
              <th className="py-2.5 px-2 w-7 text-center">#</th>
              <th className="py-2.5 px-2.5 sm:px-3">Model</th>
              <th className="py-2.5 px-2.5 sm:px-3">Val. Accuracy</th>
              <th className="py-2.5 px-2.5 sm:px-3">Prediction</th>
              <th className="py-2.5 px-2.5 sm:px-3 text-right">Confidence</th>
              <th className="py-2.5 px-2 text-center">Probabilities</th>
              <th className="py-2.5 px-2.5 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100/90">
            {models.map((item) => {
              const isSelected = activeDisplayModel === item.model;
              const isTestingThis = testingModelName === item.model;
              const isExpanded = expandedModel === item.model;
              const hasRun = item.confidence !== undefined;

              return (
                <React.Fragment key={item.model}>
                  <tr
                    onClick={() => hasRun && onSelectDisplayModel(item.model)}
                    className={`transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-teal-50/70 border-l-4 border-l-teal-700 font-medium"
                        : item.is_best
                        ? "bg-teal-50/20 hover:bg-teal-50/50"
                        : "hover:bg-slate-50/80"
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-2.5 px-2 text-center text-xs text-slate-500 font-semibold">
                      {item.is_best ? (
                        <span className="w-5 h-5 mx-auto rounded-full bg-teal-700 text-white flex items-center justify-center text-[10px] font-bold">
                          1
                        </span>
                      ) : (
                        item.rank
                      )}
                    </td>

                    {/* Model Name & Best Model Badge */}
                    <td className="py-2.5 px-2.5 sm:px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-bold ${
                            item.is_best ? "text-teal-950" : "text-slate-800"
                          }`}
                        >
                          {item.model}
                        </span>
                        {item.is_best && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-200/60 whitespace-nowrap">
                            <Award className="w-3 h-3 mr-0.5 text-teal-700" />
                            Best Model
                          </span>
                        )}
                        {isSelected && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-700 text-white whitespace-nowrap">
                            Active
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Validation Accuracy & Bar */}
                    <td className="py-2.5 px-2.5 sm:px-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-700 tabular-nums whitespace-nowrap">
                          {item.val_accuracy.toFixed(2)}%
                        </span>
                        <div className="w-14 sm:w-20 bg-slate-100 rounded-full h-2 overflow-hidden shrink-0 hidden sm:block">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${
                              item.is_best ? "bg-teal-700" : "bg-teal-600/80"
                            }`}
                            style={{ width: `${item.val_accuracy}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Live Prediction Output */}
                    <td className="py-2.5 px-2.5 sm:px-3">
                      {isTestingThis ? (
                        <span className="inline-flex items-center text-xs font-semibold text-teal-700 animate-pulse whitespace-nowrap">
                          <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                          Testing...
                        </span>
                      ) : hasRun ? (
                        item.error ? (
                          <span className="inline-flex items-center text-xs text-red-600 font-semibold whitespace-nowrap">
                            <AlertCircle className="w-3 h-3 mr-1" /> Error
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-md font-bold text-xs bg-teal-100/80 text-teal-900 border border-teal-300/60 capitalize shadow-2xs whitespace-nowrap">
                            {item.predicted_class}
                          </span>
                        )
                      ) : (
                        <span className="text-xs text-slate-300 font-mono">—</span>
                      )}
                    </td>

                    {/* Live Confidence % */}
                    <td className="py-2.5 px-2.5 sm:px-3 text-right">
                      {hasRun && !item.error && item.confidence !== undefined ? (
                        <span className="font-extrabold text-slate-900 text-xs sm:text-sm tabular-nums whitespace-nowrap">
                          {(item.confidence * 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300 font-mono">—</span>
                      )}
                    </td>

                    {/* Class Probabilities Toggle */}
                    <td className="py-2.5 px-2 text-center">
                      {hasRun && item.probabilities ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedModel(isExpanded ? null : item.model);
                          }}
                          className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 transition-colors whitespace-nowrap"
                        >
                          <span>{isExpanded ? "Hide" : "Details"}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3 ml-0.5" />
                          ) : (
                            <ChevronDown className="w-3 h-3 ml-0.5" />
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300 font-mono">—</span>
                      )}
                    </td>

                    {/* Individual Model Test Button */}
                    <td className="py-2.5 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTestSingle(item.model);
                        }}
                        disabled={!hasImage || isAnyLoading}
                        title={`Run inference strictly using ${item.model}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold text-teal-800 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 shadow-2xs transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                      >
                        {isTestingThis ? (
                          <Loader2 className="w-3 h-3 animate-spin text-teal-700" />
                        ) : (
                          <>
                            <Play className="w-2.5 h-2.5 mr-1 fill-teal-700 stroke-none" />
                            <span>Test</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>

                  {/* Softmax Distribution Expansion */}
                  {isExpanded && item.probabilities && (
                    <tr className="bg-slate-50/95 border-b border-slate-200">
                      <td colSpan={7} className="py-3 px-4 sm:px-6">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-700">
                            Softmax Class Probabilities for {item.model}:
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Sum of output logits after temperature softmax
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {Object.entries(item.probabilities).map(([cls, prob]) => {
                            const isTop = cls === item.predicted_class;
                            return (
                              <div
                                key={cls}
                                className={`p-2 rounded-lg border text-xs ${
                                  isTop
                                    ? "bg-white border-teal-400 font-bold text-teal-950 shadow-2xs"
                                    : "bg-white/80 border-slate-200 text-slate-600"
                                }`}
                              >
                                <div className="flex justify-between items-center mb-1 capitalize">
                                  <span>{cls}</span>
                                  <span className="tabular-nums">{(prob * 100).toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      isTop ? "bg-teal-700" : "bg-slate-300"
                                    }`}
                                    style={{ width: `${prob * 100}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Action Buttons Row */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
        {/* Primary Action Button: "Run All Models" */}
        <button
          type="button"
          onClick={onRunAll}
          disabled={isAnyLoading || !hasImage}
          className="w-full sm:flex-1 py-3 px-5 rounded-xl font-bold text-white bg-teal-800 hover:bg-teal-900 active:scale-[0.99] shadow-sm flex items-center justify-center space-x-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoadingAll ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin stroke-[2.5]" />
              <span>Running All 7 Models in Parallel...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-white stroke-[2]" />
              <span>Run All Models</span>
            </>
          )}
        </button>

        {/* Secondary Action Button: "Reset" */}
        <button
          type="button"
          onClick={onReset}
          disabled={isAnyLoading}
          className="w-full sm:w-auto py-3 px-6 rounded-xl font-semibold text-slate-700 bg-white hover:bg-slate-50 active:scale-[0.99] border border-slate-300 shadow-2xs flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
        >
          <RotateCcw className="w-4 h-4 text-slate-500 stroke-[2.2]" />
          <span>Reset</span>
        </button>
      </div>

      {/* Footnote */}
      <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] text-slate-400 italic">
        <span>ⓘ Predictions are calculated in real-time by loaded PyTorch checkpoints.</span>
        <span>Click any row to display that model's results in the top card.</span>
      </div>
    </div>
  );
}
