import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isTaskOverdue } from "@/hooks/useDeadlineReminders";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function toDayKey(dateObj) {
  const d = new Date(dateObj);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

const CalendarView = ({
  tasks,
  nowMs,
  onOpenDetail,
  onRescheduleDueAt,
  onQuickCreateForDate,
}) => {
  const [cursorDate, setCursorDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverDayKey, setDragOverDayKey] = useState(null);
  const [quickAddDayKey, setQuickAddDayKey] = useState(null);
  const [quickTitle, setQuickTitle] = useState("");

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();
  const todayKey = toDayKey(nowMs);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const dateObj = new Date(year, month, 1 - startOffset + i);
      cells.push({
        dateObj,
        dayKey: toDayKey(dateObj),
        inCurrentMonth: dateObj.getMonth() === month,
        dayNumber: dateObj.getDate(),
      });
    }
    return cells;
  }, [year, month]);

  const { tasksByDay, unscheduledTasks } = useMemo(() => {
    const map = new Map();
    const noDate = [];

    for (const task of tasks) {
      if (!task.dueAt) {
        if (task.status === "active") noDate.push(task);
        continue;
      }
      const key = toDayKey(task.dueAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(task);
    }

    return { tasksByDay: map, unscheduledTasks: noDate };
  }, [tasks]);

  const handleDropOnDay = (e, dayObj) => {
    e.preventDefault();
    const taskId = draggingTaskId || e.dataTransfer.getData("text/plain");
    setDraggingTaskId(null);
    setDragOverDayKey(null);
    if (!taskId) return;

    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    const nextDue = new Date(dayObj.dateObj);
    if (task.dueAt) {
      const prev = new Date(task.dueAt);
      nextDue.setHours(prev.getHours(), prev.getMinutes(), 0, 0);
    } else {
      nextDue.setHours(18, 0, 0, 0);
    }

    onRescheduleDueAt(taskId, nextDue);
  };

  const handleQuickAddSubmit = async (e, dayObj) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    const dueDate = new Date(dayObj.dateObj);
    dueDate.setHours(18, 0, 0, 0);
    await onQuickCreateForDate(trimmed, dueDate);
    setQuickTitle("");
    setQuickAddDayKey(null);
  };

  const monthLabel = new Intl.DateTimeFormat("vi-VN", {
    month: "long",
    year: "numeric",
  }).format(cursorDate);

  return (
    <section aria-label="Chế độ xem Lịch" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <h3 className="text-base font-semibold font-display capitalize text-foreground">
          {monthLabel}
        </h3>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const now = new Date();
              setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="text-xs cursor-pointer"
          >
            Hôm nay
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setCursorDate(new Date(year, month - 1, 1))}
            aria-label="Tháng trước"
            className="size-8 cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setCursorDate(new Date(year, month + 1, 1))}
            aria-label="Tháng sau"
            className="size-8 cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border bg-secondary/40">
          {WEEKDAYS.map((dayName) => (
            <div
              key={dayName}
              className="py-2 text-center text-xs font-semibold text-muted-foreground"
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {calendarCells.map((cell) => {
            const dayTasks = tasksByDay.get(cell.dayKey) || [];
            const isToday = cell.dayKey === todayKey;
            const isOver = dragOverDayKey === cell.dayKey;

            return (
              <div
                key={cell.dayKey}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverDayKey !== cell.dayKey) {
                    setDragOverDayKey(cell.dayKey);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverDayKey === cell.dayKey) setDragOverDayKey(null);
                }}
                onDrop={(e) => handleDropOnDay(e, cell)}
                className={cn(
                  "min-h-[112px] border-b border-r border-border p-1.5 flex flex-col gap-1 transition-colors group",
                  !cell.inCurrentMonth && "bg-secondary/20 opacity-60",
                  isOver && "bg-primary/10"
                )}
              >
                <div className="flex items-center justify-between px-0.5">
                  <span
                    className={cn(
                      "text-xs font-mono tabular-nums size-6 flex items-center justify-center rounded-md",
                      isToday
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground"
                    )}
                  >
                    {cell.dayNumber}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddDayKey(
                        quickAddDayKey === cell.dayKey ? null : cell.dayKey
                      );
                      setQuickTitle("");
                    }}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-primary transition-opacity cursor-pointer"
                    title={`Thêm việc cho ngày ${cell.dayNumber}/${cell.dateObj.getMonth() + 1}`}
                    aria-label={`Thêm việc ngày ${cell.dayNumber}`}
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>

                {quickAddDayKey === cell.dayKey && (
                  <form
                    onSubmit={(e) => handleQuickAddSubmit(e, cell)}
                    className="pt-0.5"
                  >
                    <input
                      autoFocus
                      type="text"
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setQuickAddDayKey(null);
                      }}
                      placeholder="Tên việc + Enter"
                      className="w-full rounded border border-primary bg-background px-1.5 py-1 text-[11px] text-foreground focus:outline-none"
                    />
                  </form>
                )}

                <div className="space-y-1 overflow-y-auto max-h-24">
                  {dayTasks.map((t) => {
                    const overdue = isTaskOverdue(t, nowMs);
                    return (
                      <button
                        key={t._id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          setDraggingTaskId(t._id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", t._id);
                        }}
                        onDragEnd={() => {
                          setDraggingTaskId(null);
                          setDragOverDayKey(null);
                        }}
                        onClick={() => onOpenDetail(t)}
                        className={cn(
                          "w-full text-left px-1.5 py-1 rounded border text-[11px] leading-tight truncate cursor-pointer transition-colors",
                          t.status === "completed"
                            ? "border-border/60 bg-secondary/40 text-muted-foreground line-through"
                            : overdue
                              ? "border-destructive/40 bg-destructive/10 text-destructive font-medium"
                              : "border-border bg-background hover:border-primary/60 text-foreground"
                        )}
                        title={t.title}
                      >
                        {t.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {unscheduledTasks.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <Clock className="size-3.5" />
              Việc chưa có hạn chót (kéo thả vào ô ngày để lên lịch)
            </span>
            <span className="font-mono tabular-nums">
              {unscheduledTasks.length} việc
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduledTasks.slice(0, 12).map((t) => (
              <button
                key={t._id}
                type="button"
                draggable
                onDragStart={(e) => {
                  setDraggingTaskId(t._id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", t._id);
                }}
                onDragEnd={() => {
                  setDraggingTaskId(null);
                  setDragOverDayKey(null);
                }}
                onClick={() => onOpenDetail(t)}
                className="px-2.5 py-1 text-xs rounded-md border border-border bg-background hover:border-primary/60 text-foreground cursor-grab active:cursor-grabbing truncate max-w-[220px]"
              >
                {t.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default CalendarView;
