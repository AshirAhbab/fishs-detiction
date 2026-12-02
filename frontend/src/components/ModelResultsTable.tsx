"use client";

import React, { useState } from "react";
import { Layers, ChevronDown, ChevronUp, Check, AlertCircle } from "lucide-react";
import { SingleModelResult } from "../lib/types";

interface ModelResultsTableProps {
  results: SingleModelResult[];
}

export function ModelResultsTable({ results }: ModelResultsTableProps) {
  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  if (!results || results.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 transition-all mt-6">
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-6 h-6 rounded-md bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5 stroke-[2.2]" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Individual Model Inference Results
          </h2>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          7 Parallel Outputs
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs font-semibold text-slate-400 border-b border-slate-100">
              <th className="py-2.5 px-3">Model</th>
              <th className="py-2.5 px-3">Prediction</th>
              <th className="py-2.5 px-3 text-right">Confidence</th>
              <th className="py-2.5 px-3 text-right">Val. Accuracy</th>
              <th className="py-2.5 px-3 text-center">Class Probabilities</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.map((r) => {
              const isExpanded = expandedModel === r.model;
              const hasError = !!r.error;

              return (
                <React.Fragment key={r.model}>
                  <tr
                    className={`transition-colors ${
                      r.is_best ? "bg-teal-50/40" : "hover:bg-slate-50/60"
                    }`}
                  >
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      <div className="flex items-center space-x-2">
                        <span>{r.model}</span>
                        {r.is_best && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">
                            Best Model
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {hasError ? (
                        <span className="inline-flex items-center text-red-600 text-xs font-medium">
                          <AlertCircle className="w-3.5 h-3.5 mr-1" /> Error
                        </span>
                      ) : (
                        <span className="font-bold text-teal-900 capitalize px-2 py-0.5 rounded bg-teal-50 border border-teal-200/60 text-xs">
                          {r.predicted_class}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-right font-bold text-slate-800 tabular-nums">
                      {hasError ? "N/A" : `${(r.confidence * 100).toFixed(1)}%`}
                    </td>

                    <td className="py-3 px-3 text-right text-xs font-medium text-slate-500 tabular-nums">
                      {r.val_accuracy.toFixed(2)}%
                    </td>

                    <td className="py-3 px-3 text-center">
                      {!hasError && r.probabilities && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedModel(isExpanded ? null : r.model)
                          }
                          className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                        >
                          <span>{isExpanded ? "Hide" : "View"} Details</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 ml-1" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 ml-1" />
                          )}
                        </button>
                      )}
                    </td>
                  </tr>

                  {/* Expanded Probabilities Breakdown */}
                  {isExpanded && r.probabilities && (
                    <tr className="bg-slate-50/90">
                      <td colSpan={5} className="py-3 px-4">
                        <div className="text-xs font-semibold text-slate-600 mb-2">
                          Output Softmax Distribution ({r.model}):
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {Object.entries(r.probabilities).map(
                            ([cls, prob]) => {
                              const isTop = cls === r.predicted_class;
                              return (
                                <div
                                  key={cls}
                                  className={`p-2 rounded-lg border text-xs ${
                                    isTop
                                      ? "bg-white border-teal-400 font-bold text-teal-950 shadow-2xs"
                                      : "bg-white/60 border-slate-200 text-slate-600"
                                  }`}
                                >
                                  <div className="flex justify-between mb-1 capitalize">
                                    <span>{cls}</span>
                                    <span>{(prob * 100).toFixed(1)}%</span>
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
                            }
                          )}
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
    </div>
  );
}
