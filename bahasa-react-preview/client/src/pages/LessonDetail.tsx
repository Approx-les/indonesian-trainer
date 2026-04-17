import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { getLesson } from "@/lib/lessonData";
import { ArrowLeft, PlayCircle, CheckCircle2, ChevronRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ExerciseListSkeleton, ErrorState } from "@/components/StateScreens";
import type { UserProgress } from "@shared/schema";

export default function LessonDetail() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const lesson = getLesson(Number(lessonId));

  const {
    data: progressList,
    isLoading,
    isError,
    refetch,
  } = useQuery<UserProgress[]>({
    queryKey: ["/api/progress"],
  });

  if (!lesson) {
    return (
      <div className="pb-20">
        <ErrorState
          message="Урок не найден"
          onRetry={() => window.location.hash = "#/"}
        />
      </div>
    );
  }

  if (isLoading) {
    return <ExerciseListSkeleton />;
  }

  if (isError) {
    return (
      <div className="pb-20">
        <ErrorState
          message="Не удалось загрузить прогресс упражнений"
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  function getExerciseProgress(exerciseId: number) {
    if (!progressList) return null;
    return progressList.find(
      (p) => p.lessonId === lesson!.id && p.exerciseId === exerciseId
    );
  }

  const completedCount = lesson.exercises.filter(
    (ex) => getExerciseProgress(ex.id)?.completed === 1
  ).length;
  const percentage = Math.round((completedCount / lesson.exercises.length) * 100);

  return (
    <div className="animate-slide-up pb-20" data-testid="lesson-detail-page">
      {/* Header */}
      <div className="px-4 pt-3 pb-4">
        <Link href="/">
          <button
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Уроки</span>
          </button>
        </Link>

        <div className="bg-card rounded-xl border border-border/50 p-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
              Урок {lesson.number}
            </span>
          </div>
          <h2 className="text-lg font-bold mt-2" data-testid="text-lesson-title">
            {lesson.title}
          </h2>
          <p className="text-sm text-primary/70 font-medium">{lesson.titleId}</p>
          <p className="text-xs text-muted-foreground mt-2">{lesson.description}</p>

          <div className="mt-4 flex items-center gap-2">
            <Progress value={percentage} className="h-2 flex-1" />
            <span className="text-xs font-semibold text-muted-foreground">
              {percentage}%
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {completedCount} из {lesson.exercises.length} упражнений пройдено
          </p>
        </div>
      </div>

      {/* Exercise list */}
      <div className="px-4 space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
          Упражнения
        </h3>

        {lesson.exercises.map((exercise, index) => {
          const prog = getExerciseProgress(exercise.id);
          const isCompleted = prog?.completed === 1;
          const accuracy = prog
            ? Math.round((prog.correctItems / prog.totalItems) * 100)
            : 0;

          return (
            <Link key={exercise.id} href={`/exercise/${lesson.id}/${exercise.id}`}>
              <div
                className={`group p-4 rounded-xl border transition-all cursor-pointer ${
                  isCompleted
                    ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40"
                    : "bg-card border-border/50 hover:border-primary/30 hover:shadow-sm"
                }`}
                data-testid={`card-exercise-${exercise.id}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold ${
                      isCompleted
                        ? "bg-emerald-500 text-white"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      index + 1
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold truncate">{exercise.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {exercise.items.length} заданий
                      {isCompleted && ` · ${accuracy}% точность`}
                      {isCompleted && prog?.xpEarned ? ` · +${prog.xpEarned} XP` : ""}
                    </p>
                  </div>

                  {isCompleted ? (
                    <ChevronRight className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  ) : (
                    <PlayCircle className="w-5 h-5 text-primary group-hover:scale-110 transition-transform flex-shrink-0" />
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
