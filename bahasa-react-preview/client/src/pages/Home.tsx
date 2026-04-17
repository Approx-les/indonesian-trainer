import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { lessons } from "@/lib/lessonData";
import { BookOpen, ChevronRight, CheckCircle2, Lock } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { LessonListSkeleton, WelcomeState, ErrorState } from "@/components/StateScreens";
import type { UserProgress, UserStats } from "@shared/schema";

export default function Home() {
  const [, navigate] = useLocation();
  const firstLessonHref = lessons[0] ? `/lesson/${lessons[0].id}` : "/";

  const {
    data: progressList,
    isLoading: progressLoading,
    isError: progressError,
    refetch: refetchProgress,
  } = useQuery<UserProgress[]>({
    queryKey: ["/api/progress"],
  });

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useQuery<UserStats>({ queryKey: ["/api/stats"] });

  const isLoading = progressLoading || statsLoading;
  const isError = progressError || statsError;

  // ─── LOADING STATE ───
  if (isLoading) {
    return <LessonListSkeleton />;
  }

  // ─── ERROR STATE ───
  if (isError) {
    return (
      <div className="pb-20">
        <ErrorState
          message="Не удалось загрузить уроки. Проверьте соединение."
          onRetry={() => {
            refetchProgress();
            refetchStats();
          }}
        />
      </div>
    );
  }

  function getLessonProgress(lessonId: number) {
    if (!progressList) return { completed: 0, total: 0, percentage: 0 };
    const lesson = lessons.find((l) => l.id === lessonId);
    if (!lesson) return { completed: 0, total: 0, percentage: 0 };
    const exerciseProgress = progressList.filter(
      (p) => p.lessonId === lessonId && p.completed === 1
    );
    return {
      completed: exerciseProgress.length,
      total: lesson.exercises.length,
      percentage: Math.round(
        (exerciseProgress.length / lesson.exercises.length) * 100
      ),
    };
  }

  const totalXp = stats?.totalXp ?? 0;
  const isFirstTime = totalXp === 0 && (!progressList || progressList.length === 0);

  // ─── WELCOME STATE (first launch) ───
  if (isFirstTime) {
    return (
      <div className="pb-20" data-testid="home-page">
        <WelcomeState onStart={() => navigate(firstLessonHref)} />

        {/* Still show lessons below */}
        <div className="px-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
            Уроки
          </h3>
          {lessons.map((lesson) => (
            <Link key={lesson.id} href={`/lesson/${lesson.id}`}>
              <div
                className="group p-4 rounded-xl border border-border/50 bg-card hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer"
                data-testid={`card-lesson-${lesson.id}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold bg-primary/10 text-primary">
                    {lesson.number}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold truncate">{lesson.title}</h3>
                    <p className="text-xs text-primary/70 font-medium mt-0.5">{lesson.titleId}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{lesson.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // ─── MAIN STATE (with progress) ───
  return (
    <div className="animate-slide-up pb-20" data-testid="home-page">
      {/* Stats section */}
      <div className="px-4 pt-5 pb-4">
        <h2 className="text-lg font-bold" data-testid="text-greeting">
          Продолжайте обучение
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Выберите урок, чтобы начать или продолжить занятие
        </p>

        {/* Quick stats bar */}
        <div className="flex items-center gap-4 mt-4 px-4 py-3 bg-card rounded-xl border border-border/50">
          <div className="flex-1 text-center">
            <div className="text-lg font-bold text-primary" data-testid="text-xp">{totalXp}</div>
            <div className="text-[11px] text-muted-foreground">XP</div>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="flex-1 text-center">
            <div className="text-lg font-bold text-orange-500">
              {stats?.currentStreak ?? 0}
            </div>
            <div className="text-[11px] text-muted-foreground">Серия</div>
          </div>
          <div className="w-px h-8 bg-border" />
          <div className="flex-1 text-center">
            <div className="text-lg font-bold text-foreground">
              {stats?.totalCorrect ?? 0}
            </div>
            <div className="text-[11px] text-muted-foreground">Верно</div>
          </div>
        </div>
      </div>

      {/* Lesson list */}
      <div className="px-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
          Уроки
        </h3>
        {lessons.map((lesson, index) => {
          const prog = getLessonProgress(lesson.id);
          const isLocked = index > 0 && getLessonProgress(lessons[index - 1].id).percentage < 50;
          const isComplete = prog.percentage === 100;

          return (
            <Link
              key={lesson.id}
              href={isLocked ? "#" : `/lesson/${lesson.id}`}
              onClick={(e: React.MouseEvent) => isLocked && e.preventDefault()}
            >
              <div
                className={`group relative p-4 rounded-xl border transition-all ${
                  isLocked
                    ? "bg-muted/50 border-border/30 opacity-60 cursor-not-allowed"
                    : isComplete
                    ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40"
                    : "bg-card border-border/50 hover:border-primary/30 hover:shadow-md cursor-pointer"
                }`}
                data-testid={`card-lesson-${lesson.id}`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${
                      isLocked
                        ? "bg-muted text-muted-foreground"
                        : isComplete
                        ? "bg-emerald-500 text-white"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {isLocked ? (
                      <Lock className="w-4 h-4" />
                    ) : isComplete ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      lesson.number
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold truncate">{lesson.title}</h3>
                    <p className="text-xs text-primary/70 font-medium mt-0.5">{lesson.titleId}</p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{lesson.description}</p>

                    {!isLocked && (
                      <div className="mt-2.5 flex items-center gap-2">
                        <Progress value={prog.percentage} className="h-1.5 flex-1" />
                        <span className="text-[11px] text-muted-foreground font-medium whitespace-nowrap">
                          {prog.completed}/{prog.total}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isLocked && (
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0 mt-1" />
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Tip */}
      <div className="px-4 mt-6">
        <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
          <div className="flex items-start gap-2">
            <BookOpen className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-medium text-primary">Совет</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Занимайтесь каждый день по 10 минут — регулярность важнее длительности
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
