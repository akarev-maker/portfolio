import { useEffect, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Close } from "./icons";

/**
 * Full-height panel on the right. The gallery stays mounted behind it and
 * dims; the camera slides so the sculpture stays visible on the left.
 */
export function Drawer({
  labelledBy,
  widthClass,
  onClose,
  children,
}: {
  labelledBy: string;
  widthClass: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const panel = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab" || !panel.current) return;
    const focusable = panel.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <motion.aside
      ref={panel}
      data-scroll-lock
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      initial={reduced ? { opacity: 0 } : { opacity: 0, x: 56 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: 40 }}
      transition={{ duration: reduced ? 0.15 : 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`drawer-scroll pointer-events-auto absolute inset-y-0 right-0 z-20 w-full overflow-y-auto border-l border-[var(--rule)] bg-[rgba(9,10,12,0.94)] outline-none backdrop-blur-[3px] ${widthClass}`}
    >
      <div className="sticky top-0 z-10 flex justify-end bg-gradient-to-b from-[rgba(9,10,12,0.96)] to-transparent px-5 pb-6 pt-5 md:px-9">
        <button
          type="button"
          onClick={onClose}
          className="hud-label flex items-center gap-2.5 py-1.5 text-[var(--ink-dim)] transition-colors duration-300 hover:text-[var(--ink-bright)]"
        >
          Close
          <span className="telemetry hidden rounded-none border border-[var(--rule)] px-1.5 py-0.5 text-[9.5px] normal-case text-[var(--ink-faint)] sm:inline">
            Esc
          </span>
          <Close />
        </button>
      </div>
      <div className="-mt-10 px-5 pb-14 md:px-9">{children}</div>
    </motion.aside>
  );
}
