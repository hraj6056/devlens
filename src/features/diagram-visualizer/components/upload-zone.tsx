"use client";

import { useRef, useState } from "react";
import { ImageUp } from "lucide-react";

export type PickedImage = { data: string; mimeType: string; dataUrl: string };

export function UploadZone({ onPick, disabled }: { onPick: (img: PickedImage) => void; disabled?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handle = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const data = dataUrl.split(",")[1] ?? "";
      onPick({ data, mimeType: file.type, dataUrl });
    };
    reader.readAsDataURL(file);
  };

  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handle(e.dataTransfer.files?.[0]);
      }}
      disabled={disabled}
      className={`flex w-full flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors disabled:opacity-50 ${
        dragOver ? "border-primary bg-fill" : "border-line hover:border-primary hover:bg-fill"
      }`}
    >
      <ImageUp className="text-faint size-7" />
      <span className="text-ink text-sm font-medium">Drop an architecture diagram, or click to upload</span>
      <span className="text-faint text-xs">PNG / JPG / WebP — a screenshot of any system-design diagram</span>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handle(e.target.files?.[0])}
      />
    </button>
  );
}
