/**
 * Переиспользуемые состояния интерфейса:
 * - LoadingSkeleton — скелетоны для каждого типа экрана
 * - EmptyState — пустое состояние (первый запуск, нет данных)
 * - ErrorState — ошибка загрузки с кнопкой retry
 * 
 * Эти компоненты можно вынести в отдельный проект 
 * и переиспользовать при интеграции в существующий тренажёр.
 */

import { AlertCircle, BookOpen, Trophy, BarChart3, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ─── СКЕЛЕТОНЫ ───────────────────────────────────────────────

export function LessonListSkeleton() {
  return (
    <div className="px-4 pt-5 pb-20 space-y-4 animate-pulse" data-testid="skeleton-lessons">
      {/* Quick stats skeleton */}
      <div className="h-6 w-48 bg-muted rounded-lg" />
      <div className="h-4 w-64 bg-muted/60 rounded" />
      <div className="flex gap-4 p-4 bg-card rounded-xl border border-border/50">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex-1 text-center space-y-2">
            <Skeleton className="h-6 w-10 mx-auto" />
            <Skeleton className="h-3 w-8 mx-auto" />
          </div>
        ))}
      </div>
      {/* Lesson card skeletons */}
      <Skeleton className="h-3 w-16" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-4 rounded-xl border border-border/50 bg-card">
          <div className="flex items-start gap-3">
            <Skeleton className="w-10 h-10 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-1.5 w-full mt-2" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExerciseListSkeleton() {
  return (
    <div className="px-4 pt-3 pb-20 space-y-3 animate-pulse" data-testid="skeleton-exercises">
      <Skeleton className="h-4 w-16 mb-3" />
      <div className="bg-card rounded-xl border border-border/50 p-4 space-y-3">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-2 w-full mt-2" />
      </div>
      <Skeleton className="h-3 w-20 mt-4" />
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-4 rounded-xl border border-border/50 bg-card">
          <div className="flex items-center gap-3">
            <Skeleton className="w-9 h-9 rounded-lg" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="w-5 h-5 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProgressSkeleton() {
  return (
    <div className="px-4 pt-5 pb-20 space-y-4 animate-pulse" data-testid="skeleton-progress">
      <Skeleton className="h-6 w-32" />
      <div className="bg-primary/5 rounded-xl border border-primary/10 p-4 space-y-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-8 w-12" />
        <Skeleton className="h-2 w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-card rounded-xl border border-border/50 p-3.5 space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-6 w-10" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ExercisePageSkeleton() {
  return (
    <div className="flex flex-col min-h-[100dvh] animate-pulse" data-testid="skeleton-exercise">
      <div className="px-4 pt-3 pb-2 flex items-center gap-3">
        <Skeleton className="w-8 h-8 rounded-lg" />
        <Skeleton className="h-2 flex-1 rounded-full" />
        <Skeleton className="w-8 h-4" />
      </div>
      <div className="flex-1 px-4 pt-4 space-y-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-3 w-64" />
        <div className="bg-card rounded-xl border border-border/50 p-5">
          <Skeleton className="h-5 w-48" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <div className="px-4 pb-4 pt-2">
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}

// ─── ПУСТЫЕ СОСТОЯНИЯ ────────────────────────────────────────

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center" data-testid="empty-state">
      <div className="w-16 h-16 rounded-2xl bg-muted/80 flex items-center justify-center mb-4">
        {icon || <BookOpen className="w-7 h-7 text-muted-foreground" />}
      </div>
      <h3 className="text-base font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-[280px] leading-relaxed">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 px-5 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
          data-testid="button-empty-action"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

// Конкретные пустые состояния для разных экранов
export function WelcomeState({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center" data-testid="welcome-state">
      <div className="text-5xl mb-4">🌴</div>
      <h2 className="text-lg font-bold mb-1">Selamat datang!</h2>
      <p className="text-sm text-muted-foreground max-w-[300px] leading-relaxed mb-2">
        Добро пожаловать в тренажёр индонезийского языка. Начните с первого урока.
      </p>
      <p className="text-xs text-primary/60 font-medium mb-5">
        «Selamat datang» — «Добро пожаловать»
      </p>
      <button
        onClick={onStart}
        className="px-6 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
        data-testid="button-start-learning"
      >
        Начать обучение
      </button>
    </div>
  );
}

export function NoProgressState() {
  return (
    <EmptyState
      icon={<BarChart3 className="w-7 h-7 text-muted-foreground" />}
      title="Пока нет данных"
      description="Пройдите первое упражнение, чтобы увидеть статистику обучения"
    />
  );
}

export function NoAchievementsState() {
  return (
    <EmptyState
      icon={<Trophy className="w-7 h-7 text-muted-foreground" />}
      title="Пока нет достижений"
      description="Начните упражнение, чтобы получить первое достижение"
    />
  );
}

// ─── СОСТОЯНИЕ ОШИБКИ ────────────────────────────────────────

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center" data-testid="error-state">
      <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-7 h-7 text-destructive" />
      </div>
      <h3 className="text-base font-semibold mb-1">Ошибка загрузки</h3>
      <p className="text-sm text-muted-foreground max-w-[280px] leading-relaxed">
        {message || "Не удалось загрузить данные. Проверьте соединение и попробуйте снова."}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 px-5 py-2.5 bg-secondary text-secondary-foreground rounded-xl text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all flex items-center gap-2"
          data-testid="button-retry"
        >
          <RefreshCw className="w-4 h-4" />
          Попробовать снова
        </button>
      )}
    </div>
  );
}
