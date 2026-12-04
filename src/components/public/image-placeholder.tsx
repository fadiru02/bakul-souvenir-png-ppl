import { ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type ImagePlaceholderProps = {
  className?: string;
  label?: string;
  src?: string;
  compact?: boolean;
  /** @deprecated kept for backward compatibility; visual is now Figma-aligned. */
  variant?: "warm" | "teal" | "sage" | "dark";
};

export function ImagePlaceholder({
  className,
  label,
  src,
  compact = false,
}: ImagePlaceholderProps) {
  if (src) {
    return (
      <div className={cn("placeholder-visual has-image", className)}>
        <img src={src} alt={label ?? "Contoh visual"} loading="lazy" />
        {label ? (
          compact ? (
            <span className="sr-only">{label}</span>
          ) : (
            <span>Contoh visual</span>
          )
        ) : null}
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={label ?? "Image placeholder"}
      className={cn("placeholder-visual text-clay/70", className)}
    >
      <span className={cn(compact && "sr-only")}>
        <ImageIcon className="size-4" aria-hidden="true" />
        {label ?? "Image"}
      </span>
      <span className="sr-only">Boilerplate image placeholder</span>
    </div>
  );
}