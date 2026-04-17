import {
  type UserProgress,
  type InsertUserProgress,
  type UserStats,
} from "@shared/schema";

export interface IStorage {
  getProgress(lessonId: number, exerciseId: number): Promise<UserProgress | undefined>;
  getAllProgress(): Promise<UserProgress[]>;
  upsertProgress(data: InsertUserProgress): Promise<UserProgress>;
  getStats(): Promise<UserStats>;
  updateStats(stats: Partial<UserStats>): Promise<UserStats>;
}

export class MemoryStorage implements IStorage {
  private progressEntries: UserProgress[] = [];
  private stats: UserStats = {
    id: 1,
    totalXp: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastSessionDate: null,
    totalSessions: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    achievementsJson: "[]",
  };

  async getProgress(lessonId: number, exerciseId: number): Promise<UserProgress | undefined> {
    return this.progressEntries.find(
      (entry) => entry.lessonId === lessonId && entry.exerciseId === exerciseId
    );
  }

  async getAllProgress(): Promise<UserProgress[]> {
    return [...this.progressEntries];
  }

  async upsertProgress(data: InsertUserProgress): Promise<UserProgress> {
    const existing = await this.getProgress(data.lessonId, data.exerciseId);
    if (existing) {
      existing.totalItems = data.totalItems ?? existing.totalItems;
      existing.correctItems = data.correctItems ?? existing.correctItems;
      existing.completed = data.completed ?? existing.completed;
      existing.xpEarned = data.xpEarned ?? existing.xpEarned;
      existing.lastAttempt = data.lastAttempt ?? existing.lastAttempt ?? null;
      return existing;
    }

    const created: UserProgress = {
      id: this.progressEntries.length + 1,
      lessonId: data.lessonId,
      exerciseId: data.exerciseId,
      totalItems: data.totalItems ?? 0,
      correctItems: data.correctItems ?? 0,
      completed: data.completed ?? 0,
      xpEarned: data.xpEarned ?? 0,
      lastAttempt: data.lastAttempt ?? null,
    };
    this.progressEntries.push(created);
    return created;
  }

  async getStats(): Promise<UserStats> {
    return { ...this.stats };
  }

  async updateStats(data: Partial<UserStats>): Promise<UserStats> {
    this.stats = {
      ...this.stats,
      ...data,
      id: this.stats.id,
    };
    return { ...this.stats };
  }
}

export const storage = new MemoryStorage();
