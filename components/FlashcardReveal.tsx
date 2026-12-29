"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Volume2 } from "lucide-react";
import type { Flashcard as FlashcardType } from "@/lib/types";
import { Flashcard } from "@/components/FlashcardArt";

export function FlashcardReveal({
  card,
  onDone,
}: {
  card: FlashcardType;
  onDone: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);

  const speak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(`${card.term}. ${card.plain}`);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        e.stopPropagation();
        setFlipped((f) => !f);
        return;
      }
      if (e.key === "Enter" || e.key === "Escape") {
        if (
          e.key === "Enter" &&
          e.target instanceof HTMLElement &&
          e.target.closest("[role=dialog] button, [role=dialog] a")
        ) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        onDone();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 p-3 backdrop-blur-sm sm:items-center">
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-md rounded-lg border border-line bg-canvas p-5 outline-none"
        role="dialog"
        aria-modal="true"
        aria-label={`New flashcard: ${card.term}`}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="pill border border-accent/35 bg-accent/[0.06] text-accent">
            <Sparkles size={11} /> new term unlocked
          </span>
          <button
            type="button"
            onClick={speak}
            aria-label="Read the card aloud"
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface hover:text-fg"
          >
            <Volume2 size={14} />
          </button>
        </div>

        <h2 className="font-mono text-lg lowercase tracking-tight text-fg">jargon flashcard.</h2>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
          You already used this idea. Now you know its name.
        </p>

        <div className="mt-4">
          <Flashcard
            card={card}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            height="h-80"
          />
        </div>

        <p className="mt-2 text-center font-mono text-[10px] lowercase text-muted">
          {flipped
            ? "back · meaning, usage, analogy · press f to flip back"
            : "front · tap or press f to flip"}
        </p>

        <div className="mt-3 flex items-center justify-between font-mono text-[10px] lowercase text-muted">
          <span>
            <span className="kbd">f</span> flip
          </span>
          <span>
            <span className="kbd">esc</span> close
          </span>
        </div>

        <button type="button" onClick={onDone} className="btn-primary mt-3 w-full">
          add to jargon deck
          <span className="kbd border-[#171717]/25 bg-transparent text-[#171717]/70">enter</span>
        </button>
      </motion.div>
    </div>
  );
}
