"use client";

import Lenis from "lenis";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  type ElementType,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

// Scroll-driven text motion for the landing and farmer pages. Every effect runs once,
// when its element first scrolls into view, and is skipped under reduced motion.

const EASE = [0.16, 1, 0.3, 1] as const;

const word: Variants = {
  hidden: { y: "105%", opacity: 0, filter: "blur(6px)" },
  shown: {
    y: "0%",
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: EASE },
  },
};

/**
 * A heading whose words rise one after another out of a mask, like a line of type
 * being set. Splits on spaces only, so Bangla conjuncts stay whole. Pass `lines`
 * for explicit line breaks.
 */
export function RevealText({
  text,
  lines,
  as: Tag = "h2",
  className,
  delay = 0,
  stagger = 0.06,
  onLoad = false,
}: {
  text?: string;
  lines?: string[];
  as?: ElementType;
  className?: string;
  delay?: number;
  stagger?: number;
  /** Animate on mount instead of on scroll (for the hero). */
  onLoad?: boolean;
}) {
  const reduce = useReducedMotion();
  const rows = lines ?? [text ?? ""];
  const label = rows.join(" ");
  if (reduce)
    return (
      <Tag className={className}>
        {rows.map((r, i) => (
          <span key={r} className="block">
            {r}
            {i < rows.length - 1 ? " " : null}
          </span>
        ))}
      </Tag>
    );
  let n = 0;
  return (
    <Tag className={className} aria-label={label}>
      <motion.span
        aria-hidden="true"
        className="block"
        initial="hidden"
        {...(onLoad
          ? { animate: "shown" }
          : {
              whileInView: "shown",
              viewport: { once: true, margin: "0px 0px -12% 0px" },
            })}
        transition={{ staggerChildren: stagger, delayChildren: delay }}
      >
        {rows.map((r) => (
          <span key={r} className="block">
            {r.split(/\s+/).map((w) => {
              n += 1;
              return (
                <span
                  key={`${w}-${n}`}
                  className="inline-block overflow-hidden pb-[0.12em] align-top -mb-[0.12em]"
                >
                  <motion.span variants={word} className="inline-block">
                    {w}
                  </motion.span>
                  &nbsp;
                </span>
              );
            })}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}

/** A block that fades and rises into place when it scrolls into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 28,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "p" | "li" | "section" | "figure";
}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  if (reduce) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }
  return (
    <M
      className={className}
      initial={{ opacity: 0, y, filter: "blur(4px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </M>
  );
}

/** A number that counts up from 0 the first time it is seen. `format` renders each frame. */
export function CountUp({
  to,
  format,
  duration = 1.6,
  className,
}: {
  to: number;
  format: (x: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [x, setX] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) {
      setX(to);
      return;
    }
    if (!seen) return;
    const c = animate(0, to, { duration, ease: EASE, onUpdate: setX });
    return () => c.stop();
  }, [seen, to, duration, reduce]);
  return (
    <span ref={ref} className={className}>
      {format(x)}
    </span>
  );
}

/**
 * Inertial smooth scrolling (Lenis) for the story pages. Native scrolling stays under
 * reduced motion and on touch screens, where the OS already scrolls smoothly.
 * In-page anchors glide too. Elements with `data-lenis-prevent` keep their own wheel.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      anchors: true,
      // Tables and lists that scroll sideways or inside a box keep their own scrolling.
      allowNestedScroll: true,
    });
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    document.documentElement.classList.add("lenis");
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      document.documentElement.classList.remove("lenis");
    };
  }, []);
  return null;
}

/**
 * Scroll reveals for whole pages whose markup we don't want to wrap piece by piece
 * (the research tool). Inside `selector`, headings rise out of a mask and blocks
 * (paragraphs, cards, figures, tables, charts) fade up as they scroll into view,
 * siblings a beat apart. Only content below the fold is hidden, so nothing that is
 * already on screen at load ever flashes; the first screen animates in with CSS
 * (see .page-enter in globals.css). Content that loads later is picked up too.
 * Marks are data attributes, which React leaves alone between renders.
 */
const TEXT = "h1, h2, h3";
// Lists of cards stagger card by card; other lists move as one block.
const BLOCK =
  ".card, figure, table, p, dl, ul:not(:has(.card)), ol:not(:has(.card)), canvas, svg, [data-reveal-block]";

export function AutoReveal({ selector = "main" }: { selector?: string }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector<HTMLElement>(selector);
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.dataset.shown = "";
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const fold = () => innerHeight * 0.92;
    const mark = (el: HTMLElement, kind: "text" | "up") => {
      if (el.dataset.reveal !== undefined) return;
      // Never hide what is already on screen, or anything inside something we animate.
      if (el.getBoundingClientRect().top < fold()) return;
      // Inside something that already animates, stay still, except a heading at
      // the top of a card, which is set just after its card arrives.
      const outer = el.parentElement?.closest<HTMLElement>("[data-reveal]");
      if (outer && !(kind === "text" && outer.matches(".card"))) return;
      // Skip tiny decorations (icons) and anything that opts out.
      if (el.closest("[data-no-reveal], dialog, nav")) return;
      if (kind === "up" && el.getBoundingClientRect().height < 18) return;
      el.dataset.reveal = kind;
      // A short stagger among siblings that enter together.
      const i = el.parentElement
        ? [...el.parentElement.children].indexOf(el)
        : 0;
      el.style.setProperty(
        "--reveal-delay",
        `${outer ? 160 : Math.min(i, 5) * 70}ms`,
      );
      io.observe(el);
    };
    // Document order visits outer elements first, so a card animates and its own
    // heading and paragraphs (inside it) are left alone.
    const scan = () => {
      for (const el of root.querySelectorAll<HTMLElement>(`${TEXT}, ${BLOCK}`))
        mark(el, el.matches(TEXT) ? "text" : "up");
    };
    // After the first layout, then whenever data-driven content arrives.
    const raf = requestAnimationFrame(scan);
    let queued = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(scan);
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(queued);
      mo.disconnect();
      io.disconnect();
      for (const el of root.querySelectorAll<HTMLElement>("[data-reveal]"))
        el.dataset.shown = "";
    };
  }, [selector]);
  return null;
}
