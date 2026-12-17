"use client";

import { Plus, Search, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./karaui-faq-section.css";

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const SPRING_SWAP = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const;

export const SPRING_LAYOUT = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const;

export interface FaqItem {
  id: string;
  question: string;
  answer: ReactNode;
  searchText?: string;
}

export interface KaraFaqSectionProps {
  items: FaqItem[];
  eyebrow?: ReactNode;
  heading?: ReactNode;
  description?: ReactNode;
  type?: "single" | "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyState?: (query: string) => ReactNode;
  cta?: ReactNode;
  footer?: ReactNode;
  deepLink?: boolean;
  className?: string;
  initialVisibleCount?: number;
}

const PANEL_TRANSITION: Transition = { duration: 0.32, ease: EASE_OUT };
const PANEL_EXIT_TRANSITION: Transition = { duration: 0.22, ease: EASE_OUT };

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlight(text: string, query: string): ReactNode {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, "gi"));
  const lower = q.toLowerCase();
  let offset = 0;
  return parts.map((part) => {
    const key = `${offset}-${part}`;
    offset += part.length;
    return part.toLowerCase() === lower ? (
      <mark key={key} className="karaui-faq-mark">
        {part}
      </mark>
    ) : (
      part
    );
  });
}

function matches(item: FaqItem, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const answerText = typeof item.answer === "string" ? item.answer : (item.searchText ?? "");
  return item.question.toLowerCase().includes(q) || answerText.toLowerCase().includes(q);
}

export function KaraFaqSection({
  items,
  eyebrow = "FAQ",
  heading = "Frequently asked questions",
  description,
  type = "single",
  value,
  defaultValue = [],
  onValueChange,
  searchable = false,
  searchPlaceholder = "Search questions",
  emptyState,
  cta,
  footer,
  deepLink = false,
  className,
  initialVisibleCount,
}: KaraFaqSectionProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const [internal, setInternal] = useState<string[]>(defaultValue);
  const open = value ?? internal;
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [hashTarget, setHashTarget] = useState<string | null>(null);

  const setOpen = useCallback(
    (next: string[]) => {
      if (value === undefined) setInternal(next);
      onValueChange?.(next);
    },
    [value, onValueChange],
  );

  const toggle = useCallback(
    (id: string) => {
      const isOpen = open.includes(id);
      const next = isOpen
        ? open.filter((x) => x !== id)
        : type === "single"
          ? [id]
          : [...open, id];
      setOpen(next);
      if (deepLink && !isOpen && typeof window !== "undefined") {
        window.history.replaceState(null, "", `#${id}`);
      }
    },
    [open, type, setOpen, deepLink],
  );

  const latest = useRef({ open, type, setOpen, reduce });
  latest.current = { open, type, setOpen, reduce };

  useEffect(() => {
    if (!deepLink) return;
    const openFromHash = () => {
      let id: string;
      try { id = decodeURIComponent(window.location.hash.slice(1)); }
      catch { return; }
      const index = items.findIndex(item => item.id === id);
      if (index < 0) return;
      if (initialVisibleCount !== undefined && index >= initialVisibleCount) setShowAll(true);
      setQuery("");
      const { open: current, type: mode, setOpen: set } = latest.current;
      if (!current.includes(id)) set(mode === "single" ? [id] : [...current, id]);
      setHashTarget(id);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [deepLink, items, initialVisibleCount]);

  useEffect(() => {
    if (!hashTarget) return;
    document.getElementById(hashTarget)?.scrollIntoView({
      block: "start",
      behavior: reduce ? "instant" : "smooth",
    });
    setHashTarget(null);
  }, [hashTarget, reduce]);

  const visibleCount = initialVisibleCount ?? items.length;
  const limited = !showAll && !query.trim() && visibleCount < items.length;
  const filtered = useMemo(() => items.filter((item) => matches(item, query)), [items, query]);
  const layoutTransition = reduce ? { duration: 0 } : SPRING_LAYOUT;

  return (
    <div className={cn("karaui-faq", className)}>
      <div className="karaui-faq-grid">
        <div className="karaui-faq-aside">
          <div className="karaui-faq-header">
            {eyebrow ? <p className="karaui-faq-eyebrow">{eyebrow}</p> : null}
            {heading ? <h2 className="karaui-faq-heading">{heading}</h2> : null}
            {description ? <p className="karaui-faq-desc">{description}</p> : null}
          </div>

          {searchable ? (
            <div className="karaui-faq-search">
              <label htmlFor={`${baseId}-search`} className="sr-only">
                {searchPlaceholder}
              </label>
              <Search aria-hidden className="karaui-faq-search-icon" />
              <input
                id={`${baseId}-search`}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                autoComplete="off"
                className="karaui-faq-input"
              />
              <AnimatePresence initial={false}>
                {query ? (
                  <motion.button
                    key="clear"
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
                    transition={SPRING_SWAP}
                    className="karaui-faq-clear"
                  >
                    <X className="size-3.5" size={14} />
                  </motion.button>
                ) : null}
              </AnimatePresence>
              <p aria-live="polite" className="sr-only">
                {query ? `${filtered.length} of ${items.length} questions shown` : ""}
              </p>
            </div>
          ) : null}
        </div>

        <div className="karaui-faq-main">
          <motion.div layoutRoot className="karaui-faq-list" id={`${baseId}-faq-list`}>
            <AnimatePresence initial={false} mode="popLayout">
              {filtered.map((item, index) => (
                <FaqRow
                  key={item.id}
                  hidden={limited && index >= visibleCount}
                  item={item}
                  baseId={baseId}
                  open={open.includes(item.id)}
                  query={query}
                  deepLink={deepLink}
                  reduce={reduce}
                  layoutTransition={layoutTransition}
                  onToggle={() => toggle(item.id)}
                />
              ))}
              {filtered.length === 0 ? (
                <motion.div
                  key="empty"
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="karaui-faq-empty"
                >
                  {emptyState ? (
                    emptyState(query)
                  ) : (
                    <>
                      No questions match &ldquo;{query.trim()}&rdquo;.{" "}
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        className="karaui-faq-empty-clear"
                      >
                        Clear search
                      </button>
                    </>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </motion.div>
          {limited ? <button className="button-secondary karaui-faq-more" type="button"
            aria-expanded={false} aria-controls={`${baseId}-faq-list`}
            onClick={() => {
              setShowAll(true);
              requestAnimationFrame(() => document.getElementById(`${baseId}-${items[visibleCount].id}-trigger`)?.focus());
            }}>Show more <span aria-hidden="true">→</span></button> : null}
          {footer ? <div className="karaui-faq-footer">{footer}</div> : null}
        </div>

        {cta ? <div className="karaui-faq-cta">{cta}</div> : null}
      </div>
    </div>
  );
}

function FaqRow({
  item,
  baseId,
  open,
  query,
  deepLink,
  reduce,
  layoutTransition,
  onToggle,
  hidden,
}: {
  item: FaqItem;
  baseId: string;
  open: boolean;
  query: string;
  deepLink: boolean;
  reduce: boolean | null;
  layoutTransition: Transition;
  onToggle: () => void;
  hidden: boolean;
}) {
  const triggerId = `${baseId}-${item.id}-trigger`;
  const panelId = `${baseId}-${item.id}-panel`;

  return (
    <motion.div
      layout="position"
      hidden={hidden}
      id={deepLink ? item.id : undefined}
      initial={{ opacity: 0, scale: reduce ? 1 : 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{
        opacity: 0,
        scale: reduce ? 1 : 0.97,
        transition: { duration: 0.15, ease: EASE_OUT },
      }}
      transition={{ layout: layoutTransition, duration: 0.22, ease: EASE_OUT }}
      data-state={open ? "open" : "closed"}
      className={cn("karaui-faq-row", open && "is-open")}
    >
      <h3 className="karaui-faq-q">
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="karaui-faq-trigger"
        >
          <span className="karaui-faq-q-text">{highlight(item.question, query)}</span>
          <motion.span
            aria-hidden
            initial={false}
            animate={{ rotate: open ? 45 : 0 }}
            transition={reduce ? { duration: 0 } : SPRING_SWAP}
            className={cn("karaui-faq-plus", open && "is-open")}
          >
            <Plus size={14} />
          </motion.span>
        </button>
      </h3>
      <motion.div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        inert={!open}
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={
          reduce
            ? { duration: 0 }
            : open
              ? PANEL_TRANSITION
              : PANEL_EXIT_TRANSITION
        }
        className="karaui-faq-panel"
      >
        <div className="karaui-faq-answer">
          {typeof item.answer === "string" ? highlight(item.answer, query) : item.answer}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default KaraFaqSection;
