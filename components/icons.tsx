import {
  ArrowDownToLine, Crop, FlipHorizontal2, Images, Maximize, Minimize2, Repeat2,
  RotateCw, ScanLine, ShieldCheck, SlidersHorizontal,
} from "lucide-react";
import type { Tool } from "@/lib/registry";

const icons = {
  resize: Maximize, compress: Minimize2, smart: SlidersHorizontal, convert: Repeat2,
  crop: Crop, rotate: RotateCw, flip: FlipHorizontal2, metadata: ShieldCheck,
  inspect: ScanLine, batch: Images, download: ArrowDownToLine,
};

export function ToolIcon({ name, size = 20 }: { name: Tool["icon"] | "download"; size?: number }) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" size={size} strokeWidth={1.8} />;
}

export function Mark({ size = 34 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" rx="7" fill="#202020" />
    <path d="M9 23V11a2 2 0 0 1 2-2h7a4 4 0 0 1 0 8h-4" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 23h5a2 2 0 0 0 2-2v-2" stroke="#c6c6c6" strokeWidth="2.2" strokeLinecap="round" />
  </svg>;
}
