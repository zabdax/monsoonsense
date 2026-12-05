/**
 * The MonsoonSense mark, "Season Stack": three slices of an overview tower,
 * newest (white) on top, early-onset dark blue at the base. Outline follows currentColor,
 * so the mark works on the white sheet and on black. Keep in step with app/icon.svg.
 */
export function Mark({
  size = 44,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
    >
      <path d="M10 44v6a22 7 0 0 0 44 0v-6" fill="#0B4F7A" />
      <ellipse cx="32" cy="44" rx="22" ry="7" fill="#0B4F7A" />
      <path d="M10 31v6a22 7 0 0 0 44 0v-6" fill="#9DC4D8" />
      <ellipse cx="32" cy="31" rx="22" ry="7" fill="#9DC4D8" />
      <path d="M10 18v6a22 7 0 0 0 44 0v-6" fill="#FFFFFF" />
      <ellipse cx="32" cy="18" rx="22" ry="7" fill="#FFFFFF" />
    </svg>
  );
}
