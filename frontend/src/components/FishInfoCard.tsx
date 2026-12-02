"use client";

import React from "react";
import { Info, Waves, CheckCircle2, HelpCircle } from "lucide-react";
import { SpeciesInfo } from "../lib/types";

interface FishInfoCardProps {
  speciesInfo: SpeciesInfo | null;
  predictedClass: string | null;
  isLowConfidence?: boolean;
}

export function FishInfoCard({
  speciesInfo,
  predictedClass,
  isLowConfidence,
}: FishInfoCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 transition-all">
      {/* Card Header matching mock-up */}
      <div className="flex items-center space-x-2.5 mb-5 pb-2 border-b border-slate-100">
        <div className="w-6 h-6 rounded-full bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
          <Info className="w-3.5 h-3.5 stroke-[2.2]" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          Fish Information
        </h2>
      </div>

      {speciesInfo && !isLowConfidence ? (
        <div className="flex flex-col sm:flex-row items-start gap-5">
          {/* Fish Image Thumbnail matching mock-up */}
          <div className="w-full sm:w-[150px] h-[130px] rounded-xl overflow-hidden bg-slate-900 shadow-sm shrink-0 border border-slate-200/80 relative">
            <img
              src={speciesInfo.thumbnail || `/images/species/${predictedClass?.toLowerCase()}.jpg`}
              alt={speciesInfo.english}
              className="w-full h-full object-cover object-center"
              onError={(e) => {
                // Fallback placeholder if image not found
                (e.target as HTMLImageElement).src =
                  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80' fill='%230f766e'><rect width='100' height='80' fill='%23042f2e'/><text x='50%' y='55%' text-anchor='middle' fill='%2399f6e4' font-size='12' font-family='sans-serif'>🐟 Bengali Fish</text></svg>";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
          </div>

          {/* Details Section matching mock-up formatting */}
          <div className="flex-1 min-w-0">
            <div className="mb-2">
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <span>{speciesInfo.english}</span>
                <span className="text-teal-700 font-bold font-sans">
                  ({speciesInfo.bengali})
                </span>
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-500 italic mt-0.5">
                Scientific Name:{" "}
                <span className="text-slate-800 font-semibold not-italic">
                  {speciesInfo.scientific}
                </span>
              </p>
            </div>

            {/* Habitat matching mock-up */}
            <div className="mt-3.5 flex items-start space-x-2 text-xs text-slate-700">
              <div className="mt-0.5 text-teal-700 shrink-0">
                <Waves className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <span className="font-bold text-slate-900 mr-1.5">Habitat</span>
                <span className="text-slate-600 leading-relaxed">
                  {speciesInfo.habitat}
                </span>
              </div>
            </div>

            {/* Key Features matching mock-up */}
            <div className="mt-3 flex items-start space-x-2 text-xs text-slate-700">
              <div className="mt-0.5 text-teal-700 shrink-0">
                {/* Small fish icon */}
                <svg
                  className="w-4 h-4 stroke-[2.2]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                >
                  <path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.46-3.44 6-7 6s-7.56-2.54-8.5-6Z" />
                  <circle cx="10" cy="11.5" r="1" fill="currentColor" />
                </svg>
              </div>
              <div className="flex-1">
                <span className="font-bold text-slate-900 block mb-1">Key Features</span>
                <ul className="space-y-1 list-disc list-inside text-slate-600 leading-normal pl-0.5">
                  {speciesInfo.features.map((feature, idx) => (
                    <li key={idx} className="text-xs">
                      <span className="-ml-1">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : isLowConfidence ? (
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs leading-relaxed">
          <div className="flex items-center space-x-2 font-bold text-amber-800 text-sm mb-1.5">
            <HelpCircle className="w-4 h-4" />
            <span>Unidentified Species Data</span>
          </div>
          <p>
            The uploaded fish did not meet the 60% confidence threshold for Bele, Chela,
            Guchi, or Shorputi. Detailed taxonomic features are suppressed to prevent
            misclassification.
          </p>
        </div>
      ) : (
        <div className="py-6 px-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center">
          <p className="text-sm font-medium text-slate-600">
            Upload a fish photo and click{" "}
            <span className="font-semibold text-teal-800">"Run All Models"</span> to view
            verified taxonomic information, Bengali name, scientific classification, and
            habitat.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs text-slate-500">
            <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200">
              Bele (বেলে)
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200">
              Chela (চেলা)
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200">
              Guchi (গুচি)
            </span>
            <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200">
              Shorputi (সরপুঁটি)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
