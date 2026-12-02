"use client";

import React from "react";
import { Cpu, Scan } from "lucide-react";

export function Header() {
  return (
    <header className="relative overflow-hidden bg-white/80 backdrop-blur border-b border-slate-200/80 shadow-xs">
      {/* Decorative gentle gradient accent */}
      <div className="absolute inset-0 bg-gradient-to-r from-teal-500/5 via-teal-500/10 to-teal-700/5 pointer-events-none" />
      
      {/* Subtle fish water decorative shapes */}
      <div className="absolute right-12 top-1/2 -translate-y-1/2 opacity-10 pointer-events-none hidden md:block">
        <svg width="180" height="60" viewBox="0 0 180 60" fill="none">
          <path
            d="M20 30 C 50 10, 110 10, 140 30 C 155 40, 170 30, 175 25 C 172 32, 172 38, 175 45 C 160 40, 145 30, 140 30 C 110 50, 50 50, 20 30 Z"
            fill="#0f766e"
          />
          <circle cx="45" cy="27" r="3" fill="#0f766e" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-4">
            {/* Logo container matching UI mock-up scan frame */}
            <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-50 to-teal-100/80 border-2 border-teal-600/30 flex items-center justify-center text-teal-700 shadow-sm shrink-0">
              {/* Corner scan marks */}
              <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-teal-700 rounded-tl" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-teal-700 rounded-tr" />
              <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-teal-700 rounded-bl" />
              <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-teal-700 rounded-br" />
              
              {/* Fish SVG icon */}
              <svg
                className="w-8 h-8 text-teal-700"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.46-3.44 6-7 6s-7.56-2.54-8.5-6Z" />
                <path d="M18 12v.5" />
                <path d="M16 17.93a9.77 9.77 0 0 1 0-11.86" />
                <path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 4.5 0 6.5-1 2-1 5 0 6.5C5.58 18.03 7 16 7 13.33v-2.66Z" />
                <circle cx="10.5" cy="11.5" r="1" fill="currentColor" />
              </svg>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Fish Species Classifier
              </h1>
              <p className="text-sm sm:text-base font-medium text-slate-500 mt-0.5">
                Deep Learning Based Bengali Freshwater Fish Recognition
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5 self-start sm:self-center">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200/80 shadow-2xs">
              <Cpu className="w-3.5 h-3.5 mr-1.5 text-teal-600" />
              7 Research Models Loaded
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
              Thesis Demo
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
