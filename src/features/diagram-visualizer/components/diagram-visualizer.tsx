"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { useVisualizeDiagram } from "../hooks/use-visualize";
import { UploadZone, type PickedImage } from "./upload-zone";
import { DiagramGraph } from "./diagram-graph";

export function DiagramVisualizer() {
  const { mutate, data, isPending, error, reset } = useVisualizeDiagram();
  const [preview, setPreview] = useState<string | null>(null);

  const onPick = (img: PickedImage) => {
    setPreview(img.dataUrl);
    mutate({ data: img.data, mimeType: img.mimeType });
  };

  return (
    <div>
      <p className="text-muted max-w-2xl text-sm leading-6">
        Upload a screenshot of any architecture / system-design diagram. Gemini (your key, browser-only) reads
        it into an explorable graph — typed nodes, inferred tech, and connections you can click through.
      </p>

      {!preview && (
        <div className="mt-5">
          <UploadZone onPick={onPick} disabled={isPending} />
        </div>
      )}

      {preview && (
        <div className="mt-5">
          <div className="flex items-start gap-4">
            <img
              src={preview}
              alt="Uploaded diagram"
              className="border-line h-24 w-auto rounded-md border object-contain"
            />
            <button
              type="button"
              onClick={() => {
                setPreview(null);
                reset();
              }}
              className="border-line text-muted hover:text-ink hover:bg-fill inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
            >
              <RotateCcw className="size-3.5" /> New diagram
            </button>
          </div>

          {isPending && (
            <p className="text-muted mt-6 flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" /> Reading the diagram…
            </p>
          )}
          {error && <p className="text-bad mt-6 text-sm">{error.message}</p>}
          {data && (
            <div className="mt-4">
              <h2 className="text-ink text-sm font-semibold tracking-tight">{data.title}</h2>
              <DiagramGraph graph={data} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
