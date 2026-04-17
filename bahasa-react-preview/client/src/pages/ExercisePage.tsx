/**
 * ExercisePage — основной экран прохождения упражнения.
 * 
 * Логика:
 * 1. Показывает задания по одному (item-by-item)
 * 2. Пользователь вводит ответ → мгновенная проверка
 * 3. Показывается обратная связь + пояснение
 * 4. Переход к следующему заданию с анимацией
 * 5. По завершении — сохранение прогресса и навигация к результату
 * 
 * Состояния:
 * - idle (ввод ответа)
 * - correct / incorrect (обратная связь)
 * - loading (при сохранении)
 * - not found (упражнение не найдено)
 * 
 * Mobile-first: полноэкранный режим, скрытая навигация,
 * sticky bottom action area, safe areas,
 * отслеживание экранной клавиатуры через visualViewport.
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getExercise, getLesson } from "@/lib/lessonData";
import { apiRequest } from "@/lib/queryClient";
import { X, ArrowRight, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { ExerciseItemComponent, type ExerciseItemRef } from "@/components/ExerciseItem";
import { ErrorState, ExercisePageSkeleton } from "@/components/StateScreens";
import type { LessonItem, UserStats } from "@shared/schema";

export default function ExercisePage() {
  const { lessonId, exerciseId } = useParams<{
    lessonId: string;
    exerciseId: string;
  }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const lesson = getLesson(Number(lessonId));
  const exercise = getExercise(Number(lessonId), Number(exerciseId));

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerState, setAnswerState] = useState<"idle" | "correct" | "incorrect">("idle");
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [maxSessionStreak, setMaxSessionStreak] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const itemRef = useRef<ExerciseItemRef>(null);

  const items: LessonItem[] = exercise?.items ?? [];
  const currentItem = items[currentIndex];
  const totalItems = items.length;
  const progressPercent = Math.round(
    ((currentIndex + (answerState !== "idle" ? 1 : 0)) / totalItems) * 100
  );

  // Track virtual keyboard for mobile layout adjustments
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const handleResize = () => {
      const heightDiff = window.innerHeight - vv.height;
      const isOpen = heightDiff > 150;
      setKeyboardOpen(isOpen);
      // Add/remove class on body for CSS-based keyboard handling
      document.documentElement.classList.toggle("keyboard-open", isOpen);
    };

    vv.addEventListener("resize", handleResize);
    return () => {
      vv.removeEventListener("resize", handleResize);
      document.documentElement.classList.remove("keyboard-open");
    };
  }, []);

  const saveProgressMutation = useMutation({
    mutationFn: async (data: {
      lessonId: number;
      exerciseId: number;
      totalItems: number;
      correctItems: number;
      completed: number;
      xpEarned: number;
    }) => {
      await apiRequest("POST", "/api/progress", {
        ...data,
        lastAttempt: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/progress"] });
    },
  });

  const handleAnswer = useCallback((isCorrect: boolean, xpEarned: number) => {
    setAnswerState(isCorrect ? "correct" : "incorrect");
    setSessionXp((prev) => prev + xpEarned);

    if (isCorrect) {
      setSessionCorrect((prev) => prev + 1);
      setSessionStreak((prev) => {
        const newStreak = prev + 1;
        setMaxSessionStreak((max) => Math.max(max, newStreak));
        return newStreak;
      });
    } else {
      setSessionStreak(0);
    }
  }, []);

  const handleNext = useCallback(() => {
    if (currentIndex < totalItems - 1) {
      // Animate out, then switch
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentIndex((i) => i + 1);
        setAnswerState("idle");
        setIsTransitioning(false);
      }, 150);
    } else {
      // Exercise complete — save and navigate
      setIsSaving(true);

      saveProgressMutation.mutate(
        {
          lessonId: Number(lessonId),
          exerciseId: Number(exerciseId),
          totalItems,
          correctItems: sessionCorrect,
          completed: 1,
          xpEarned: sessionXp,
        },
        {
          onSettled: () => {
            setIsSaving(false);
            navigate(
              `/result/${lessonId}/${exerciseId}?correct=${sessionCorrect}&total=${totalItems}&xp=${sessionXp}&streak=${maxSessionStreak}`
            );
          },
        }
      );
    }
  }, [
    currentIndex,
    totalItems,
    sessionCorrect,
    sessionXp,
    maxSessionStreak,
    lessonId,
    exerciseId,
    navigate,
    saveProgressMutation,
  ]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Enter" && answerState !== "idle") {
        e.preventDefault();
        handleNext();
      }
    },
    [answerState, handleNext]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // ─── NOT FOUND ───
  if (!exercise || !lesson) {
    return (
      <ErrorState
        message="Упражнение не найдено. Возможно, оно ещё не загружено."
        onRetry={() => navigate(`/lesson/${lessonId || 1}`)}
      />
    );
  }

  return (
    <div className="exercise-viewport" data-testid="exercise-page">
      {/* Top bar with progress */}
      <div className="px-4 pt-3 pb-2 flex items-center gap-3 bg-background/80 backdrop-blur-sm sticky top-0 z-10 pt-safe">
        <button
          onClick={() => navigate(`/lesson/${lessonId}`)}
          className="p-1.5 -ml-1.5 rounded-lg hover:bg-secondary transition-colors"
          data-testid="button-close-exercise"
          aria-label="Закрыть упражнение"
        >
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
        <div className="flex-1 progress-animate">
          <Progress value={progressPercent} className="h-2" />
        </div>
        <span className="text-xs font-semibold text-muted-foreground tabular-nums min-w-[32px] text-right">
          {currentIndex + 1}/{totalItems}
        </span>
      </div>

      {/* Exercise content — fills available space */}
      <div className="exercise-content px-4 pt-4 pb-2">
        {currentItem && (
          <div
            className={cn(
              isTransitioning ? "opacity-0 translate-x-[-10px]" : "animate-item-enter",
              "transition-all duration-150"
            )}
            key={`${exerciseId}-${currentIndex}`}
          >
            <ExerciseItemComponent
              ref={itemRef}
              item={currentItem}
              exerciseType={exercise.type}
              exerciseTitle={exercise.title}
              onAnswer={handleAnswer}
              currentStreak={sessionStreak}
            />
          </div>
        )}
      </div>

      {/* Bottom next/finish button — sticky with safe area */}
      {answerState !== "idle" && (
        <div className="sticky-bottom-action px-4 pt-2 animate-slide-up">
          <button
            onClick={handleNext}
            disabled={isSaving}
            className={cn(
              "w-full py-3.5 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2",
              answerState === "correct"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                : "bg-primary text-primary-foreground hover:opacity-90"
            )}
            data-testid="button-next"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>
                  {currentIndex < totalItems - 1 ? "Далее" : "Завершить"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
