import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const THIRTY_MINUTES_MS = 30 * 60 * 1000;

export function isTaskOverdue(task, nowMs) {
  if (task.deletedAt || task.status === "completed" || !task.dueAt) return false;
  return new Date(task.dueAt).getTime() < nowMs;
}

export function isTaskDueSoon(task, nowMs) {
  if (task.deletedAt || task.status === "completed" || !task.dueAt) return false;
  const dueMs = new Date(task.dueAt).getTime();
  return dueMs >= nowMs && dueMs - nowMs <= TWENTY_FOUR_HOURS_MS;
}

export function useDeadlineReminders(tasks, notificationsEnabled) {
  const notifiedIdsRef = useRef(new Set());
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 60000);
    return () => clearInterval(id);
  }, []);

  const { overdueTasks, dueSoonTasks } = useMemo(() => {
    const overdue = [];
    const dueSoon = [];

    for (const task of tasks) {
      if (isTaskOverdue(task, nowMs)) {
        overdue.push(task);
      } else if (isTaskDueSoon(task, nowMs)) {
        dueSoon.push(task);
      }
    }

    return { overdueTasks: overdue, dueSoonTasks: dueSoon };
  }, [tasks, nowMs]);

  useEffect(() => {
    if (!notificationsEnabled) return;

    const checkAndNotify = () => {
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (Notification.permission !== "granted") return;

      const currentMs = Date.now();
      for (const task of tasks) {
        if (task.deletedAt || task.status === "completed" || !task.dueAt) {
          continue;
        }
        if (notifiedIdsRef.current.has(task._id)) continue;

        const diffMs = new Date(task.dueAt).getTime() - currentMs;
        if (diffMs <= THIRTY_MINUTES_MS && diffMs > -TWENTY_FOUR_HOURS_MS) {
          notifiedIdsRef.current.add(task._id);
          const isLate = diffMs < 0;
          const body = isLate
            ? `Đã quá hạn: ${task.title}`
            : `Sắp đến hạn: ${task.title}`;
          try {
            new Notification("Nhắc nhở TodoX", { body });
          } catch {
            // Fallback to in-app toast if browser blocks Notification constructor
          }
          toast.warning(body);
        }
      }
    };

    checkAndNotify();
    const intervalId = setInterval(checkAndNotify, 60000);
    return () => clearInterval(intervalId);
  }, [tasks, notificationsEnabled]);

  return { overdueTasks, dueSoonTasks, nowMs };
}
