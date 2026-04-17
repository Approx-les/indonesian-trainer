import { useQuery } from "@tanstack/react-query";
import { lessons } from "@/lib/lessonData";
import { Progress } from "@/components/ui/progress";
import { Flame, Target, Zap, BookOpen, Calendar, TrendingUp } from "lucide-react";
import { ProgressSkeleton, NoProgressState, ErrorState } from "@/components/StateScreens";
import type { UserProgress, UserStats } from "@shared/schema";

export default function ProgressPage() {
  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useQuery<UserStats>({ queryKey: ["/api/stats"] });

  const {
    data: progressList,
    isLoading: progressLoading,
    isError: progressError,
    refetch: refetchProgress,
  } = useQuery<UserProgress[]>({
    queryKey: ["/api/progress"],
  });

  const isLoading = statsLoading || progressLoading;
  const isError = statsError || progressError;

  if (isLoading) return <ProgressSkeleton />;

  if (isError) {
    return (
      <div className="pb-20">
        <ErrorState
          message="Не удалось загрузить статистику"
          onRetry={() => { refetchStats(); refetchProgress(); }}
        />
      </div>
    );
  }

  const totalXp = stats?.totalXp ?? 0;
  const currentStreak = stats?.currentStreak ?? 0;
  const bestStreak = stats?.bestStreak ?? 0;
  const totalSessions = stats?.totalSessions ?? 0;
  const totalCorrect = stats?.totalCorrect ?? 0;
  const totalAnswered = stats?.totalAnswered ?? 0;
  const globalAccuracy =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

  // Empty state — no sessions yet
  if (totalSessions === 0) {
    return (
      <div className="pb-20" data-testid="progress-page">
        <div className="px-4 pt-5">
          <h2 className="text-lg font-bold mb-4">Ваш прогресс</h2>
        </div>
        <NoProgressState />
      </div>
    );
  }

  const totalExercises = lessons.reduce((sum, l) => sum + l.exercises.length, 0);
  const completedExercises = progressList
    ? progressList.filter((p) => p.completed === 1).length
    : 0;
  const overallProgress =
    totalExercises > 0 ? Math.round((completedExercises / totalExercises) * 100) : 0;

  const level = Math.floor(totalXp / 100) + 1;
  const xpInLevel = totalXp % 100;

  return (
    <div className="animate-slide-up pb-20 px-4 pt-5" data-testid="progress-page">
      <h2 className="text-lg font-bold mb-4">Ваш прогресс</h2>

      {/* Level card */}
      <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl border border-primary/20 p-4 mb-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs text-primary/70 font-medium">Уровень</p>
            <p className="text-2xl font-bold text-primary" data-testid="text-level">{level}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">{xpInLevel} / 100 XP до следующего</p>
          </div>
        </div>
        <Progress value={xpInLevel} className="h-2" />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-card rounded-xl border border-border/50 p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-xs text-muted-foreground">Всего XP</span>
          </div>
          <p className="text-xl font-bold" data-testid="text-total-xp">{totalXp}</p>
        </div>

        <div className="bg-card rounded-xl border border-border/50 p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="text-xs text-muted-foreground">Серия</span>
          </div>
          <p className="text-xl font-bold" data-testid="text-streak">{currentStreak}</p>
          {bestStreak > 0 && (
            <p className="text-[11px] text-muted-foreground">Рекорд: {bestStreak}</p>
          )}
        </div>

        <div className="bg-card rounded-xl border border-border/50 p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">Точность</span>
          </div>
          <p className="text-xl font-bold" data-testid="text-accuracy">{globalAccuracy}%</p>
          <p className="text-[11px] text-muted-foreground">{totalCorrect} из {totalAnswered}</p>
        </div>

        <div className="bg-card rounded-xl border border-border/50 p-3.5">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-purple-500" />
            <span className="text-xs text-muted-foreground">Занятий</span>
          </div>
          <p className="text-xl font-bold" data-testid="text-sessions">{totalSessions}</p>
        </div>
      </div>

      {/* Overall progress */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">Общий прогресс</h3>
        </div>
        <div className="bg-card rounded-xl border border-border/50 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">
              {completedExercises} из {totalExercises} упражнений
            </span>
            <span className="text-sm font-bold text-primary">{overallProgress}%</span>
          </div>
          <Progress value={overallProgress} className="h-2.5" />
        </div>
      </div>

      {/* Per-lesson breakdown */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold">По урокам</h3>
        </div>
        <div className="space-y-2.5">
          {lessons.map((lesson) => {
            const lessonExercises = lesson.exercises.length;
            const lessonCompleted = progressList
              ? progressList.filter((p) => p.lessonId === lesson.id && p.completed === 1).length
              : 0;
            const lessonPct =
              lessonExercises > 0 ? Math.round((lessonCompleted / lessonExercises) * 100) : 0;

            return (
              <div key={lesson.id} className="bg-card rounded-xl border border-border/50 p-3.5" data-testid={`progress-lesson-${lesson.id}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium truncate">
                    Урок {lesson.number}: {lesson.title}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground ml-2">{lessonPct}%</span>
                </div>
                <Progress value={lessonPct} className="h-1.5" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
