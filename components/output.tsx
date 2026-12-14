"use client";

import { ArrowDownToLine, LockKeyhole } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { displayBytes } from "@/lib/image/files";
import { extensions, type ImageInfo } from "@/lib/image/types";

export function Download({ blob, name, children, compact = false }: {
  blob: Blob; name: string; children: string; compact?: boolean;
}) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    // The preview uses the image MIME. The download URL requests file handling.
    const url = URL.createObjectURL(blob.slice(0, blob.size, "application/octet-stream"));
    const element = link.current;
    element?.setAttribute("href", url);
    if (element) element.hidden = false;
    return () => {
      element?.removeAttribute("href");
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  return <a hidden ref={link} download={name} className={compact ? "button secondary compact" : "button primary"}><ArrowDownToLine size={17} aria-hidden="true" />{children}</a>;
}

export function Preview({ blob, info, title, densityDpi }: { blob: Blob; info: ImageInfo; title: string; densityDpi?: number }) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    const element = preview.current;
    element?.setAttribute("src", url);
    return () => {
      element?.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  return <figure className="preview">
    {/* User images use revocable local object URLs. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className="preview-image"><img ref={preview} alt={`${title} preview`} width={info.width} height={info.height} /></div>
    <figcaption><strong>{title}</strong><span>{info.width} × {info.height} px</span>
      <span>{extensions[info.format].toUpperCase()} · {displayBytes(info.bytes)}</span>
      {info.bytes >= 1000 && <small>{info.bytes.toLocaleString("en-US")} bytes</small>}
      {densityDpi !== undefined && <span>{densityDpi.toLocaleString("en-US")} DPI saved</span>}
    </figcaption>
  </figure>;
}

export function WorkspaceActions({ status, error, cancel, children }: {
  status: string;
  error?: string;
  cancel?: () => void;
  children?: ReactNode;
}) {
  return <div className="workspace-bottom" data-active={!!(children || cancel)}>
    <div className="workspace-feedback">
      <span className="local-note" hidden={!!(status || error)}><LockKeyhole size={15} aria-hidden="true" /> Files stay on your device</span>
      <span className="status" role="status">{status}</span>
      {error && <p className="workspace-error" role="alert">{error}</p>}
    </div>
    {(children || cancel) && <div className="workspace-controls">
      {cancel && <button type="button" className="button secondary compact" onClick={cancel}>Cancel</button>}
      {children}
    </div>}
  </div>;
}

