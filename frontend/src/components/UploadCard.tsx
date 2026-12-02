"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, X, Image as ImageIcon, Sparkles } from "lucide-react";

interface UploadCardProps {
  selectedFile: File | null;
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
  isLoading: boolean;
  onSampleSelect: (speciesName: string) => void;
}

export function UploadCard({
  selectedFile,
  previewUrl,
  onFileSelect,
  onRemove,
  isLoading,
  onSampleSelect,
}: UploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileValidationAndPass = (file: File) => {
    setErrorMessage(null);
    const validExtensions = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (!validExtensions.includes(file.type)) {
      setErrorMessage("Invalid format. Please upload JPG, PNG, or JPEG.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage("File exceeds 10 MB limit.");
      return;
    }

    onFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileValidationAndPass(e.dataTransfer.files[0]);
    }
  };

  const handleClickUploadArea = () => {
    if (!previewUrl && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 transition-all">
      {/* Card Header matching mock-up */}
      <div className="flex items-center space-x-2.5 mb-5 pb-2">
        <UploadCloud className="w-5 h-5 text-teal-700 stroke-[2.2]" />
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          Upload Fish Image
        </h2>
      </div>

      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/jpeg,image/png,image/jpg,image/webp"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFileValidationAndPass(e.target.files[0]);
          }
        }}
        disabled={isLoading}
      />

      {/* Upload / Preview Box matching mock-up dashed container */}
      <div
        onClick={handleClickUploadArea}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center p-4 sm:p-6 text-center ${
          previewUrl
            ? "border-teal-400 bg-slate-50/50"
            : isDragOver
            ? "border-teal-600 bg-teal-50/60 scale-[1.005]"
            : "border-slate-200 hover:border-teal-500/80 bg-slate-50/70 hover:bg-teal-50/20 cursor-pointer"
        }`}
        style={{ minHeight: "260px" }}
      >
        {previewUrl ? (
          <div className="relative w-full flex flex-col items-center group">
            {/* Remove button matching mock-up round 'x' button in upper-right */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              disabled={isLoading}
              className="absolute -top-1 -right-1 sm:top-1 sm:right-1 z-10 w-8 h-8 rounded-full bg-white/95 border border-slate-300 shadow-md text-slate-600 hover:text-red-600 hover:border-red-300 hover:bg-red-50 flex items-center justify-center transition-all active:scale-95"
              title="Remove image"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* Image Preview Container */}
            <div className="w-full max-w-[360px] h-[190px] sm:h-[210px] rounded-lg overflow-hidden bg-white shadow-inner flex items-center justify-center border border-slate-200/80">
              <img
                src={previewUrl}
                alt="Selected fish preview"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between w-full max-w-[360px] px-1 text-xs text-slate-500">
              <span className="truncate max-w-[220px] font-medium text-slate-700">
                {selectedFile?.name || "Uploaded Fish"}
              </span>
              <span>
                {selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : ""}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-6">
            <div className="w-14 h-14 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mb-3 shadow-inner">
              <ImageIcon className="w-7 h-7 stroke-[1.8]" />
            </div>
            <p className="text-sm font-medium text-slate-700">
              Drag and drop an image here, or click to upload
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supported: JPG, PNG, JPEG | Max size: 10 MB
            </p>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="mt-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium text-center">
          {errorMessage}
        </div>
      )}

      {/* Large Primary "Upload Fish Image" Button matching mock-up */}
      <div className="mt-4">
        <button
          type="button"
          onClick={handleButtonClick}
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-xl font-semibold text-white bg-teal-800 hover:bg-teal-900 active:scale-[0.99] shadow-sm flex items-center justify-center space-x-2 transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <UploadCloud className="w-5 h-5 stroke-[2.2]" />
          <span>{previewUrl ? "Change Fish Image" : "Upload Fish Image"}</span>
        </button>
      </div>

      {/* Quick Test Samples for Thesis Defense */}
      <div className="mt-5 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center">
            <Sparkles className="w-3.5 h-3.5 text-teal-600 mr-1" />
            Quick Demo Samples:
          </span>
          <span className="text-[11px] text-slate-400">Click to test instantly</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[
            { id: "bele", name: "Bele", bangla: "বেলে" },
            { id: "chela", name: "Chela", bangla: "চেলা" },
            { id: "guchi", name: "Guchi", bangla: "গুচি" },
            { id: "shorputi", name: "Shorputi", bangla: "সরপুঁটি" },
          ].map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSampleSelect(sample.id)}
              disabled={isLoading}
              className="py-1.5 px-2 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 hover:text-teal-800 text-xs font-medium text-center transition-all active:scale-95 disabled:opacity-50"
            >
              <div className="font-semibold">{sample.name}</div>
              <div className="text-[10px] text-slate-400">{sample.bangla}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
