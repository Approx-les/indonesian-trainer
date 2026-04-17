/**
 * ResultPage — экран результатов после завершения упражнения.
 * 
 * Состояния:
 * - loading (скелетон при загрузке stats)
 * - error (упражнение не найдено)
 * - data (результаты с анимациями и новыми достижениями)
 * 
 * Анимации:
 * - confetti-pop на карточках результата (staggered)
 * - slide-up на новых достижениях
 * - count-up анимация на числах
 */

import { useParams, useLocation, useSearch } from "wouter";
import { Link } from "wouter";
import { useEffect, useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { getLesson, getExercise, allAchievements } from "@/lib/lessonData";
import { Trophy, ArrowRight, RotateCcw, Home, Flame, Target, Star } from "lucide-react";
import { ErrorState } from "@/components/StateScreens";
import { Skeleton } from "@/components/ui/skeleton";
import type { Achievement, UserProgress, UserStats } from "@shared/schema";

/** Animated count-up number */
function AnimatedNumber({ target, duration = 600 }: { target: number; duration?: number }) {
  const [value, setValue] = useState(0);
  const ref = useRef<number>(0);

  useEffect(() => {
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = Math.round(eased * target);
      setValue(current);
      if (progress < 1) {
        ref.current = requestAnimationFrame(animate);
      }
    };
    ref.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(ref.current);
  }, [target, duration]);

  return <>{value}</>;
}

/** Result skeleton while stats are loading */
function ResultSkeleton() {
  return (
    <div className="pb-20 px-4 pt-6 animate-pulse" data-testid="skeleton-result">
      <div className="text-center mb-6">
        <Skeleton className="w-24 h-24 mx-auto rounded-full mb-4" />
        <Skeleton className="h-5 w-48 mx-auto" />
        <Skeleton className="h-3 w-64 mx-auto mt-2" />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-xl border border-border/50 p-4 text-center">
            <Skeleton className="h-7 w-12 mx-auto" />
            <Skeleton className="h-3 w-16 mx-auto mt-1" />
          </div>
        ))}
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}

function compareMetric(operator: ">=" | "==", current: number, target: number) {
  return operator === ">=" ? current >= target : current === target;
}

function getCompletedExercisesForLesson(
  progressList: UserProgress[] | undefined,
  lessonId: number,
  currentExerciseId: number
) {
  const completed = new Set(
    (progressList ?? [])
      .filter((entry) => entry.lessonId === lessonId && entry.completed === 1)
      .map((entry) => entry.exerciseId)
  );
  completed.add(currentExerciseId);
  return completed;
}

function achievementIsEarned(
  achievement: Achievement,
  context: {
    totalCorrect: number;
    streak: number;
    accuracy: number;
    completedLessonIds: Set<number>;
    completedExerciseIds: Set<number>;
    currentLessonId: number;
    currentExerciseId: number;
  }
) {
  const trigger = achievement.trigger;
  if (!trigger) {
    return false;
  }

  let currentValue = 0;

  if (trigger.metric === "correct_answers_total") {
    currentValue = context.totalCorrect;
  }

  if (trigger.metric === "correct_streak") {
    currentValue = context.streak;
  }

  if (trigger.metric === "accuracy_threshold") {
    currentValue = context.accuracy / 100;
  }

  if (trigger.metric === "lesson_completed") {
    if (
      trigger.scope === "lesson" &&
      typeof trigger.scopeRefId === "number" &&
      trigger.scopeRefId !== context.currentLessonId
    ) {
      currentValue = 0;
    } else {
      currentValue = context.completedLessonIds.has(context.currentLessonId) ? 1 : 0;
    }
  }

  if (trigger.metric === "exercise_set_completed") {
    if (
      trigger.scope === "exercise_set" &&
      typeof trigger.scopeRefId === "number" &&
      trigger.scopeRefId !== context.currentExerciseId
    ) {
      currentValue = 0;
    } else {
      currentValue = context.completedExerciseIds.has(context.currentExerciseId) ? 1 : 0;
    }
  }

  return compareMetric(trigger.operator, currentValue, trigger.target);
}

export default function ResultPage() {
  const { lessonId, exerciseId } = useParams<{
    lessonId: string;
    exerciseId: string;
  }>();
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const params = new URLSearchParams(searchString);
  const correct = Number(params.get("correct") || 0);
  const total = Number(params.get("total") || 0);
  const xp = Number(params.get("xp") || 0);
  const streak = Number(params.get("streak") || 0);

  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const isPerfect = accuracy === 100;

  const lesson = getLesson(Number(lessonId));
  const exercise = getExercise(Number(lessonId), Number(exerciseId));

  const { data: stats, isLoading: statsLoading } = useQuery<UserStats>({
    queryKey: ["/api/stats"],
  });
  const { data: progressList, isLoading: progressLoading } = useQuery<UserProgress[]>({
    queryKey: ["/api/progress"],
  });
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [statsUpdated, setStatsUpdated] = useState(false);

  const updateStatsMutation = useMutation({
    mutationFn: async (data: Partial<UserStats>) => {
      await apiRequest("POST", "/api/stats", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });

  // Update global stats on mount (once)
  useEffect(() => {
    if (!stats || statsUpdated || !lesson || !exercise) return;

    const currentAchievements: string[] = JSON.parse(
      stats.achievementsJson || "[]"
    );
    const earnedAchievements: string[] = [...currentAchievements];
    const newTotalXp = (stats.totalXp || 0) + xp;
    const newTotalCorrect = (stats.totalCorrect || 0) + correct;
    const newTotalAnswered = (stats.totalAnswered || 0) + total;
    const newStreak = isPerfect ? (stats.currentStreak || 0) + streak : 0;
    const completedExerciseIds = getCompletedExercisesForLesson(
      progressList,
      Number(lessonId),
      Number(exerciseId)
    );
    const completedLessonIds = new Set<number>();
    if (completedExerciseIds.size >= lesson.exercises.length) {
      completedLessonIds.add(Number(lessonId));
    }

    for (const achievement of allAchievements) {
      if (currentAchievements.includes(achievement.id)) {
        continue;
      }

      const earned = achievementIsEarned(achievement, {
        totalCorrect: newTotalCorrect,
        streak: Math.max(newStreak, streak),
        accuracy,
        completedLessonIds,
        completedExerciseIds,
        currentLessonId: Number(lessonId),
        currentExerciseId: Number(exerciseId),
      });

      if (earned) {
        earnedAchievements.push(achievement.id);
      }
    }

    const newOnes = earnedAchievements.filter((id) => !currentAchievements.includes(id));
    setNewAchievements(newOnes);

    updateStatsMutation.mutate({
      totalXp: newTotalXp,
      currentStreak: newStreak,
      bestStreak: Math.max(stats.bestStreak || 0, newStreak, streak),
      totalSessions: (stats.totalSessions || 0) + 1,
      totalCorrect: newTotalCorrect,
      totalAnswered: newTotalAnswered,
      lastSessionDate: new Date().toISOString(),
      achievementsJson: JSON.stringify(earnedAchievements),
    });

    setStatsUpdated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats?.id]);

  // ─── NOT FOUND ───
  if (!exercise || !lesson) {
    return (
      <ErrorState
        message="Упражнение не найдено."
        onRetry={() => navigate(`/lesson/${lessonId || 1}`)}
      />
    );
  }

  // ─── LOADING ───
  if (statsLoading || progressLoading) {
    return <ResultSkeleton />;
  }

  // Find next exercise
  const nextExercise = lesson.exercises.find(
    (ex) => ex.id > Number(exerciseId)
  );

  const getMotivation = () => {
    if (isPerfect) return "Превосходно! Идеальный результат!";
    if (accuracy >= 80) return "Отличная работа! Так держать!";
    if (accuracy >= 60) return "Хороший результат! Практика — ключ к успеху.";
    return "Не сдавайтесь! Попробуйте ещё раз.";
  };

  return (
    <div className="pb-20 px-4 pt-6" data-testid="result-page">
      {/* Result circle */}
      <div className="text-center mb-6 animate-confetti-pop">
        <div
          className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-4 ${
            isPerfect
              ? "bg-amber-100 dark:bg-amber-900/30"
              : accuracy >= 60
              ? "bg-emerald-100 dark:bg-emerald-900/30"
              : "bg-orange-100 dark:bg-orange-900/30"
          }`}
        >
          {isPerfect ? (
            <Star className="w-10 h-10 text-amber-500" fill="currentColor" />
          ) : accuracy >= 60 ? (
            <Trophy className="w-10 h-10 text-emerald-500" />
          ) : (
            <Target className="w-10 h-10 text-orange-500" />
          )}
        </div>

        <h2 className="text-xl font-bold" data-testid="text-result-title">
          {exercise.title || "Упражнение завершено"}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">{getMotivation()}</p>
      </div>

      {/* Stats grid — staggered animation */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-card rounded-xl border border-border/50 p-4 text-center animate-slide-up" style={{ animationDelay: "100ms" }}>
          <div className="text-2xl font-bold text-primary" data-testid="text-accuracy">
            <AnimatedNumber target={accuracy} />%
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">Точность</div>
        </div>
        <div className="bg-card rounded-xl border border-border/50 p-4 text-center animate-slide-up" style={{ animationDelay: "150ms" }}>
          <div className="flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-amber-500" data-testid="text-xp-earned">
              +<AnimatedNumber target={xp} />
            </span>
            <span className="text-sm">✨</span>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">XP</div>
        </div>
        <div className="bg-card rounded-xl border border-border/50 p-4 text-center animate-slide-up" style={{ animationDelay: "200ms" }}>
          <div className="text-2xl font-bold text-foreground">
            {correct}/{total}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">Правильно</div>
        </div>
        <div className="bg-card rounded-xl border border-border/50 p-4 text-center animate-slide-up" style={{ animationDelay: "250ms" }}>
          <div className="flex items-center justify-center gap-1">
            <Flame className="w-5 h-5 text-orange-500" />
            <span className="text-2xl font-bold text-orange-500">{streak}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">Лучшая серия</div>
        </div>
      </div>

      {/* New achievements — animated */}
      {newAchievements.length > 0 && (
        <div className="mb-6 animate-slide-up" style={{ animationDelay: "350ms" }} data-testid="new-achievements">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">
            Новые достижения
          </h3>
          <div className="space-y-2">
            {newAchievements.map((achId, index) => {
              const ach = allAchievements.find((a) => a.id === achId);
              if (!ach) return null;
              return (
                <div
                  key={achId}
                  className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950/20 rounded-xl border border-amber-200/50 dark:border-amber-800/30 animate-confetti-pop"
                  style={{ animationDelay: `${400 + index * 80}ms` }}
                  data-testid={`achievement-${achId}`}
                >
                  <span className="text-2xl">{ach.icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                      {ach.title}
                    </p>
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      {ach.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action buttons — staggered */}
      <div className="space-y-2.5 animate-slide-up" style={{ animationDelay: "300ms" }}>
        {nextExercise && (
          <Link href={`/exercise/${lessonId}/${nextExercise.id}`}>
            <button
              className="w-full py-3.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all"
              data-testid="button-next-exercise"
            >
              <span>Следующее упражнение</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </Link>
        )}

        <Link href={`/exercise/${lessonId}/${exerciseId}`}>
          <button
            className="w-full py-3.5 bg-secondary text-secondary-foreground rounded-xl font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all"
            data-testid="button-retry"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Пройти ещё раз</span>
          </button>
        </Link>

        <Link href={`/lesson/${lessonId}`}>
          <button
            className="w-full py-3 text-muted-foreground rounded-xl font-medium text-sm flex items-center justify-center gap-2 hover:text-foreground transition-colors"
            data-testid="button-back-to-lesson"
          >
            <Home className="w-4 h-4" />
            <span>К списку упражнений</span>
          </button>
        </Link>
      </div>
    </div>
  );
}
