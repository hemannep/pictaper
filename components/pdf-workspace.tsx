"use client";

import { FileImage, Layers } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { safeFilename } from "@/lib/image/files";
import { makeZip } from "@/lib/image/jobs";
import { MAX_BATCH_BYTES, MAX_BATCH_FILES, type Result } from "@/lib/image/types";
import type { PdfDpi } from "@/lib/pdf/render";
import { Download, Preview, WorkspaceActions } from "./output";
import { useWorkspaceDrop } from "./workspace-drop";

type PageResult = { page: number; result: Result };
const errorText = (failure: unknown) => failure instanceof Error ? failure.message : "This PDF could not be opened.";
const pageName = (name: string, page: number) => `${safeFilename(name, "image/jpeg").replace(/-pictaper\.jpg$/, "")}-page-${page}.jpg`;

export function PdfWorkspace() {
  const picker = useRef<HTMLInputElement>(null);
  const formId = useId();
  const active = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File>();
  const [pages, setPages] = useState(0);
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("1");
  const [dpi, setDpi] = useState<PdfDpi>(150);
  const [outputs, setOutputs] = useState<PageResult[]>([]);
  const [pageErrors, setPageErrors] = useState<string[]>([]);
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [zip, setZip] = useState<Blob>();
  const [lastRunSettings, setLastRunSettings] = useState<string>();
  const settingsKey = [from, to, dpi].join(":");
  const settingsChanged = !!outputs.length && settingsKey !== lastRunSettings;
  const results = settingsChanged ? [] : outputs;
  const current = results.find(({ page }) => page === selected) ?? results[0];

  useEffect(() => {
    const job = active;
    return () => job.current?.abort();
  }, []);

  const selectFile = useCallback(async (files: File[]) => {
    if (!files.length || active.current) return;
    if (files.length !== 1) {
      setError("Choose one PDF at a time.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setStatus("Reading PDF…");
    try {
      const { withPdf } = await import("@/lib/pdf/render");
      const count = await withPdf(files[0], controller.signal, async (pdf) => pdf.numPages);
      controller.signal.throwIfAborted();
      setPageErrors([]);
      setOutputs([]);
      setZip(undefined);
      setFile(files[0]);
      setPages(count);
      setFrom("1");
      setTo("1");
      setStatus(`${count} ${count === 1 ? "page" : "pages"} ready.`);
      requestAnimationFrame(() => document.getElementById("pdf-first-page")?.focus());
    } catch (failure) {
      if (controller.signal.aborted) setStatus("PDF check cancelled.");
      else {
        setError(errorText(failure));
        setStatus("");
      }
    } finally {
      setBusy(false);
      active.current = null;
    }
  }, []);

  const { dragging, dropEvents } = useWorkspaceDrop(busy, selectFile);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (!files.length) return;
      event.preventDefault();
      void selectFile(files);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [selectFile]);

  async function convert(event: FormEvent) {
    event.preventDefault();
    if (!file || active.current) return;
    const first = Number(from);
    const last = Number(to);
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first || last > pages) {
      setError("Enter a page range within this document.");
      return;
    }
    if (last - first + 1 > MAX_BATCH_FILES) {
      setError("Choose up to 20 pages per conversion.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setLastRunSettings(settingsKey);
    setOutputs([]);
    setPageErrors([]);
    setZip(undefined);
    setStatus("Opening PDF…");
    let successful = 0;
    let totalBytes = 0;
    try {
      const { withPdf, renderPdfPage } = await import("@/lib/pdf/render");
      await withPdf(file, controller.signal, async (document) => {
        for (let page = first; page <= last; page++) {
          controller.signal.throwIfAborted();
          setStatus(`Rendering page ${page} of ${last}…`);
          try {
            const result = await renderPdfPage(document, page, dpi, controller.signal);
            if (totalBytes + result.bytes > MAX_BATCH_BYTES) {
              throw new Error("This conversion has reached 120 MB of output. Choose fewer pages or a lower DPI.");
            }
            totalBytes += result.bytes;
            successful++;
            setOutputs((previous) => [...previous, { page, result }]);
          } catch (failure) {
            controller.signal.throwIfAborted();
            setPageErrors((previous) => [...previous, `Page ${page}. ${errorText(failure)}`]);
          }
        }
      });
      setSelected(first);
      setStatus(`${successful} of ${last - first + 1} pages converted.`);
    } catch (failure) {
      if (controller.signal.aborted) setStatus("Conversion cancelled. Completed pages are available.");
      else {
        setError(errorText(failure));
        setStatus("");
      }
    } finally {
      setBusy(false);
      active.current = null;
    }
  }

  async function prepareZip() {
    if (active.current || !file || !results.length) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setStatus("Preparing ZIP…");
    try {
      setZip(await makeZip(results.map(({ page, result }) => ({
        name: pageName(file.name, page), blob: result.blob,
      })), controller.signal));
      setStatus("ZIP ready to download.");
    } catch (failure) {
      if (controller.signal.aborted) setStatus("ZIP preparation cancelled.");
      else setError(errorText(failure));
    } finally {
      setBusy(false);
      active.current = null;
    }
  }

  return <div className={`workspace${dragging ? " dragging" : ""}`} id="workspace" {...dropEvents}>
    <noscript><p className="alert">Enable JavaScript to convert PDFs on your device.</p></noscript>
    <input type="file" hidden aria-label="Choose PDF" ref={picker} accept="application/pdf,.pdf" disabled={busy}
      onChange={(event) => {
        void selectFile(Array.from(event.target.files ?? []));
        event.target.value = "";
      }} />
    {file && <div className="workspace-bar"><strong>{file.name} · {pages} {pages === 1 ? "page" : "pages"}</strong>
      <button type="button" className="button secondary compact" disabled={busy} onClick={() => picker.current?.click()}>Replace PDF</button>
    </div>}
    <div className="work-area with-settings">
      {!file ? <div className="drop-zone">
        <span className="drop-symbol"><FileImage size={25} strokeWidth={1.55} aria-hidden="true" /></span>
        <p className="drop-title">Drop or paste a PDF here</p>
        <button type="button" className="button primary choose" aria-describedby="pdf-drop-hint" disabled={busy} onClick={() => picker.current?.click()}>Select PDF</button>
        <p className="drop-hint" id="pdf-drop-hint">Up to 40 MB and 200 pages</p>
      </div> : <div className="workspace-previews">
        {current ? <Preview blob={current.result.blob} info={current.result} title={`Page ${current.page}`} densityDpi={current.result.densityDpi} /> :
          <p className="preview-empty">Converted pages will appear here.</p>}
        {results.length > 1 && <ul className="batch-list" aria-label="Converted pages">
          {results.map(({ page, result }) => <li key={page}>
            <button type="button" className="batch-name" aria-pressed={page === current?.page} onClick={() => setSelected(page)}>Preview page {page}</button>
            <Download compact blob={result.blob} name={pageName(file.name, page)}>{`Download page ${page}`}</Download>
          </li>)}
        </ul>}
        {!!pageErrors.length && <ul className="alert" role="alert">{pageErrors.map((message) => <li key={message}>{message}</li>)}</ul>}
      </div>}
      <form id={formId} className="settings" onSubmit={convert}>
        <fieldset disabled={busy}>
          <legend className="settings-title">PDF settings</legend>
          <label>Resolution
            <select value={dpi} onChange={(event) => setDpi(Number(event.target.value) as PdfDpi)}>
              <option value="72">72 DPI</option><option value="150">150 DPI</option><option value="300">300 DPI</option>
            </select>
          </label>
          {file && <div className="field-pair">
            <label>First page<input id="pdf-first-page" type="number" min="1" max={pages} required value={from} onChange={(event) => setFrom(event.target.value)} /></label>
            <label>Last page<input type="number" min="1" max={pages} required value={to} onChange={(event) => setTo(event.target.value)} /></label>
          </div>}
          <p className="field-note">Choose up to 20 pages per conversion.</p>
        </fieldset>
      </form>
    </div>
    <WorkspaceActions status={!busy && settingsChanged ? "Settings changed. Convert the PDF again to update the downloads." : status}
      error={error}
      cancel={busy ? () => active.current?.abort() : undefined}>
      {!busy && file && <>
        <button type="submit" form={formId} className={`button ${results.length ? "secondary" : "primary"}`}>Convert PDF</button>
        {current && results.length === 1 && <Download blob={current.result.blob} name={pageName(file.name, current.page)}>{`Download page ${current.page}`}</Download>}
        {results.length > 1 && (zip ? <Download blob={zip} name="pictaper-pdf-pages.zip">Download ZIP</Download> :
          <button type="button" className="button primary" onClick={prepareZip}><Layers size={17} aria-hidden="true" />Prepare ZIP</button>)}
      </>}
    </WorkspaceActions>
  </div>;
}
