import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Flag,
  Flame,
  ListChecks,
  Play,
  Repeat,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BoardColumns, PriorityConfig } from "@/lib/data";
import { isTaskDueSoon, isTaskOverdue } from "@/hooks/useDeadlineReminders";
import { cn } from "@/lib/utils";

function formatShortDate(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

const KanbanBoardView = ({
  tasks,
  nowMs,
  activePomodoroTaskId,
  onMoveColumn,
  onOpenDetail,
  onStartPomodoro,
  onDeleteTask,
}) => {
  const [draggingTaskId, setDraggingTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const grouped = {
    todo: tasks.filter(
      (t) =>
        t.status !== "completed" &&
        (t.boardColumn === "todo" || !t.boardColumn)
    ),
    in_progress: tasks.filter(
      (t) => t.status !== "completed" && t.boardColumn === "in_progress"
    ),
    done: tasks.filter((t) => t.status === "completed"),
  };

  const handleDragStart = (e, taskId) => {
    setDraggingTaskId(taskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", taskId);
  };

  const handleDropOnColumn = (e, targetCol) => {
    e.preventDefault();
    const taskId = draggingTaskId || e.dataTransfer.getData("text/plain");
    setDraggingTaskId(null);
    setDragOverCol(null);
    if (!taskId) return;
    const task = tasks.find((t) => t._id === taskId);
    if (task) {
      onMoveColumn(task, targetCol);
    }
  };

  return (
    <section
      aria-label="Bảng Kanban"
      className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start"
    >
      {BoardColumns.map((col, colIndex) => {
        const columnTasks = grouped[col.value] || [];
        const isOver = dragOverCol === col.value;

        return (
          <div
            key={col.value}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== col.value) setDragOverCol(col.value);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.value) setDragOverCol(null);
            }}
            onDrop={(e) => handleDropOnColumn(e, col.value)}
            className={cn(
              "rounded-xl border bg-card/60 p-3.5 min-h-[340px] flex flex-col gap-3 transition-colors",
              isOver ? "border-primary bg-primary/5" : "border-border"
            )}
          >
            <div className="flex items-center justify-between px-1 pb-2 border-b border-border">
              <h3 className="text-sm font-semibold font-display text-foreground">
                {col.label}
              </h3>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                {columnTasks.length}
              </span>
            </div>

            {columnTasks.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-center px-3 py-8 text-xs text-muted-foreground border border-dashed border-border/70 rounded-lg">
                Kéo công việc vào cột {col.label}
              </div>
            ) : (
              <div className="space-y-2.5">
                {columnTasks.map((task) => {
                  const overdue = isTaskOverdue(task, nowMs);
                  const dueSoon = isTaskDueSoon(task, nowMs);
                  const priorityInfo =
                    PriorityConfig[task.priority] || PriorityConfig.medium;
                  const subtasks = task.subtasks || [];
                  const doneSub = subtasks.filter((s) => s.done).length;
                  const prevCol =
                    colIndex > 0 ? BoardColumns[colIndex - 1].value : null;
                  const nextCol =
                    colIndex < BoardColumns.length - 1
                      ? BoardColumns[colIndex + 1].value
                      : null;

                  return (
                    <div
                      key={task._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task._id)}
                      onDragEnd={() => {
                        setDraggingTaskId(null);
                        setDragOverCol(null);
                      }}
                      className={cn(
                        "rounded-lg border border-border bg-card p-3 space-y-2 cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors group",
                        draggingTaskId === task._id && "opacity-45",
                        activePomodoroTaskId === task._id && "border-primary"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(task)}
                          className={cn(
                            "text-left text-sm font-medium leading-snug hover:text-primary transition-colors cursor-pointer flex-1",
                            task.status === "completed"
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          )}
                        >
                          {task.title}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 whitespace-nowrap",
                            task.priority === "high"
                              ? "text-destructive font-medium"
                              : task.priority === "medium"
                                ? "text-[hsl(var(--warning))]"
                                : "text-muted-foreground"
                          )}
                        >
                          <Flag className="size-3" />
                          <span>{priorityInfo.label}</span>
                        </span>

                        {subtasks.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <ListChecks className="size-3" />
                              <span>
                                {doneSub}/{subtasks.length}
                              </span>
                            </span>
                          </>
                        )}

                        {task.recurrence && task.recurrence !== "none" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <Repeat
                              className="size-3 text-primary"
                              aria-label="Lặp lại"
                            />
                          </>
                        )}

                        {task.dueAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 font-mono tabular-nums",
                                overdue
                                  ? "text-destructive font-medium"
                                  : dueSoon
                                    ? "text-[hsl(var(--warning))]"
                                    : ""
                              )}
                            >
                              {overdue ? (
                                <AlertCircle className="size-3" />
                              ) : (
                                <Clock className="size-3" />
                              )}
                              <span>{formatShortDate(task.dueAt)}</span>
                            </span>
                          </>
                        )}

                        {(task.focusMinutes || 0) > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-primary">
                              <Flame className="size-3" />
                              <span>{task.focusMinutes}p</span>
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-border/60">
                        <div className="flex items-center gap-1">
                          {prevCol && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onMoveColumn(task, prevCol)}
                              className="size-6 text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Chuyển sang cột trước"
                              aria-label="Chuyển sang cột trước"
                            >
                              <ArrowLeft className="size-3.5" />
                            </Button>
                          )}
                          {nextCol && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onMoveColumn(task, nextCol)}
                              className="size-6 text-muted-foreground hover:text-foreground cursor-pointer"
                              title="Chuyển sang cột tiếp theo"
                              aria-label="Chuyển sang cột tiếp theo"
                            >
                              <ArrowRight className="size-3.5" />
                            </Button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          {task.status === "active" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onStartPomodoro(task._id)}
                              className="size-6 text-muted-foreground hover:text-primary cursor-pointer"
                              title="Tập trung Pomodoro"
                              aria-label="Tập trung Pomodoro"
                            >
                              <Play className="size-3" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onDeleteTask(task._id)}
                            className="size-6 text-muted-foreground hover:text-destructive cursor-pointer"
                            title="Bỏ vào thùng rác"
                            aria-label="Bỏ vào thùng rác"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
};

export default KanbanBoardView;
