/** Hairline icons drawn at 1px to match the HUD rules. */
type IconProps = { className?: string; size?: number };

export function ArrowRight({ className, size = 12 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1 6h9.5M7 2.5 10.5 6 7 9.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function ArrowUpRight({ className, size = 11 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 11 11" aria-hidden="true">
      <path d="M2 9 9 2M3.5 2H9v5.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function DoubleChevron({ direction, className }: { direction: "left" | "right"; className?: string }) {
  const d = direction === "left" ? "M7 2 3 7l4 5M12 2 8 7l4 5" : "M3 2l4 5-4 5M8 2l4 5-4 5";
  return (
    <svg className={className} width="15" height="14" viewBox="0 0 15 14" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function Close({ className, size = 12 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function Copy({ className, size = 12 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M8.5 1.5h-7v7" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function Check({ className, size = 12 }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M1.5 6.5 4.5 9.5 10.5 2.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
