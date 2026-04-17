export interface UserProgress {
  id: number;
  lessonId: number;
  exerciseId: number;
  totalItems: number;
  correctItems: number;
  completed: number; // 0 or 1
  xpEarned: number;
  lastAttempt?: string | null;
}

export interface InsertUserProgress {
  lessonId: number;
  exerciseId: number;
  totalItems?: number;
  correctItems?: number;
  completed?: number;
  xpEarned?: number;
  lastAttempt?: string | null;
}

export interface UserStats {
  id: number;
  totalXp: number;
  currentStreak: number;
  bestStreak: number;
  lastSessionDate?: string | null;
  totalSessions: number;
  totalCorrect: number;
  totalAnswered: number;
  achievementsJson?: string | null;
}

export type InsertUserStats = Omit<UserStats, "id">;

// Frontend types for lesson content (not DB tables — loaded from JSON)
export interface LessonItem {
  id: number;
  prompt: string;
  promptPrefix?: string;
  promptSuffix?: string;
  expectedAnswers: string[];
  hint?: string;
  explanation?: string;
}

export interface Exercise {
  id: number;
  title: string;
  description: string;
  type: "fill_blank" | "translate" | "choose_form" | "short_answer";
  items: LessonItem[];
}

export interface Lesson {
  id: number;
  number: number;
  title: string;
  titleId: string; // Title in Indonesian
  description: string;
  exercises: Exercise[];
  totalItems: number;
}

export interface AchievementTrigger {
  metric:
    | "correct_answers_total"
    | "correct_streak"
    | "lesson_completed"
    | "exercise_set_completed"
    | "accuracy_threshold";
  operator: ">=" | "==";
  target: number;
  scope: "global" | "lesson" | "exercise_set";
  scopeRefId?: number | string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  trigger?: AchievementTrigger;
}
