"use client";
import { useEffect, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const scramble = (s: string) => s.replace(/\S/g, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);

/** Text that resolves from ciphertext-looking noise into the real string once, on mount. */
export function Unscramble({ text, run = true }: { text: string; run?: boolean }) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = run && !reduce;
  const [out, setOut] = useState(animate ? scramble(text) : text);

  useEffect(() => {
    if (!animate) {
      setOut(text);
      return undefined;
    }
    let i = 0;
    const step = Math.max(1, Math.ceil(text.length / 16));
    const t = setInterval(() => {
      i += step;
      setOut(text.slice(0, i) + scramble(text.slice(i)));
      if (i >= text.length) clearInterval(t);
    }, 35);
    return () => clearInterval(t);
  }, [text, animate]);

  return <>{out}</>;
}
