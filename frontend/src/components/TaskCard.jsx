import React, { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  FileText,
  Flag,
  Flame,
  GripVertical,
  Play,
  Repeat,
  Square,
  SquarePen,
  Trash2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PriorityConfig, RecurrenceConfig } from "@/lib/data";
import { isTaskDueSoon, isTaskOverdue } from "@/hooks/useDeadlineReminders";

function formatShortDateTime(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const TaskCard = ({
  task,
  nowMs,
  canReorder,
  isFirst,
  isLast,
  isDragging,
  isDragOver,
  isPomodoroActive,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMoveRelative,
  onToggleStatus,
  onToggleSubtask,
  onOpenDetail,
  onStartPomodoro,
  onDeleteTask,
  onTagClick,
}) => {
  const [subtasksExpanded, setSubtasksExpanded] = useState(false);

  const overdue = isTaskOverdue(task, nowMs);
  const dueSoon = isTaskDueSoon(task, nowMs);
  const priorityInfo = PriorityConfig[task.priority] || PriorityConfig.medium;
  const recurrenceInfo =
    task.recurrence && task.recurrence !== "none"
      ? RecurrenceConfig[task.recurrence]
      : null;

  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s) => s.done).length;
  const subtaskProgressPct =
    subtasks.length > 0 ? Math.round((doneSubtasks / subtasks.length) * 100) : 0;

  const priorityTextClass =
    task.priority === "high"
      ? "text-destructive font-medium"
      : task.priority === "medium"
        ? "text-[hsl(var(--warning))] font-medium"
        : "text-muted-foreground";

  return (
    <Card
      draggable={canReorder}
      onDragStart={(e) => canReorder && onDragStart(e, task._id)}
      onDragOver={(e) => canReorder && onDragOver(e, task._id)}
      onDrop={(e) => canReorder && onDrop(e, task._id)}
      onDragEnd={onDragEnd}
      className={cn(
        "px-4 py-3.5 bg-card border border-border transition-colors duration-150 group",
        task.status === "completed" && "opacity-75",
        isDragging && "opacity-45",
        isDragOver && "border-primary ring-1 ring-primary/40",
        isPomodoroActive && "border-primary/70"
      )}
    >
      <div className="flex items-start gap-3">
        {canReorder && (
          <div
            className="mt-1 text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing shrink-0"
            title="Kéo để sắp xếp lại thứ tự"
            aria-label="Kéo để sắp xếp lại"
          >
            <GripVertical className="size-4" />
          </div>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onToggleStatus(task)}
          aria-label={
            task.status === "completed"
              ? `Mở lại công việc ${task.title}`
              : `Đánh dấu hoàn thành ${task.title}`
          }
          className={cn(
            "shrink-0 size-7 mt-0.5 rounded-full cursor-pointer",
            task.status === "completed"
              ? "text-success hover:text-success/80"
              : "text-muted-foreground hover:text-primary"
          )}
        >
          {task.status === "completed" ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <Circle className="size-5" />
          )}
        </Button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p
              onClick={() => onOpenDetail(task)}
              className={cn(
                "text-sm sm:text-[15px] font-medium leading-snug break-words cursor-pointer hover:text-primary transition-colors",
                task.status === "completed"
                  ? "line-through text-muted-foreground"
                  : "text-foreground"
              )}
            >
              {task.title}
            </p>
          </div>

          {task.notes && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-1 flex items-center gap-1">
              <FileText className="size-3 shrink-0" />
              <span className="truncate">{task.notes}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs text-muted-foreground">
            <span
              className={cn(
                "inline-flex items-center gap-1 whitespace-nowrap",
                priorityTextClass
              )}
            >
              <Flag className="size-3 shrink-0" />
              <span>Ưu tiên: {priorityInfo.label}</span>
            </span>

            {recurrenceInfo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-primary whitespace-nowrap">
                  <Repeat className="size-3 shrink-0" />
                  <span>{recurrenceInfo.label}</span>
                </span>
              </>
            )}

            {subtasks.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setSubtasksExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-foreground hover:text-primary font-mono tabular-nums whitespace-nowrap cursor-pointer"
                >
                  {subtasksExpanded ? (
                    <ChevronDown className="size-3 shrink-0" />
                  ) : (
                    <ChevronRight className="size-3 shrink-0" />
                  )}
                  <span>
                    {doneSubtasks}/{subtasks.length} bước
                  </span>
                </button>
              </>
            )}

            {task.dueAt && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap",
                    overdue
                      ? "text-destructive font-medium"
                      : dueSoon
                        ? "text-[hsl(var(--warning))] font-medium"
                        : "text-muted-foreground"
                  )}
                >
                  {overdue ? (
                    <AlertCircle className="size-3 shrink-0" />
                  ) : (
                    <Clock className="size-3 shrink-0" />
                  )}
                  <span>
                    {overdue
                      ? `Quá hạn (${formatShortDateTime(task.dueAt)})`
                      : dueSoon
                        ? `Sắp đến hạn (${formatShortDateTime(task.dueAt)})`
                        : `Hạn: ${formatShortDateTime(task.dueAt)}`}
                  </span>
                </span>
              </>
            )}

            {(task.focusMinutes || 0) > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
                  <Flame className="size-3 text-primary shrink-0" />
                  <span>{task.focusMinutes}p tập trung</span>
                </span>
              </>
            )}

            {task.tags && task.tags.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  {task.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onTagClick(tag)}
                      className="text-primary hover:underline underline-offset-2 cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </span>
              </>
            )}

            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums whitespace-nowrap">
              <Calendar className="size-3 shrink-0" />
              <span>{formatShortDateTime(task.createdAt)}</span>
            </span>
          </div>

          {subtasks.length > 0 && (
            <div className="mt-2 h-1 w-full max-w-xs rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-200"
                style={{ width: `${subtaskProgressPct}%` }}
              />
            </div>
          )}

          {subtasksExpanded && subtasks.length > 0 && (
            <ul className="mt-2.5 space-y-1.5 pl-1 border-t border-border/70 pt-2">
              {subtasks.map((sub) => (
                <li key={sub.id} className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onToggleSubtask(task, sub.id)}
                    className={cn(
                      "shrink-0 cursor-pointer",
                      sub.done ? "text-success" : "text-muted-foreground"
                    )}
                    aria-label={`Đánh dấu bước ${sub.title}`}
                  >
                    {sub.done ? (
                      <CheckSquare className="size-3.5" />
                    ) : (
                      <Square className="size-3.5" />
                    )}
                  </button>
                  <span
                    className={cn(
                      "break-words",
                      sub.done
                        ? "line-through text-muted-foreground"
                        : "text-foreground"
                    )}
                  >
                    {sub.title}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
          {task.status === "active" && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onStartPomodoro(task._id)}
              aria-label="Bắt đầu phiên tập trung Pomodoro"
              title="Tập trung Pomodoro"
              className={cn(
                "size-7 cursor-pointer",
                isPomodoroActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-primary"
              )}
            >
              <Play className="size-3.5" />
            </Button>
          )}

          {canReorder && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isFirst}
                onClick={() => onMoveRelative(task._id, -1)}
                aria-label="Di chuyển lên"
                title="Di chuyển lên"
                className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={isLast}
                onClick={() => onMoveRelative(task._id, 1)}
                aria-label="Di chuyển xuống"
                title="Di chuyển xuống"
                className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <ArrowDown className="size-3.5" />
              </Button>
            </>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onOpenDetail(task)}
            aria-label="Mở chi tiết và chỉnh sửa"
            title="Chi tiết & chỉnh sửa"
            className="size-7 text-muted-foreground hover:text-info cursor-pointer"
          >
            <SquarePen className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDeleteTask(task._id)}
            aria-label="Chuyển vào thùng rác"
            title="Chuyển vào thùng rác"
            className="size-7 text-muted-foreground hover:text-destructive cursor-pointer"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default TaskCard;
