import { useMemo } from "react";

function toLocalDayKey(dateObj) {
  const d = new Date(dateObj);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function useAnalyticsMetrics(activeWorkspaceTasks, nowMs) {
  return useMemo(() => {
    const completedDayKeys = new Set();
    const completionCountByDay = new Map();
    let completedToday = 0;
    let completedTotal = 0;
    let completedWithDueOnTime = 0;
    let completedWithDueTotal = 0;
    let totalFocusMinutes = 0;
    let totalPomodoros = 0;

    const byPriority = {
      high: { active: 0, completed: 0 },
      medium: { active: 0, completed: 0 },
      low: { active: 0, completed: 0 },
    };

    const tagCounter = new Map();

    const todayKey = toLocalDayKey(nowMs);

    for (const task of activeWorkspaceTasks) {
      totalFocusMinutes += task.focusMinutes || 0;
      totalPomodoros += task.pomodoroCount || 0;

      const prioBucket = byPriority[task.priority] || byPriority.medium;
      if (task.status === "completed") {
        prioBucket.completed += 1;
        completedTotal += 1;

        if (task.completedAt) {
          const dayKey = toLocalDayKey(task.completedAt);
          completedDayKeys.add(dayKey);
          completionCountByDay.set(
            dayKey,
            (completionCountByDay.get(dayKey) || 0) + 1
          );
          if (dayKey === todayKey) {
            completedToday += 1;
          }
          if (task.dueAt) {
            completedWithDueTotal += 1;
            if (
              new Date(task.completedAt).getTime() <=
              new Date(task.dueAt).getTime()
            ) {
              completedWithDueOnTime += 1;
            }
          }
        }
      } else {
        prioBucket.active += 1;
      }

      for (const tag of task.tags || []) {
        tagCounter.set(tag, (tagCounter.get(tag) || 0) + 1);
      }
    }

    // Current streak (consecutive days ending today or yesterday)
    let currentStreak = 0;
    const cursor = new Date(nowMs);
    cursor.setHours(0, 0, 0, 0);
    if (!completedDayKeys.has(toLocalDayKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (completedDayKeys.has(toLocalDayKey(cursor))) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    // Best streak across all recorded completion days
    let bestStreak = 0;
    const sortedKeys = Array.from(completedDayKeys).sort();
    let run = 0;
    let prevDate = null;
    for (const key of sortedKeys) {
      const [y, m, d] = key.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      if (prevDate) {
        const diffDays = Math.round((dt - prevDate) / 86400000);
        run = diffDays === 1 ? run + 1 : 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDate = dt;
    }

    // Last 7 days bar chart data
    const last7Days = [];
    const weekdayFmt = new Intl.DateTimeFormat("vi-VN", { weekday: "short" });
    const dayFmt = new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
    });

    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowMs);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = toLocalDayKey(d);
      last7Days.push({
        dateKey: key,
        weekday: i === 0 ? "Hôm nay" : weekdayFmt.format(d),
        dateLabel: dayFmt.format(d),
        count: completionCountByDay.get(key) || 0,
      });
    }

    const topTags = Array.from(tagCounter.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, count]) => ({ tag, count }));

    const onTimeRate =
      completedWithDueTotal > 0
        ? Math.round((completedWithDueOnTime / completedWithDueTotal) * 100)
        : null;

    return {
      totalTasks: activeWorkspaceTasks.length,
      completedToday,
      completedTotal,
      onTimeRate,
      currentStreak,
      bestStreak,
      totalFocusMinutes,
      totalPomodoros,
      last7Days,
      byPriority,
      topTags,
    };
  }, [activeWorkspaceTasks, nowMs]);
}
