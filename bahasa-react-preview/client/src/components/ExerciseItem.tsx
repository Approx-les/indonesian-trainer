/**
 * ExerciseItem — переиспользуемый компонент одного задания.
 * 
 * Отвечает за:
 * - отображение промпта (с визуальным различием по типу упражнения)
 * - поле ввода ответа
 * - кнопку подсказки
 * - обратную связь (правильно / неправильно / пояснение)
 * 
 * Для интеграции в существующий тренажёр: 
 * этот компонент принимает item и callbacks, 
 * не зависит от роутинга или state management.
 */

import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import { Check, X, Lightbulb, HelpCircle, PenLine, Languages, SplitSquareVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LessonItem } from "@shared/schema";

type AnswerState = "idle" | "correct" | "incorrect";
type ExerciseType = "fill_blank" | "translate" | "choose_form" | "short_answer";

interface ExerciseItemProps {
  item: LessonItem;
  exerciseType: ExerciseType;
  exerciseTitle: string;
  onAnswer: (isCorrect: boolean, xpEarned: number) => void;
  currentStreak: number;
}

export interface ExerciseItemRef {
  reset: () => void;
  getState: () => AnswerState;
}

const exerciseTypeConfig: Record<ExerciseType, { icon: React.ReactNode; label: string; color: string; placeholder: string }> = {
  fill_blank: {
    icon: <SplitSquareVertical className="w-3.5 h-3.5" />,
    label: "Вставьте слово",
    color: "text-primary",
    placeholder: "Впишите пропущенное слово...",
  },
  translate: {
    icon: <Languages className="w-3.5 h-3.5" />,
    label: "Переведите",
    color: "text-blue-600 dark:text-blue-400",
    placeholder: "Напишите перевод...",
  },
  choose_form: {
    icon: <PenLine className="w-3.5 h-3.5" />,
    label: "Выберите форму",
    color: "text-violet-600 dark:text-violet-400",
    placeholder: "Введите правильную форму...",
  },
  short_answer: {
    icon: <Languages className="w-3.5 h-3.5" />,
    label: "Переведите фразу",
    color: "text-emerald-600 dark:text-emerald-400",
    placeholder: "Напишите перевод...",
  },
};

export const ExerciseItemComponent = forwardRef<ExerciseItemRef, ExerciseItemProps>(
  function ExerciseItemComponent({ item, exerciseType, exerciseTitle, onAnswer, currentStreak }, ref) {
    const [userAnswer, setUserAnswer] = useState("");
    const [answerState, setAnswerState] = useState<AnswerState>("idle");
    const [showHint, setShowHint] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const config = exerciseTypeConfig[exerciseType] || exerciseTypeConfig.fill_blank;

    useImperativeHandle(ref, () => ({
      reset: () => {
        setUserAnswer("");
        setAnswerState("idle");
        setShowHint(false);
      },
      getState: () => answerState,
    }));

    // Auto-focus input
    useEffect(() => {
      if (answerState === "idle") {
        const timer = setTimeout(() => inputRef.current?.focus(), 150);
        return () => clearTimeout(timer);
      }
    }, [item.id, answerState]);

    const normalizeAnswer = (text: string) =>
      text
        .trim()
        .toLowerCase()
        .replace(/[.!?,;:"""'']/g, "")
        .replace(/\s+/g, " ");

    const checkAnswer = () => {
      if (!userAnswer.trim() || answerState !== "idle") return;

      const normalized = normalizeAnswer(userAnswer);
      const isCorrect = item.expectedAnswers.some(
        (expected) => normalizeAnswer(expected) === normalized
      );

      setAnswerState(isCorrect ? "correct" : "incorrect");

      const baseXp = 10;
      const streakBonus = currentStreak >= 2 ? 2 : 0;
      const xp = isCorrect ? baseXp + streakBonus : 0;

      onAnswer(isCorrect, xp);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && answerState === "idle") {
        checkAnswer();
      }
    };

    // Визуальный рендер промпта — разный по типу упражнения
    const renderPrompt = () => {
      if (exerciseType === "fill_blank") {
        // Показываем промпт с визуальным пропуском (подчёркиванием)
        const parts = item.prompt.split("___");
        if (parts.length > 1) {
          return (
            <p className="text-base font-semibold leading-relaxed" data-testid="text-prompt">
              {parts[0]}
              <span className="inline-block min-w-[60px] border-b-2 border-dashed border-primary/40 mx-0.5 text-center">
                {answerState !== "idle" ? (
                  <span className={cn(
                    "font-bold",
                    answerState === "correct" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"
                  )}>
                    {answerState === "correct" ? userAnswer : item.expectedAnswers[0]}
                  </span>
                ) : (
                  <span className="text-muted-foreground/30">?</span>
                )}
              </span>
              {parts[1]}
            </p>
          );
        }
      }

      // Дефолтный промпт
      return (
        <p className="text-base font-semibold leading-relaxed" data-testid="text-prompt">
          {item.prompt}
        </p>
      );
    };

    return (
      <div key={item.id}>
        {/* Exercise type badge */}
        <div className="flex items-center gap-1.5 mb-3">
          <span className={cn("flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider", config.color)}>
            {config.icon}
            {exerciseTitle}
          </span>
        </div>

        {/* Translation context */}
        {item.promptPrefix && (
          <p className="text-xs text-muted-foreground mb-2">
            {item.promptPrefix}
          </p>
        )}

        {/* Main prompt card */}
        <div className={cn(
          "rounded-xl border p-5 mb-4 transition-all",
          exerciseType === "translate" || exerciseType === "short_answer"
            ? "bg-blue-50/50 dark:bg-blue-950/10 border-blue-200/50 dark:border-blue-800/30"
            : exerciseType === "choose_form"
            ? "bg-violet-50/50 dark:bg-violet-950/10 border-violet-200/50 dark:border-violet-800/30"
            : "bg-card border-border/50"
        )}>
          {renderPrompt()}
          {item.promptSuffix && (
            <p className="text-sm text-muted-foreground mt-1">
              {item.promptSuffix}
            </p>
          )}
        </div>

        {/* Hint */}
        {item.hint && !showHint && answerState === "idle" && (
          <button
            onClick={() => setShowHint(true)}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors mb-3"
            data-testid="button-hint"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Показать подсказку</span>
          </button>
        )}
        {showHint && item.hint && answerState === "idle" && (
          <div className="flex items-start gap-2 mb-3 px-3 py-2.5 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-200/50 dark:border-amber-800/30 animate-slide-up">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
              {item.hint}
            </p>
          </div>
        )}

        {/* Answer input */}
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={answerState !== "idle"}
            placeholder={config.placeholder}
            className={cn(
              "w-full px-4 py-3.5 rounded-xl border-2 text-base font-medium outline-none transition-all",
              "bg-background placeholder:text-muted-foreground/40",
              answerState === "idle" &&
                "border-border focus:border-primary focus:ring-2 focus:ring-primary/20",
              answerState === "correct" &&
                "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300",
              answerState === "incorrect" &&
                "border-red-400 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-300"
            )}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            data-testid="input-answer"
          />
          {answerState === "correct" && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 animate-confetti-pop">
              <Check className="w-5 h-5 text-emerald-500" />
            </div>
          )}
          {answerState === "incorrect" && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-5 h-5 text-red-500" />
            </div>
          )}
        </div>

        {/* Feedback area — animated entry */}
        {answerState !== "idle" && (
          <div
            className={cn(
              "mt-3 p-3.5 rounded-xl animate-feedback-enter",
              answerState === "correct"
                ? "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40"
                : "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/40"
            )}
            data-testid="feedback-area"
          >
            <p className={cn(
              "text-sm font-semibold",
              answerState === "correct"
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-red-700 dark:text-red-300"
            )}>
              {answerState === "correct" ? "Правильно!" : "Неправильно"}
            </p>

            {answerState === "incorrect" && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                Правильный ответ:{" "}
                <span className="font-bold">{item.expectedAnswers[0]}</span>
                {item.expectedAnswers.length > 1 && (
                  <span className="text-red-400 dark:text-red-500">
                    {" "}(также: {item.expectedAnswers.slice(1).join(", ")})
                  </span>
                )}
              </p>
            )}

            {item.explanation && (
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed border-t border-border/30 pt-2">
                💡 {item.explanation}
              </p>
            )}

            {answerState === "correct" && (
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-xs">✨</span>
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  +{10 + (currentStreak >= 2 ? 2 : 0)} XP
                </span>
                {currentStreak >= 3 && (
                  <span className="text-xs text-orange-500 font-medium ml-1 animate-streak-fire">
                    🔥 Серия {currentStreak}
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Check button — INSIDE the item for keyboard proximity */}
        <div className="mt-4">
          {answerState === "idle" && (
            <button
              onClick={checkAnswer}
              disabled={!userAnswer.trim()}
              className={cn(
                "w-full py-3.5 rounded-xl font-semibold text-sm transition-all",
                userAnswer.trim()
                  ? "bg-primary text-primary-foreground hover:opacity-90 active:scale-[0.98]"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
              data-testid="button-check"
            >
              Проверить
            </button>
          )}
        </div>
      </div>
    );
  }
);
