"use client";

import { useEffect, useMemo, useState } from "react";
import { Brain, Check, Lock, X } from "lucide-react";
import { FLASHCARDS } from "@/data/flashcards";
import { Flashcard } from "@/components/FlashcardArt";
import { isTypingTarget, Kbd } from "@/components/drills/shared";
import { cn, shuffle } from "@/lib/utils";

type DeckCard = (typeof FLASHCARDS)[number];

export function JargonDeck({
  unlockedIds,
  scopeLabel,
  cardIds,
}: {
  unlockedIds: string[];
  scopeLabel?: string;
  /** Cards that belong to the active track/language. Omit to show every card. */
  cardIds?: string[];
}) {
  const [filter, setFilter] = useState<number | "all">("all");
  const [flipped, setFlipped] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<{ card: DeckCard; options: DeckCard[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });

  const pool = useMemo(
    () => FLASHCARDS.filter((c) => !cardIds || cardIds.includes(c.id)),
    [cardIds],
  );

  const tiers = useMemo(
    () => Array.from(new Set(pool.map((c) => c.tier))).sort((a, b) => a - b),
    [pool],
  );

  const visible = useMemo(
    () => pool.filter((c) => filter === "all" || c.tier === filter),
    [pool, filter],
  );

  const unlocked = useMemo(
    () => pool.filter((c) => unlockedIds.includes(c.id)),
    [pool, unlockedIds],
  );

  const unlockedVisible = useMemo(
    () => visible.filter((c) => unlockedIds.includes(c.id)),
    [visible, unlockedIds],
  );

  const active = unlockedVisible.find((c) => c.id === activeId) ?? unlockedVisible[0] ?? null;

  const startQuiz = () => {
    if (unlocked.length < 2) return;
    const quizPool = unlocked.length >= 4 ? unlocked : pool;
    const card = unlocked[Math.floor(Math.random() * unlocked.length)];
    const distractors = shuffle(
      quizPool.filter((c) => c.id !== card.id),
      Date.now(),
    ).slice(0, 3);
    setQuiz({ card, options: shuffle([card, ...distractors], Date.now() + 7) });
    setPicked(null);
  };

  const answer = (id: string) => {
    if (!quiz || picked) return;
    setPicked(id);
    setScore((s) => ({ right: s.right + (id === quiz.card.id ? 1 : 0), total: s.total + 1 }));
  };

  const toggleFlip = (id: string) => {
    setActiveId(id);
    setFlipped((f) => (f === id ? null : id));
  };

  const moveActive = (dir: 1 | -1) => {
    if (!unlockedVisible.length) return;
    const cur = active ? unlockedVisible.findIndex((c) => c.id === active.id) : -1;
    let next: number;
    if (cur < 0) next = dir > 0 ? 0 : unlockedVisible.length - 1;
    else next = (cur + dir + unlockedVisible.length) % unlockedVisible.length;
    setActiveId(unlockedVisible[next].id);
    setFlipped(null);
  };

  const changeFilter = (next: number | "all") => {
    setFilter(next);
    setActiveId(null);
    setFlipped(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || isTypingTarget(e) || e.metaKey || e.ctrlKey || e.altKey) return;

      if (quiz) {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          setQuiz(null);
          return;
        }
        const n = Number(e.key);
        if (Number.isInteger(n) && n >= 1 && n <= quiz.options.length && !picked) {
          e.preventDefault();
          e.stopPropagation();
          const option = quiz.options[n - 1];
          if (option) answer(option.id);
          return;
        }
        if (e.key === "Enter" && picked) {
          if (e.target instanceof HTMLElement && e.target.closest("main button, main a")) return;
          e.preventDefault();
          e.stopPropagation();
          startQuiz();
        }
        return;
      }

      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        e.stopPropagation();
        if (active) toggleFlip(active.id);
        return;
      }
      if (e.key === "Enter" && active) {
        if (e.target instanceof HTMLElement && e.target.closest("main button, main a")) return;
        e.preventDefault();
        e.stopPropagation();
        toggleFlip(active.id);
        return;
      }
      if (e.key === "j" || e.key === "J" || e.key === "ArrowRight") {
        if (!unlockedVisible.length) return;
        e.preventDefault();
        e.stopPropagation();
        moveActive(1);
        return;
      }
      if (e.key === "k" || e.key === "K" || e.key === "ArrowLeft") {
        if (!unlockedVisible.length) return;
        e.preventDefault();
        e.stopPropagation();
        moveActive(-1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz, picked, active, unlockedVisible]);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <div className="font-mono text-[11px] lowercase text-muted">
            <span className="text-accent">/</span> flashcards
          </div>
          <h1 className="mt-3 font-mono text-2xl lowercase tracking-tight text-fg sm:text-[30px]">
            jargon deck.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            You earn every card after solving the puzzle that makes it obvious. Flip any card to
            review the plain-English meaning and its contrast pair.
          </p>
          {scopeLabel && (
            <p className="mt-2 font-mono text-[11px] lowercase text-muted">
              <span className="text-accent">/</span> deck scope: {scopeLabel} (progress stays
              separate per track and language)
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <div className="font-mono text-[11px] lowercase text-muted">
            <span className="text-accent">{unlocked.length}</span> / {pool.length} unlocked
          </div>
          <button
            type="button"
            onClick={startQuiz}
            disabled={unlocked.length < 2}
            className="btn-primary px-3 py-1.5 text-xs"
            title={unlocked.length < 2 ? "Solve more lessons to unlock quiz cards" : "Quiz me"}
          >
            <Brain size={13} /> quiz me
          </button>
        </div>
      </section>

      {quiz ? (
                  <section className="card quiet-in p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] lowercase text-muted">
              quiz · {score.right}/{score.total} correct
            </p>
            <button
              type="button"
              onClick={() => setQuiz(null)}
              className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
              aria-label="Close quiz"
            >
              <X size={15} />
            </button>
          </div>
          <p className="mt-3 font-mono text-base lowercase tracking-tight text-fg">
            which term means this?
          </p>
          <p className="code-surface mt-2 rounded-md border border-line p-3 text-sm leading-relaxed text-fg/85">
            “{quiz.card.plain}”
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {quiz.options.map((option, i) => {
              const isPicked = picked === option.id;
              const isRight = option.id === quiz.card.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => answer(option.id)}
                  disabled={!!picked}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left text-sm transition-colors",
                    "border-line bg-surface text-fg/85 hover:border-accent/45 hover:text-fg disabled:opacity-70",
                    picked && isRight && "border-success/60 bg-success/[0.08] text-fg opacity-100",
                    picked && isPicked && !isRight && "border-error/60 bg-error/[0.08] text-fg opacity-100",
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] text-muted">{i + 1}</span>
                    {option.term}
                  </span>
                  {picked && isRight && <Check size={14} className="shrink-0 text-success" />}
                </button>
              );
            })}
          </div>
          {picked && (
            <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-relaxed text-muted">
                {picked === quiz.card.id ? "Correct. " : `It was ${quiz.card.term}. `}
                {quiz.card.analogy}
              </p>
              <button
                type="button"
                onClick={startQuiz}
                className="btn-primary shrink-0 px-3 py-1.5 text-xs"
              >
                next question
                <span className="kbd border-[#171717]/25 bg-transparent text-[#171717]/70">enter</span>
              </button>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 font-mono text-[10px] lowercase text-muted">
            <span>
              <Kbd>1–4</Kbd> answer
            </span>
            <span>
              <Kbd>esc</Kbd> close quiz
            </span>
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-0.5">
              <button
                type="button"
                onClick={() => changeFilter("all")}
                className={cn(
                  "h-6 rounded px-2 font-mono text-[11px] lowercase transition-colors",
                  filter === "all" ? "bg-accent/10 text-accent" : "text-muted hover:text-fg",
                )}
              >
                all cards
              </button>
              {tiers.map((tier) => {
                const count = pool.filter((c) => c.tier === tier).length;
                const got = pool.filter(
                  (c) => c.tier === tier && unlockedIds.includes(c.id),
                ).length;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => changeFilter(tier)}
                    className={cn(
                      "h-6 rounded px-2 font-mono text-[11px] lowercase transition-colors",
                      filter === tier ? "bg-accent/10 text-accent" : "text-muted hover:text-fg",
                    )}
                  >
                    tier {String(tier).padStart(2, "0")}{" "}
                    <span className="opacity-60">
                      {got}/{count}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="hidden items-center gap-3 font-mono text-[10px] lowercase text-muted sm:flex">
              <span>
                <Kbd>f</Kbd> flip
              </span>
              <span>
                <Kbd>j</Kbd> <Kbd>k</Kbd> move
              </span>
              <span>
                <Kbd>enter</Kbd> flip
              </span>
            </div>
          </div>

          {unlocked.length === 0 && (
            <div className="rounded-lg border border-line bg-surface px-4 py-5 text-center text-sm text-muted">
              Your deck is empty for now. Solve your first lesson and the first card appears right
              after you answer.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((card) => {
              const isUnlocked = unlockedIds.includes(card.id);
              if (!isUnlocked) {
                return (
                  <div
                    key={card.id}
                    className="flex h-80 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line p-4 text-center"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-md border border-line text-muted">
                      <Lock size={15} />
                    </span>
                    <p className="font-mono text-xs lowercase text-muted">locked term</p>
                    <p className="max-w-[12rem] text-xs leading-relaxed text-muted/80">
                      Solve a tier {String(card.tier).padStart(2, "0")} lesson to reveal this card.
                    </p>
                  </div>
                );
              }
              return (
                <div
                  key={card.id}
                  className={cn(
                    "rounded-lg",
                    active?.id === card.id && "outline outline-1 outline-accent/50 outline-offset-2",
                  )}
                >
                  <Flashcard
                    card={card}
                    flipped={flipped === card.id}
                    onFlip={() => toggleFlip(card.id)}
                    height="h-80"
                  />
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
