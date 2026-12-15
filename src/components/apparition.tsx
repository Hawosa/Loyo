"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Fait apparaître son contenu en douceur quand il entre à l'écran.
 * Sans JavaScript, ou si l'utilisateur réduit les animations, le contenu est simplement visible.
 */
export function Apparition({
  children,
  delai = 0,
  className = "",
  as: Balise = "div",
}: {
  children: ReactNode;
  delai?: number;
  className?: string;
  as?: "div" | "li";
}) {
  const ref = useRef<HTMLElement>(null);
  const [etat, setEtat] = useState<"visible" | "cache" | "revele">("visible");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setEtat("cache");
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setEtat("revele");
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const classes =
    etat === "cache"
      ? "translate-y-6 opacity-0"
      : etat === "revele"
        ? "translate-y-0 opacity-100 transition-[opacity,transform] duration-700 ease-out"
        : "";

  return (
    <Balise
      ref={ref as never}
      className={`${classes} ${className}`}
      style={etat === "revele" && delai ? { transitionDelay: `${delai}ms` } : undefined}
    >
      {children}
    </Balise>
  );
}
