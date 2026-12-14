"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { ImageInfo, Mode, OutputFormat, Settings } from "@/lib/image/types";
import { byteLimit, targetPresets } from "@/lib/image/files";
import { scaledSize } from "@/lib/image/geometry";
import { MAX_DPI, physicalSizeToPixels, type PhysicalUnit } from "@/lib/image/density";
import type { Tool } from "@/lib/registry";

type SizeUnit = "pixels" | "percent" | "physical";
const defaults = {
  width: "", height: "", percent: "50", sizeUnit: "pixels" as SizeUnit, lock: true, mode: "fit" as Mode,
  physicalWidth: "", physicalHeight: "", physicalUnit: "in" as PhysicalUnit, dpi: "300", saveDpi: false,
  upscale: false, format: "original" as OutputFormat, quality: 85, limit: "", limitUnit: "KB" as "KB" | "MB",
  background: "#ffffff", transparentPadding: true,
};
type Preferences = typeof defaults;
const SettingsContext = createContext<{ options: Preferences; update: (value: Partial<Preferences>) => void; reset: () => void } | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState(defaults);
  return <SettingsContext value={{
    options,
    update: (value) => setOptions((before) => ({ ...before, ...value })),
    reset: () => setOptions(defaults),
  }}>{children}</SettingsContext>;
}

export function useOptions() {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("Settings provider is missing.");
  return value;
}

function LimitPresets() {
  const { options, update } = useOptions();
  return <div className="presets" aria-label="Maximum file size presets">
    {targetPresets.map((kb) => {
      const limit = String(kb === 1000 ? 1 : kb);
      const limitUnit = kb === 1000 ? "MB" : "KB";
      return <button key={kb} className="chip" type="button"
        aria-pressed={options.limit === limit && options.limitUnit === limitUnit}
        onClick={() => update({ limit, limitUnit })}>
        {kb === 1000 ? "1 MB" : `${kb} KB`}
      </button>;
    })}
  </div>;
}

export const defaultEdit = { left: "0", top: "0", cropWidth: "", cropHeight: "", rotation: "90", flip: "horizontal", smartMode: "fill" };
export type Edit = typeof defaultEdit;

function pairedDimension(value: string, scale: number, physical: boolean) {
  const paired = Number(value) * scale;
  if (paired <= 0 || !Number.isFinite(paired)) return "";
  return String(physical ? Number(paired.toPrecision(8)) : Math.max(1, Math.round(paired)));
}

function completeDimensions(width: string, height: string, source: ImageInfo | undefined, physical = false) {
  if (!source || !!width === !!height) return { width, height };
  return width ? { width, height: pairedDimension(width, source.height / source.width, physical) } :
    { width: pairedDimension(height, source.width / source.height, physical), height };
}

export function buildSettings(tool: Tool, options: Preferences, edit: Edit, info?: ImageInfo): Settings {
  const { kind } = tool;
  const {
    width, height, percent, sizeUnit, mode, upscale, format, quality, limit, limitUnit, background, transparentPadding,
  } = options;
  const settings: Settings = {
    format: tool.to ?? (kind === "smart" && format === "original" ? "image/jpeg" : format),
    quality: quality / 100, background, transparentPadding,
  };
  if (kind === "compress" || kind === "smart") {
    settings.maxBytes = byteLimit(limit, limitUnit);
    if (kind === "smart" && settings.maxBytes === undefined) throw new Error("Set the maximum file size for Smart Fit.");
  }
  if (kind === "resize" || kind === "smart") {
    const lockSource = kind === "resize" && !tool.batch && options.lock ? info : undefined;
    if (sizeUnit === "percent" && kind === "resize") {
      const scale = Number(percent) / 100;
      if (!info || scale <= 0 || !Number.isFinite(scale)) throw new Error("Enter a positive scale percentage.");
      if (!upscale && scale > 1) throw new Error("Enable enlargement to scale above 100%.");
      settings.resize = { ...scaledSize(info, scale), mode: "fit", upscale };
    } else if (kind === "resize" && sizeUnit === "physical") {
      const dpi = Number(options.dpi);
      const physical = completeDimensions(options.physicalWidth, options.physicalHeight, lockSource, true);
      const pixels = physicalSizeToPixels({ width: Number(physical.width), height: Number(physical.height) }, options.physicalUnit, dpi);
      settings.resize = { ...pixels, mode, upscale };
      if (options.saveDpi) settings.densityDpi = dpi;
    } else {
      if ((!width || !height) && (kind === "smart" || tool.batch)) throw new Error("Enter both width and height.");
      const draft = completeDimensions(width, height, lockSource);
      settings.resize = {
        width: Number(draft.width || info?.width), height: Number(draft.height || info?.height),
        mode: kind === "smart" ? edit.smartMode as "fill" | "pad" : mode, upscale,
      };
    }
  }
  if (kind === "crop") {
    settings.crop = {
      x: Number(edit.left), y: Number(edit.top),
      width: Number(edit.cropWidth || (info ? info.width - Number(edit.left) : undefined)),
      height: Number(edit.cropHeight || (info ? info.height - Number(edit.top) : undefined)),
    };
  }
  if (kind === "rotate") settings.rotation = Number(edit.rotation) as 90 | 180 | 270;
  if (kind === "flip") settings.flip = edit.flip as "horizontal" | "vertical";
  return settings;
}

export function SettingsFields({ tool, info, edit, setEdit }: {
  tool: Tool;
  info?: ImageInfo;
  edit: Edit;
  setEdit: (edit: Edit) => void;
}) {
  const { options, update } = useOptions();
  const { kind } = tool;
  const resize = kind === "resize" || kind === "smart";
  const percentage = kind === "resize" && options.sizeUnit === "percent";
  const physical = kind === "resize" && options.sizeUnit === "physical";
  const mode = kind === "smart" ? edit.smartMode : options.mode;
  const output = tool.to ?? (kind === "smart" && options.format === "original" ? "image/jpeg" : options.format);
  const actual = output === "original" ? info?.format : output;
  const padding = resize && !percentage && mode === "pad";
  const needsExactSize = kind === "smart" || !!tool.batch;
  const mayUseJpeg = actual === "image/jpeg" || (output === "original" && tool.batch);
  const allowQuality = actual !== "image/png" || (output === "original" && tool.batch);
  const lockSource = kind === "resize" && !tool.batch && options.lock ? info : undefined;
  const dimensions = completeDimensions(options.width, options.height, lockSource);
  const printDimensions = completeDimensions(options.physicalWidth, options.physicalHeight, lockSource, true);
  const setSize = (axis: "width" | "height", value: string) => {
    const fields = physical
      ? { width: "physicalWidth", height: "physicalHeight" } as const
      : { width: "width", height: "height" } as const;
    const draft: Partial<Preferences> = { [fields[axis]]: value };
    if (lockSource) {
      const other = axis === "width" ? "height" : "width";
      draft[fields[other]] = pairedDimension(value, lockSource[other] / lockSource[axis], physical);
    }
    update(draft);
  };
  const updatePhysicalUnit = (physicalUnit: PhysicalUnit) => {
    if (physicalUnit === options.physicalUnit) return;
    const factor = physicalUnit === "cm" ? 2.54 : 1 / 2.54;
    const convert = (value: string) => value ? String(Number((Number(value) * factor).toPrecision(8))) : "";
    update({
      physicalUnit,
      physicalWidth: convert(options.physicalWidth),
      physicalHeight: convert(options.physicalHeight),
    });
  };
  let requestedPixels: string | undefined;
  if (physical && printDimensions.width && printDimensions.height && options.dpi) {
    try {
      const { width, height } = physicalSizeToPixels(
        { width: Number(printDimensions.width), height: Number(printDimensions.height) },
        options.physicalUnit, Number(options.dpi),
      );
      requestedPixels = `${width.toLocaleString("en-US")} × ${height.toLocaleString("en-US")} px requested`;
    } catch {
      // The form reports invalid dimensions on submission.
    }
  }
  const targetSize = kind === "compress" || kind === "smart";
  return <>
    {resize && <fieldset className={kind === "resize" ? "resize-dimensions" : undefined}>
      <legend className={kind === "resize" ? "sr-only" : undefined}>Dimensions</legend>
      {kind === "resize" && <label>Size unit
        <select value={options.sizeUnit} onChange={(event) => update({ sizeUnit: event.target.value as SizeUnit })}>
          <option value="pixels">Pixels</option><option value="percent">Percentage</option>
          <option value="physical">Print dimensions</option>
        </select>
      </label>}
      {percentage ? <label>Scale (%)
        <input type="number" min="0.01" step="any" required value={options.percent} onChange={(event) => update({ percent: event.target.value })} />
      </label> : <>
        {physical ? <>
          <div className="field-pair">
            <label>Physical unit
              <select value={options.physicalUnit} onChange={(event) => updatePhysicalUnit(event.target.value as PhysicalUnit)}>
                <option value="in">Inches</option><option value="cm">Centimeters</option>
              </select>
            </label>
            <label>DPI
              <input type="number" min="1" max={MAX_DPI} step="1" required value={options.dpi}
                onChange={(event) => update({ dpi: event.target.value })} />
            </label>
          </div>
          <div className="field-pair">
            <label>Width ({options.physicalUnit})
              <input type="number" min="0.000001" step="any" required={!printDimensions.width}
                placeholder={printDimensions.width} value={options.physicalWidth}
                onChange={(event) => setSize("width", event.target.value)} />
            </label>
            <label>Height ({options.physicalUnit})
              <input type="number" min="0.000001" step="any" required={!printDimensions.height}
                placeholder={printDimensions.height} value={options.physicalHeight}
                onChange={(event) => setSize("height", event.target.value)} />
            </label>
          </div>
          <p className="field-note" aria-live="polite">{requestedPixels ?? "Physical dimensions round to the nearest pixel."}</p>
        </> : <div className="field-pair">
          <label>Width (px)<input type="number" min="1" max="8192" step="1" required={needsExactSize}
            placeholder={dimensions.width || info?.width.toString() || (needsExactSize ? undefined : "Auto")} value={options.width}
            onChange={(event) => setSize("width", event.target.value)} /></label>
          <label>Height (px)<input type="number" min="1" max="8192" step="1" required={needsExactSize}
            placeholder={dimensions.height || info?.height.toString() || (needsExactSize ? undefined : "Auto")} value={options.height}
            onChange={(event) => setSize("height", event.target.value)} /></label>
        </div>}
        {kind === "resize" && !tool.batch && <label className="check"><input type="checkbox" checked={options.lock}
          onChange={(event) => update({ lock: event.target.checked })} /> Lock original aspect ratio</label>}
        <label>Resize mode
          <select value={mode} onChange={(event) => kind === "smart"
            ? setEdit({ ...edit, smartMode: event.target.value })
            : update({ mode: event.target.value as Mode })}>
            {kind !== "smart" && <option value="fit">Fit within bounds</option>}
            <option value="fill">Fill and crop</option>
            <option value="pad">Pad to exact size</option>
            {kind !== "smart" && <option value="stretch">Stretch to exact size</option>}
          </select>
        </label>
      </>}
      <label className="check"><input type="checkbox" checked={options.upscale}
        onChange={(event) => update({ upscale: event.target.checked })} /> Allow enlargement</label>
    </fieldset>}
    {kind === "crop" && <fieldset>
      <legend>Crop rectangle</legend>
      <div className="field-pair">
        <label>Left (px)<input type="number" min="0" step="1" required value={edit.left}
          onChange={(event) => setEdit({ ...edit, left: event.target.value })} /></label>
        <label>Top (px)<input type="number" min="0" step="1" required value={edit.top}
          onChange={(event) => setEdit({ ...edit, top: event.target.value })} /></label>
        <label>Crop width (px)<input type="number" min="1" step="1" value={edit.cropWidth}
          placeholder={String(info ? Math.max(0, info.width - Number(edit.left)) : "")}
          onChange={(event) => setEdit({ ...edit, cropWidth: event.target.value })} /></label>
        <label>Crop height (px)<input type="number" min="1" step="1" value={edit.cropHeight}
          placeholder={String(info ? Math.max(0, info.height - Number(edit.top)) : "")}
          onChange={(event) => setEdit({ ...edit, cropHeight: event.target.value })} /></label>
      </div>
    </fieldset>}
    {kind === "rotate" && <label>Clockwise rotation
      <select value={edit.rotation} onChange={(event) => setEdit({ ...edit, rotation: event.target.value })}>
        <option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option>
      </select>
    </label>}
    {kind === "flip" && <label>Flip direction
      <select value={edit.flip} onChange={(event) => setEdit({ ...edit, flip: event.target.value })}>
        <option value="horizontal">Horizontal</option><option value="vertical">Vertical</option>
      </select>
    </label>}
    {targetSize && <fieldset>
      <legend>File size</legend>
      <div className="field-pair">
        <label>Maximum file size{kind === "compress" && " (optional)"}
          <input type="number" min="0.000001" step="any" required={kind === "smart"} value={options.limit}
            onChange={(event) => update({ limit: event.target.value })} />
        </label>
        <label>Size unit<select value={options.limitUnit} onChange={(event) => update({ limitUnit: event.target.value as "KB" | "MB" })}>
          <option>KB</option><option>MB</option>
        </select></label>
      </div>
      {kind === "compress" && <LimitPresets />}
      <p className="field-note">1 KB = 1,000 bytes · 1 MB = 1,000,000 bytes</p>
    </fieldset>}
    {(kind !== "resize" || info) && <fieldset>
      <legend>Output</legend>
      {!tool.to && <label>Output format
        <select value={output} onChange={(event) => update({ format: event.target.value as OutputFormat })}>
          {kind !== "smart" && <option value="original">Same as input</option>}
          <option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option>
        </select>
      </label>}
      {allowQuality && <label>Quality ({options.quality}%)
        <input type="range" min="1" max="100" value={options.quality}
          onChange={(event) => update({ quality: Number(event.target.value) })} />
        {output === "original" && tool.batch && <small>Applies to JPG and WebP outputs.</small>}
      </label>}
      {!allowQuality && <p className="field-note">PNG uses lossless pixel encoding.</p>}
      {physical && <>
        <label className="check">
          <input type="checkbox" checked={options.saveDpi} onChange={(event) => update({ saveDpi: event.target.checked })} />
          Save the DPI tag in JPG or PNG
        </label>
        <p className="field-note">{options.saveDpi && actual === "image/webp"
          ? "Choose JPG or PNG to save DPI information."
          : "The optional tag records print density. Pixel dimensions are set above."}</p>
      </>}
      {!!padding && actual !== "image/jpeg" && <label className="check">
        <input type="checkbox" checked={options.transparentPadding} onChange={(event) => update({ transparentPadding: event.target.checked })} />
        Transparent padding for PNG and WebP
      </label>}
      {(mayUseJpeg || (padding && !options.transparentPadding)) && <label>Background color
        <input type="color" value={options.background} onChange={(event) => update({ background: event.target.value })} />
        {mayUseJpeg && <small>JPG fills transparent pixels with this color.</small>}
      </label>}
    </fieldset>}
    {(kind === "smart" || kind === "metadata") && <p className="field-note">The downloaded copy removes EXIF, GPS, XMP, and comments.</p>}
  </>;
}
