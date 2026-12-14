import { useState, type DragEvent } from "react";

export function useWorkspaceDrop(busy: boolean, selectFiles: (files: File[]) => Promise<void>) {
  const [dragging, setDragging] = useState(false);

  return {
    dragging,
    dropEvents: {
      onDragOver(event: DragEvent<HTMLDivElement>) {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = busy ? "none" : "copy";
        if (!busy) setDragging(true);
      },
      onDragLeave(event: DragEvent<HTMLDivElement>) {
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false);
      },
      onDrop(event: DragEvent<HTMLDivElement>) {
        setDragging(false);
        const files = Array.from(event.dataTransfer.files);
        if (!files.length) return;
        event.preventDefault();
        void selectFiles(files);
      },
    },
  };
}
