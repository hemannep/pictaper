import type { InspectedImage, Job, Result, WorkerResponse } from "./types";

export function runJob(job: Job & { action: "inspect" }, signal: AbortSignal, progress: (message: string) => void): Promise<InspectedImage>;
export function runJob(job: Job & { action: "process" }, signal: AbortSignal, progress: (message: string) => void): Promise<Result>;
export function runJob(job: Job, signal: AbortSignal, progress: (message: string) => void): Promise<InspectedImage | Result> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../../workers/image.worker.ts", import.meta.url), { type: "module" });
    const done = () => {
      worker.terminate();
      signal.removeEventListener("abort", abort);
    };
    const abort = () => {
      done();
      reject(signal.reason);
    };
    worker.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.type === "progress") {
        progress(data.message);
        return;
      }
      done();
      if (data.type === "error") reject(new Error(data.message));
      else resolve(data.type === "info" ? data.info : data.result);
    };
    const failed = () => {
      done();
      reject(new Error("The image worker stopped. Try a smaller image or reopen the tool."));
    };
    worker.onerror = failed;
    worker.onmessageerror = failed;
    signal.addEventListener("abort", abort, { once: true });
    worker.postMessage(job);
  });
}

export function makeZip(files: { name: string; blob: Blob }[], signal: AbortSignal): Promise<Blob> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../../workers/zip.worker.ts", import.meta.url), { type: "module" });
    const done = () => {
      worker.terminate();
      signal.removeEventListener("abort", abort);
    };
    const abort = () => { done(); reject(signal.reason); };
    const failed = () => { done(); reject(new Error("Could not create the ZIP. Individual downloads are available.")); };
    worker.onmessage = ({ data }: MessageEvent<Blob | null>) => {
      if (!data) return failed();
      done();
      resolve(data);
    };
    worker.onerror = failed;
    worker.onmessageerror = failed;
    signal.addEventListener("abort", abort, { once: true });
    worker.postMessage(files);
  });
}
