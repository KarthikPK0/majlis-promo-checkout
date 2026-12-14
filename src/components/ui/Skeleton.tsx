import type { CSSProperties } from "react";

export type SkeletonVariant = "text" | "rectangular" | "rounded" | "circular";

type SkeletonProps = {
  variant?: SkeletonVariant;
  width?: number | string;
  height?: number | string;
  className?: string;
};

const variantClasses: Record<SkeletonVariant, string> = {
  text: "rounded-md",
  rectangular: "rounded-none",
  rounded: "rounded-xl",
  circular: "rounded-full",
};

export function Skeleton({
  variant = "rounded",
  width,
  height,
  className = "",
}: SkeletonProps) {
  const style: CSSProperties = {};
  if (width !== undefined) {
    style.width = typeof width === "number" ? `${width}px` : width;
  }
  if (height !== undefined) {
    style.height = typeof height === "number" ? `${height}px` : height;
  }

  return (
    <span
      aria-hidden="true"
      style={style}
      className={`majlis-shimmer block ${variantClasses[variant]} ${className}`.trim()}
    />
  );
}
