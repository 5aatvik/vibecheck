"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Heart, RotateCcw } from "lucide-react";
import type { Exercise, LangId, Track, ViewId } from "@/lib/types";
import {
  getTrackProgress,
  useUserProgress,
  xpToNextLevel,
  type DailyCompleteInput,
} from "@/context/UserProgressContext";
import { LANG_INFO, LANG_ORDER, tiersFor } from "@/data/curriculum";
import { drillsFor } from "@/data/drills";
import { dateKeyFromTimestamp, todayKey, weekStartKey } from "@/lib/utils";
import { BONUS_XP_DAILY_CAP, exerciseXpAward, totalXp } from "@/lib/xp";
import { Hud } from "@/components/Hud";
import { LearnView } from "@/components/LearnView";
import { DailyDrill } from "@/components/DailyDrill";
import { JargonDeck } from "@/components/JargonDeck";
import { PolyglotLab } from "@/components/PolyglotLab";
import { LeagueView } from "@/components/LeagueView";
import { LessonRunner } from "@/components/LessonRunner";

interface ActiveLesson {
  queue: Exercise[];
  index: number;
}

const SOUND_KEY = "vibecheck:sound";
const STRICT_KEY = "vibecheck:strict";

export function AppShell() {
  const store = useUserProgress();
  const { progress } = store;
  const [view, setView] = useState<ViewId>("learn");
  const [track, setTrack] = useState<Track>("coding");
  const [language, setLanguage] = useState<LangId>("python");
  const [soundOn, setSoundOn] = useState(true);
  const [strict, setStrict] = useState(false);
  const [lesson, setLesson] = useState<ActiveLesson | null>(null);
  const [refillOpen, setRefillOpen] = useState(false);
  const [today, setToday] = useState<string>(() => todayKey());

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SOUND_KEY) === "off") setSoundOn(false);
      if (window.localStorage.getItem(STRICT_KEY) === "on") setStrict(true);
    } catch {
      /* storage may be blocked */
    }
  }, []);

  const toggleStrict = () => {
    setStrict((v) => {
      const next = !v;
      try {
        window.localStorage.setItem(STRICT_KEY, next ? "on" : "off");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Roll calendar-based views over at local midnight without a reload.
  useEffect(() => {
    const tick = () => setToday((prev) => {
      const next = todayKey();
      return prev === next ? prev : next;
    });
    const id = window.setInterval(tick, 30_000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  useEffect(() => {
    if (!refillOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      setRefillOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [refillOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view, track, language]);

  const toggleSound = () => {
    setSoundOn((v) => {
      const next = !v;
      try {
        window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const activeTrackProgress = getTrackProgress(progress, track, language);
  const week = weekStartKey(today);
  const weeklyXp = useMemo(() => {
    const tracks = [
      progress.promptProgress,
      ...LANG_ORDER.map((lang) => progress.codingProgressByLang[lang]),
    ];
    return tracks.reduce((sum, t) => sum + Math.max(0, t.weeklyXp[week] ?? 0), 0);
  }, [progress.promptProgress, progress.codingProgressByLang, week]);
  const leagueAccuracy = useMemo(() => {
    const tracks = [
      progress.promptProgress,
      ...LANG_ORDER.map((lang) => progress.codingProgressByLang[lang]),
    ];
    let attempts = 0;
    let correct = 0;
    for (const t of tracks) {
      attempts += Math.max(0, t.accuracy.attempts);
      correct += Math.max(0, t.accuracy.correct);
    }
    return attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
  }, [progress.promptProgress, progress.codingProgressByLang]);
  const bonusCapRemaining = Math.max(
    0,
    BONUS_XP_DAILY_CAP - (activeTrackProgress.bonusXpByDate[today] ?? 0),
  );
  const leagueCompletedAtMs = useMemo(() => {
    const tracks = [
      progress.promptProgress,
      ...LANG_ORDER.map((lang) => progress.codingProgressByLang[lang]),
    ];
    let earliest: number | null = null;
    for (const t of tracks) {
      for (const h of t.accuracy.history) {
        const key = dateKeyFromTimestamp(h.at);
        if (!key || key < week || key > today) continue;
        const ms = new Date(h.at).getTime();
        if (!Number.isFinite(ms)) continue;
        if (earliest === null || ms < earliest) earliest = ms;
      }
    }
    for (const group of [progress.dailyHistory.prompt, progress.dailyHistory.coding]) {
      for (const [date, entry] of Object.entries(group)) {
        if (date < week || date > today || !entry.solved) continue;
        const ms = new Date(entry.at).getTime();
        if (!Number.isFinite(ms)) continue;
        if (earliest === null || ms < earliest) earliest = ms;
      }
    }
    return earliest;
  }, [
    progress.promptProgress,
    progress.codingProgressByLang,
    progress.dailyHistory.prompt,
    progress.dailyHistory.coding,
    week,
    today,
  ]);
  const latestFreeze = progress.freezeLog[progress.freezeLog.length - 1];
  const freezeNotice =
    latestFreeze && dateKeyFromTimestamp(latestFreeze.usedAt) === today
      ? `streak freeze covered ${latestFreeze.missedDate} · ${progress.streakFreezes} left`
      : null;

  const langPercents = useMemo(() => {
    const out = {} as Record<LangId, number>;
    for (const lang of LANG_ORDER) {
      const completed = progress.codingProgressByLang[lang].completed;
      let total = 0;
      let done = 0;
      for (const tier of tiersFor("coding", lang)) {
        const list = drillsFor("coding", tier.id, lang);
        total += list.length;
        done += list.filter((d) => completed.includes(d.id)).length;
      }
      out[lang] = total > 0 ? Math.round((done / total) * 100) : 0;
    }
    return out;
  }, [progress.codingProgressByLang]);

  const deckCardIds = useMemo(() => {
    const ids = new Set<string>();
    for (const tier of tiersFor(track, language)) {
      for (const drill of drillsFor(track, tier.id, language)) {
        if (drill.flashcardId) ids.add(drill.flashcardId);
      }
    }
    return [...ids];
  }, [track, language]);

  const changeLanguage = (next: LangId) => {
    if (next === language) return;
    setLanguage(next);
    setLesson(null);
  };

  const changeTrack = (next: Track) => {
    setTrack(next);
    setLesson(null);
  };

  const openLesson = (exercise: Exercise) => {
    if (progress.hearts <= 0) {
      setRefillOpen(true);
      return;
    }
    const unit = drillsFor(exercise.track, exercise.tier, language);
    const queue = unit.some((e) => e.id === exercise.id) ? unit : [exercise];
    const index = Math.max(0, queue.findIndex((e) => e.id === exercise.id));
    if (exercise.tier >= 1) {
      store.setCurrentUnit(exercise.track, language, exercise.tier);
    }
    setLesson({ queue, index });
  };

  const activeExercise = lesson
    ? lesson.queue[Math.min(lesson.index, lesson.queue.length - 1)]
    : null;
  const activeAwardXp = activeExercise
    ? exerciseXpAward({
        baseXp: activeExercise.xp,
        boss: activeExercise.mode === "boss",
        strict,
        firstTime: !activeTrackProgress.completed.includes(activeExercise.id),
        replayPaidToday: (activeTrackProgress.replayAwards[today] ?? []).includes(
          activeExercise.id,
        ),
      })
    : 0;

  const nextUnit = (() => {
    if (!activeExercise) return null;
    const meta = tiersFor(activeExercise.track, language).find(
      (t) => t.id === Math.max(1, activeExercise.tier + 1),
    );
    if (!meta) return null;
    if (activeExercise.tier === 0) {
      return { tier: meta.id, title: meta.name, locked: false };
    }
    const current = drillsFor(activeExercise.track, activeExercise.tier, language);
    const completed =
      activeExercise.track === "prompt"
        ? progress.promptProgress.completed
        : progress.codingProgressByLang[language].completed;
    const done = current.filter((e) => completed.includes(e.id)).length;
    const locked = done < Math.ceil(current.length * 0.6);
    return { tier: meta.id, title: meta.name, locked };
  })();

  const startNextUnit = () => {
    if (!activeExercise || !nextUnit || nextUnit.locked) return;
    const queue = drillsFor(activeExercise.track, nextUnit.tier, language);
    if (queue.length) {
      store.setCurrentUnit(activeExercise.track, language, nextUnit.tier);
      setLesson({ queue, index: 0 });
    }
  };

  const handleAttempt = (correct: boolean) => {
    if (activeExercise) {
      store.recordAttempt(activeExercise.track, language, activeExercise.id, correct);
    }
    if (!correct) {
      store.loseHeart();
      if (progress.hearts <= 1) setRefillOpen(true);
    }
  };

  const handleDailyComplete = (kind: "coding" | "prompt", input: DailyCompleteInput) =>
    store.completeDaily(kind, language, input);

  const totalXpValue = totalXp([
    progress.promptProgress,
    ...LANG_ORDER.map((lang) => progress.codingProgressByLang[lang]),
  ]);
  const level = xpToNextLevel(totalXpValue).level;

  return (
    <div className="min-h-screen">
      <Hud
        view={view}
        onViewChange={setView}
        track={track}
        onTrackChange={changeTrack}
        theme={progress.theme}
        onToggleTheme={store.toggleTheme}
        xp={totalXpValue}
        streak={progress.globalStreak}
        hearts={progress.hearts}
        level={level}
        language={language}
        onLanguageChange={(lang) => {
          const next = LANG_ORDER.find((id) => id === lang);
          if (next) changeLanguage(next);
        }}
        langPercents={langPercents}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        rating={progress.auditRating}
        freezes={progress.streakFreezes}
        freezeNotice={freezeNotice}
      />

      <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10">
        <motion.div
          key={`${view}-${view === "learn" ? `${track}-${language}` : ""}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
        >
            {view === "learn" && (
              <LearnView
                key={`${track}-${language}`}
                track={track}
                language={language}
                completed={activeTrackProgress.completed}
                currentUnit={activeTrackProgress.currentUnit}
                langPercents={langPercents}
                onLanguageChange={changeLanguage}
                onStart={openLesson}
                onOpenDeck={() => setView("deck")}
                onSpeedXp={(amount) => store.addXp(track, language, amount)}
                strict={strict}
                bonusCapRemaining={bonusCapRemaining}
              />
            )}
            {view === "daily" && (
              <DailyDrill
                key={`${language}-${today}`}
                language={language}
                dateKey={today}
                streak={progress.globalStreak}
                codingToday={progress.dailyHistory.coding[today]}
                promptToday={progress.dailyHistory.prompt[today]}
                onComplete={handleDailyComplete}
                rating={progress.auditRating}
                nightmare={progress.dailyNightmare}
                onToggleNightmare={store.setDailyNightmare}
                freezes={progress.streakFreezes}
                freezeNotice={freezeNotice}
              />
            )}
            {view === "deck" && (
              <JargonDeck
                unlockedIds={
                  track === "prompt"
                    ? progress.promptProgress.cards
                    : progress.codingProgressByLang[language].cards
                }
                scopeLabel={
                  track === "prompt"
                    ? "prompt engineering"
                    : `coding literacy · ${LANG_INFO[language].label}`
                }
                cardIds={deckCardIds}
              />
            )}
            {view === "lab" && <PolyglotLab initialLang={language} />}
            {view === "league" && (
              <LeagueView
                weeklyXp={weeklyXp}
                rating={progress.auditRating}
                accuracy={leagueAccuracy}
                streak={progress.globalStreak}
                weekKey={week}
                completedAtMs={leagueCompletedAtMs}
              />
            )}
          </motion.div>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-4 font-mono text-[10px] lowercase text-muted">
          <span>logic first · jargon after · syntax last</span>
          <span className="flex items-center gap-3">
            <button type="button" onClick={() => setView("lab")} className="hover:text-accent">
              polyglot lab
            </button>
            <button type="button" onClick={() => setView("league")} className="hover:text-accent">
              league
            </button>
            <span className="hidden sm:inline">saved on this device</span>
          </span>
        </footer>
      </main>

      {lesson && activeExercise && (
        <LessonRunner
          key={activeExercise.id}
          exercise={activeExercise}
          queue={lesson.queue}
          index={Math.min(lesson.index, lesson.queue.length - 1)}
          hearts={progress.hearts}
          streak={progress.globalStreak}
          soundOn={soundOn}
          strict={strict}
          onToggleStrict={toggleStrict}
          suspended={refillOpen}
          unlockedCards={activeTrackProgress.cards}
          completedIds={activeTrackProgress.completed}
          awardXp={activeAwardXp}
          nextUnit={nextUnit}
          onNavigate={(i) =>
            setLesson((l) =>
              l ? { ...l, index: Math.max(0, Math.min(l.queue.length - 1, i)) } : l,
            )
          }
          onStartNextUnit={startNextUnit}
          onClose={() => setLesson(null)}
          onAttempt={handleAttempt}
          onComplete={(ex) =>
            store.completeExercise(ex.track, language, ex.id, {
              baseXp: ex.xp,
              boss: ex.mode === "boss",
              strict,
              cardId: ex.flashcardId,
            })
          }
        />
      )}

      {refillOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
              className="w-full max-w-sm rounded-lg border border-line bg-surface p-6"
              role="dialog"
              aria-modal="true"
              aria-label="Refill hearts"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="pill border border-line text-muted">
                  <Heart size={11} className="text-error" /> hearts low
                </span>
                <div className="flex items-center gap-0.5 text-error">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Heart
                      key={i}
                      size={13}
                      fill={i < progress.hearts ? "currentColor" : "none"}
                      className={i < progress.hearts ? "" : "opacity-30"}
                    />
                  ))}
                </div>
              </div>
              <h2 className="font-mono text-lg lowercase tracking-tight text-fg">take a breath.</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Mistakes are part of learning. Refill your five hearts for free, then try the
                line again.
              </p>
              <button
                type="button"
                onClick={() => {
                  store.refillHearts();
                  setRefillOpen(false);
                }}
                className="btn-primary mt-5 w-full"
              >
                <RotateCcw size={14} /> refill 5 hearts
              </button>
              <button
                type="button"
                onClick={() => setRefillOpen(false)}
                className="mt-2 w-full rounded-md py-2 font-mono text-[11px] lowercase text-muted transition-colors hover:text-fg"
              >
                keep practising gently [esc]
              </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}

