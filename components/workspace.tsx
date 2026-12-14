"use client";

import { Image as ImageIcon, ImagePlus, Layers, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { Tool } from "@/lib/registry";
import { displayBytes, safeFilename } from "@/lib/image/files";
import { makeZip, runJob } from "@/lib/image/jobs";
import { extensions, formats, MAX_BATCH_BYTES, MAX_BATCH_FILES, MAX_FILE_BYTES, type InputFormat, type InspectedImage, type Result } from "@/lib/image/types";
import { buildSettings, defaultEdit, SettingsFields, useOptions } from "./settings";
import { Download, Preview, WorkspaceActions } from "./output";
import { useWorkspaceDrop } from "./workspace-drop";

export type ImageSource = {
  file: File;
  info: InspectedImage;
};

type Item = {
  id: number;
  file: File;
  info?: InspectedImage;
  result?: Result;
  error?: string;
  status: "Waiting" | "Ready" | "Processing" | "Complete" | "Needs attention";
};
const labels: Record<Tool["kind"], string> = {
  resize: "Resize image", compress: "Compress image", smart: "Run Smart Fit", convert: "Convert image",
  pdf: "Convert PDF", crop: "Crop image", rotate: "Rotate image", flip: "Flip image", metadata: "Remove metadata", inspect: "Check dimensions",
};

const pickerTypes: Record<InputFormat, string> = {
  "image/jpeg": "image/jpeg,.jpg,.jpeg",
  "image/png": "image/png,.png",
  "image/webp": "image/webp,.webp",
  "image/heic": "image/heic,image/heif,.heic,.heif",
};
const stillImagePickerTypes = formats.map((format) => pickerTypes[format]).join(",");

const messageOf = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Try again.";

export function Workspace({ tool, initialSource, onSourceChange }: {
  tool: Tool;
  initialSource?: ImageSource;
  onSourceChange?: (source: ImageSource | undefined) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const selectButton = useRef<HTMLButtonElement>(null);
  const nextId = useRef(0);
  const active = useRef<AbortController | null>(null);
  const [items, setItems] = useState<Item[]>(() => initialSource ? [{ ...initialSource, id: 0, status: "Ready" }] : []);
  const [edit, setEdit] = useState(defaultEdit);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [zip, setZip] = useState<Blob>();
  const [selected, setSelected] = useState<number>();
  const [lastRunSettings, setLastRunSettings] = useState<string>();
  const { options, reset } = useOptions();
  const zoneId = useId();
  const formId = useId();
  const isBatch = !!tool.batch;
  const hasItems = items.length > 0;
  const item = items.find((row) => row.id === selected) ?? items[0];
  const sourceInfo = item?.info ?? items.find((row) => row.info)?.info;
  const hasSettings = tool.kind !== "inspect";
  const canProcess = !!sourceInfo && hasSettings;
  const settingsKey = JSON.stringify([options, edit]);
  const settingsChanged = items.some((row) => row.result) && lastRunSettings !== settingsKey;
  const previewResult = settingsChanged ? undefined : item?.result;
  const finished = settingsChanged ? [] : items.filter((row): row is Item & { result: Result } => !!row.result);

  const patch = (id: number, changes: Partial<Item>) =>
    setItems((batch) => batch.map((row) => row.id === id ? { ...row, ...changes } : row));

  useEffect(() => {
    const current = active;
    return function cancelActiveWork() {
      current.current?.abort();
    };
  }, []);

  const selectFiles = useCallback(async (files: File[]) => {
    if (!files.length || active.current) return;
    setError("");
    if ((!isBatch && files.length > 1) || files.length > MAX_BATCH_FILES) {
      setError(isBatch ? "Choose at most 20 images per batch." : "Choose one image for this tool.");
      return;
    }
    if (isBatch && files.reduce((sum, file) => sum + file.size, 0) > MAX_BATCH_BYTES) {
      setError("Choose a batch with no more than 120 MB of input files.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    const checked: Item[] = [];
    if (region.current?.contains(document.activeElement)) region.current.focus();
    const showSelection = () => {
      setItems(checked);
      setSelected((checked.find((row) => row.info) ?? checked[0])?.id);
      setZip(undefined);
    };
    try {
      for (const [index, file] of files.entries()) {
        controller.signal.throwIfAborted();
        const id = ++nextId.current;
        setStatus(isBatch ? `Checking image ${index + 1} of ${files.length}…` : "Checking image…");
        try {
          if (!file.size || file.size > MAX_FILE_BYTES) throw new Error("Choose a non-empty image up to 40 MB.");
          const info = await runJob({ action: "inspect", file, expected: tool.from }, controller.signal, () => {});
          checked.push({ id, file, info, status: "Ready" });
        } catch (failure) {
          controller.signal.throwIfAborted();
          checked.push({ id, file, error: messageOf(failure), status: "Needs attention" });
        }
      }
      const valid = checked.filter((row) => row.info);
      const accepted = valid.length;
      if (accepted || !hasItems) showSelection();
      else setError(checked[0].error ?? "Choose another image.");
      const source = valid[0];
      if (source?.info) onSourceChange?.({ file: source.file, info: source.info });
      setStatus(accepted ? (isBatch ? `${accepted} of ${files.length} images ready.` : "Image ready.") : "");
    } catch {
      if (controller.signal.aborted) {
        if (!hasItems && checked.length) showSelection();
        setStatus("Image check cancelled.");
      }
    } finally {
      active.current = null;
      setBusy(false);
    }
  }, [hasItems, isBatch, onSourceChange, tool.from]);

  const { dragging, dropEvents } = useWorkspaceDrop(busy, selectFiles);

  useEffect(() => {
    function paste(event: ClipboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (!files.length) return;
      event.preventDefault();
      void selectFiles(files);
    }
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [selectFiles]);

  async function processFiles(event: FormEvent) {
    event.preventDefault();
    if (active.current || !canProcess) return;
    setError("");
    setZip(undefined);
    const pending = items.filter((row) => row.info);
    try {
      buildSettings(tool, options, edit, pending[0].info);
    } catch (failure) {
      setError(messageOf(failure));
      return;
    }

    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setLastRunSettings(settingsKey);
    setItems((rows) => rows.map((row) => row.info ? { ...row, result: undefined, error: undefined, status: "Waiting" } : row));
    let outputBytes = 0;
    let completed = 0;
    try {
      for (const [index, row] of pending.entries()) {
        controller.signal.throwIfAborted();
        patch(row.id, { status: "Processing" });
        try {
          const settings = buildSettings(tool, options, edit, row.info);
          const result = await runJob({ action: "process", file: row.file, expected: tool.from, settings },
            controller.signal, (message) => setStatus(isBatch ? `Image ${index + 1} of ${pending.length}: ${message}` : message));
          if (isBatch && outputBytes + result.bytes > MAX_BATCH_BYTES) {
            throw new Error("The batch has reached 120 MB of output. Run a smaller batch for this image.");
          }
          outputBytes += result.bytes;
          completed++;
          patch(row.id, { result, status: "Complete" });
        } catch (failure) {
          controller.signal.throwIfAborted();
          patch(row.id, { error: messageOf(failure), status: "Needs attention" });
        }
      }
      setStatus(completed ? (isBatch ? `${completed} of ${items.length} images complete.` : "Your image is ready to download.") : "Processing finished with errors.");
    } catch {
      if (controller.signal.aborted) {
        setItems((rows) => rows.map((row) => row.status === "Processing" || row.status === "Waiting" ?
          { ...row, status: "Ready" } : row));
        setStatus("Processing cancelled. Completed downloads are still available.");
      }
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  async function prepareZip() {
    if (active.current || !finished.length) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setStatus("Preparing ZIP…");
    try {
      const used = new Set<string>();
      const files = finished.map(({ file, result }) => ({
        name: safeFilename(file.name, result.format, used), blob: result.blob,
      }));
      setZip(await makeZip(files, controller.signal));
      setStatus("ZIP ready to download.");
    } catch (failure) {
      if (controller.signal.aborted) setStatus("ZIP preparation cancelled.");
      else setError(messageOf(failure));
    } finally {
      active.current = null;
      setBusy(false);
    }
  }

  const clear = () => {
    setItems([]);
    onSourceChange?.(undefined);
    setZip(undefined);
    setError("");
    setStatus("");
    setEdit(defaultEdit);
    requestAnimationFrame(() => selectButton.current?.focus());
  };

  return <div className={`workspace${dragging ? " dragging" : ""}`} id="workspace" ref={region} tabIndex={-1} {...dropEvents}>
    <noscript><p className="alert">Enable JavaScript to process images on your device.</p></noscript>
    <input hidden type="file" ref={picker} aria-label={isBatch ? "Choose images" : "Choose image"}
      accept={tool.from ? pickerTypes[tool.from] : stillImagePickerTypes} multiple={isBatch} disabled={busy}
      onChange={(event) => {
        void selectFiles(Array.from(event.target.files ?? []));
        event.target.value = "";
      }} />
    {hasItems && <>
      <div className="workspace-bar">
        <strong>{isBatch ? `${items.length} ${items.length === 1 ? "image" : "images"}` : item?.file.name}</strong>
        <div className="button-row">
          <button type="button" className="button secondary compact" onClick={() => picker.current?.click()} disabled={busy}>
            <ImagePlus size={16} aria-hidden="true" />Replace {isBatch ? "batch" : "image"}
          </button>
          <button type="button" className="icon-button" aria-label="Clear workspace" onClick={clear} disabled={busy}><X size={19} aria-hidden="true" /></button>
        </div>
      </div>
      {isBatch && <ul className="batch-list">
        {items.map((row) => <li key={row.id}>
          <button className="batch-name" type="button" onClick={() => setSelected(row.id)} aria-pressed={item?.id === row.id}>{row.file.name}</button>
          <span className="batch-status">{settingsChanged && row.result ? "Ready to rerun" : row.status}</span>
          {!settingsChanged && row.result && <Download compact blob={row.result.blob} name={safeFilename(row.file.name, row.result.format)}>Download</Download>}
          {row.error && <span className="batch-error">{row.error}</span>}
        </li>)}
      </ul>}
    </>}
    {(!hasItems || sourceInfo || hasSettings) && <div className={`work-area${hasSettings ? " with-settings" : ""}`}>
      {!hasItems ? <div className="drop-zone">
        <span className="drop-symbol"><ImageIcon size={25} strokeWidth={1.55} aria-hidden="true" /></span>
        <p className="drop-title">{isBatch ? "Drop or paste images here" : "Drop or paste an image here"}</p>
        <button type="button" ref={selectButton} className="button primary choose" disabled={busy} aria-describedby={zoneId}
          onClick={() => picker.current?.click()}>{isBatch ? "Select images" : "Select image"}</button>
        <p className="drop-hint" id={zoneId}>{tool.from ? extensions[tool.from].toUpperCase() : "JPG, PNG or WebP"} · Up to 40 MB per image{isBatch ? " · 20 files" : ""}</p>
      </div> : <div className="workspace-previews">
        {item?.info && <div className="previews">
          <Preview blob={item.info.preview} info={item.info} title="Original" />
          {previewResult && <Preview blob={previewResult.blob} info={previewResult} title="Result" densityDpi={previewResult.densityDpi} />}
        </div>}
        {item?.info && previewResult && <p className="result-size" data-saved={previewResult.bytes < item.info.bytes}>
          {previewResult.bytes === item.info.bytes ? "Same file size" :
            `${displayBytes(Math.abs(previewResult.bytes - item.info.bytes))} ${previewResult.bytes < item.info.bytes ? "smaller" : "larger"}`}
        </p>}
      </div>}
      {hasSettings && <form id={formId} onSubmit={processFiles} className="settings">
        <fieldset disabled={busy}>
          <legend className="settings-title">{
            tool.kind === "resize" ? "Resize settings" :
              tool.kind === "compress" ? "Compression settings" :
                tool.kind === "smart" ? "Smart Fit settings" : "Settings"
          }</legend>
          <SettingsFields tool={tool} info={sourceInfo} edit={edit} setEdit={setEdit} />
          <button type="button" className="text-button settings-reset" onClick={() => { reset(); setEdit(defaultEdit); }}>Reset settings</button>
        </fieldset>
      </form>}
    </div>}
    <WorkspaceActions status={!busy && settingsChanged ? "Settings changed. Run the tool again to download an updated image." : status}
      error={error || (!isBatch ? item?.error : undefined)}
      cancel={busy ? () => active.current?.abort() : undefined}>
      {!busy && canProcess && <>
        <button type="submit" form={formId} className={`button ${finished.length ? "secondary" : "primary"}`}>
          {isBatch ? (tool.kind === "resize" ? "Resize batch" : "Compress batch") : labels[tool.kind]}
        </button>
        {isBatch && finished.length > 0 && (zip ? <Download blob={zip} name="pictaper-images.zip">Download ZIP</Download> :
          <button type="button" className="button primary" onClick={prepareZip}><Layers size={17} aria-hidden="true" />Prepare ZIP</button>)}
        {item && previewResult && <Download blob={previewResult.blob} name={safeFilename(item.file.name, previewResult.format)}>Download image</Download>}
      </>}
    </WorkspaceActions>
  </div>;
}
