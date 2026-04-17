import { useTheme } from "@/lib/theme";
import { Sun, Moon, Flame } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { UserStats } from "@shared/schema";

export default function Header() {
  const { theme, toggle } = useTheme();
  const { data: stats } = useQuery<UserStats>({ queryKey: ["/api/stats"] });

  return (
    <header
      className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/50"
      data-testid="header"
    >
      <div className="max-w-lg mx-auto flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">B</span>
          </div>
          <div>
            <h1 className="text-sm font-bold leading-tight tracking-tight">
              Bahasa Trainer
            </h1>
            <p className="text-[10px] text-muted-foreground leading-tight">
              Индонезийский язык
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* XP badge */}
          <div
            className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30"
            data-testid="xp-badge"
          >
            <span className="text-xs">✨</span>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              {stats?.totalXp ?? 0}
            </span>
          </div>

          {/* Streak badge */}
          {(stats?.currentStreak ?? 0) > 0 && (
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-orange-100 dark:bg-orange-900/30"
              data-testid="streak-badge"
            >
              <Flame className="w-3 h-3 text-orange-500" />
              <span className="text-xs font-semibold text-orange-700 dark:text-orange-400">
                {stats?.currentStreak}
              </span>
            </div>
          )}

          {/* Theme toggle */}
          <button
            onClick={toggle}
            className="p-2 rounded-lg hover:bg-secondary transition-colors"
            aria-label={`Переключить на ${theme === "dark" ? "светлую" : "тёмную"} тему`}
            data-testid="theme-toggle"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
