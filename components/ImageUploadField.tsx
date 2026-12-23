"use client";

import React, { useRef, useState } from "react";
import { Upload, Trash2, Link as LinkIcon, Image as ImageIcon, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { apiClient } from "@/services/apiClient";

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  filenameHint?: string;
  aspect?: "square" | "video" | "wide";
  placeholder?: string;
  helperText?: string;
}

const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  value,
  onChange,
  filenameHint,
  aspect = "video",
  placeholder = "https://res.cloudinary.com/...",
  helperText = "PNG, JPG, WebP up to 8 MB",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [error, setError] = useState("");
  const [uploadedOk, setUploadedOk] = useState(false);

  const aspectClass =
    aspect === "square"
      ? "aspect-square max-w-[220px]"
      : aspect === "wide"
      ? "aspect-[16/8]"
      : "aspect-[16/10]";

  const processFile = async (file: File) => {
    setError("");
    setUploadedOk(false);

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP, GIF).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image must be smaller than 8 MB.");
      return;
    }

    setUploading(true);
    const result = await apiClient.uploadAsset(file, filenameHint);
    setUploading(false);

    if (result.success && result.url) {
      onChange(result.url);
      setUploadedOk(true);
      setTimeout(() => setUploadedOk(false), 2500);
    } else {
      setError(result.error || "Upload failed. Check Cloudinary config.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShowUrl((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <LinkIcon size={11} />
          {showUrl ? "Hide URL" : "Paste URL instead"}
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`relative group w-full ${aspectClass} rounded-2xl overflow-hidden border-2 border-dashed transition-all ${
          dragActive
            ? "border-indigo-500 bg-indigo-50"
            : value
            ? "border-slate-200 bg-slate-100 hover:border-indigo-400"
            : "border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/40"
        }`}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={label}
              className="w-full h-full object-contain bg-slate-100"
            />
            <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-wrap items-center justify-center gap-2 p-3">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-slate-100 transition-colors shadow"
              >
                <Upload size={13} /> Replace
              </button>
              <button
                type="button"
                onClick={() => onChange("")}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors shadow"
              >
                <Trash2 size={13} /> Remove
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              {uploading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <ImageIcon size={20} />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">
                {uploading ? "Uploading to Cloudinary..." : "Click or drag & drop to upload"}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">{helperText}</p>
            </div>
          </button>
        )}

        {uploading && value && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2">
            <Loader2 size={24} className="text-indigo-600 animate-spin" />
            <span className="text-xs font-bold text-slate-700">Uploading...</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
        />
      </div>

      {uploadedOk && (
        <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1.5">
          <CheckCircle2 size={13} /> Uploaded! Remember to click Save &amp; Publish.
        </p>
      )}

      {error && (
        <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
          <AlertCircle size={13} /> {error}
        </p>
      )}

      {(showUrl || !value) && showUrl && (
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full border border-slate-200 px-3.5 py-2.5 rounded-xl bg-white text-xs outline-none focus:ring-2 ring-indigo-500/20 focus:border-indigo-400"
        />
      )}
    </div>
  );
};

export default ImageUploadField;
