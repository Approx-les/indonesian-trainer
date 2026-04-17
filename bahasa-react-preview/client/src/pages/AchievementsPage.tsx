/**
 * AchievementsPage — экран достижений пользователя.
 * 
 * Состояния:
 * - loading (скелетон)
 * - error (ошибка загрузки с retry)
 * - empty (нет достижений)
 * - data (список достижений)
 */

import { useQuery } from "@tanstack/react-query";
import { allAchievements } from "@/lib/lessonData";
import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressSkeleton, ErrorState, NoAchievementsState } from "@/components/StateScreens";
import type { UserStats } from "@shared/schema";

export default function AchievementsPage() {
  const { data: stats, isLoading, isError, refetch } = useQuery<UserStats>({
    queryKey: ["/api/stats"],
  });

  // ─── LOADING ───
  if (isLoading) {
    return <ProgressSkeleton />;
  }

  // ─── ERROR ───
  if (isError) {
    return (
      <div className="pb-20 px-4 pt-5">
        <ErrorState
          message="Не удалось загрузить достижения. Попробуйте снова."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const unlockedIds: string[] = stats?.achievementsJson
    ? JSON.parse(stats.achievementsJson)
    : [];

  const unlockedCount = unlockedIds.length;
  const totalCount = allAchievements.length;

  return (
    <div className="animate-slide-up pb-20 px-4 pt-5" data-testid="achievements-page">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold">Достижения</h2>
        <span className="text-xs font-semibold text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
          {unlockedCount}/{totalCount}
        </span>
      </div>

      {/* ─── EMPTY ─── */}
      {unlockedCount === 0 && <NoAchievementsState />}

      <div className="grid grid-cols-1 gap-2.5">
        {allAchievements.map((achievement, index) => {
          const isUnlocked = unlockedIds.includes(achievement.id);

          return (
            <div
              key={achievement.id}
              className={cn(
                "flex items-center gap-3 p-3.5 rounded-xl border transition-all",
                "animate-slide-up",
                isUnlocked
                  ? "bg-card border-border/50"
                  : "bg-muted/40 border-border/20 opacity-50"
              )}
              style={{ animationDelay: `${index * 40}ms` }}
              data-testid={`achievement-card-${achievement.id}`}
            >
              <div
                className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0",
                  isUnlocked
                    ? "bg-amber-100 dark:bg-amber-900/30"
                    : "bg-muted grayscale"
                )}
              >
                {achievement.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h3
                  className={cn(
                    "text-sm font-semibold",
                    !isUnlocked && "text-muted-foreground"
                  )}
                >
                  {achievement.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {achievement.description}
                </p>
              </div>
              {isUnlocked && (
                <span className="text-xs text-emerald-500 font-medium flex-shrink-0">
                  ✓
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
