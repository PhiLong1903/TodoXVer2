import React from "react";
import {
  Check,
  Flame,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PomodoroModes } from "@/lib/data";
import { cn } from "@/lib/utils";

function formatClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const PomodoroTimerBar = ({
  isOpen,
  onClose,
  mode,
  onSelectMode,
  isRunning,
  secondsLeft,
  onToggleRunning,
  onReset,
  onFinishEarly,
  attachedTaskId,
  onAttachTask,
  activeTasks,
}) => {
  if (!isOpen) return null;

  const currentTask = activeTasks.find((t) => t._id === attachedTaskId);
  const totalSeconds =
    (PomodoroModes[mode]?.minutes || PomodoroModes.focus.minutes) * 60;
  const hasElapsedFocus = mode === "focus" && secondsLeft < totalSeconds - 59;

  return (
    <section
      aria-label="Bộ đếm tập trung Pomodoro"
      className="rounded-xl border border-primary/40 bg-card p-4 shadow-sm space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Flame className="size-4 text-primary shrink-0" />
          <h3 className="text-sm font-semibold font-display text-foreground">
            Chế độ Tập trung Pomodoro
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-secondary border border-border">
          {Object.entries(PomodoroModes).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => onSelectMode(key)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                mode === key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {cfg.label} ({cfg.minutes}p)
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Ẩn bộ đếm Pomodoro"
          className="size-7 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-4">
          <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-foreground">
            {formatClock(secondsLeft)}
          </span>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={onToggleRunning}
              className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Pause className="size-3.5" />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="size-3.5" />
                  <span>Bắt đầu</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReset}
              className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Đặt lại</span>
            </Button>

            {hasElapsedFocus && attachedTaskId && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onFinishEarly}
                className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                title="Lưu số phút đã tập trung vào công việc"
              >
                <Check className="size-3.5" />
                <span>Lưu phiên</span>
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="text-muted-foreground whitespace-nowrap shrink-0">
            Công việc gắn kèm:
          </span>
          <select
            aria-label="Chọn công việc cho Pomodoro"
            value={attachedTaskId || ""}
            onChange={(e) => onAttachTask(e.target.value || null)}
            className="h-8 max-w-[240px] rounded-md border border-border bg-background px-2 text-xs text-foreground truncate cursor-pointer"
          >
            <option value="">-- Không gắn công việc --</option>
            {activeTasks.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title}
              </option>
            ))}
          </select>
          {currentTask && (
            <span className="hidden lg:inline font-mono tabular-nums text-muted-foreground whitespace-nowrap">
              ({currentTask.focusMinutes || 0}p)
            </span>
          )}
        </div>
      </div>
    </section>
  );
};

export default PomodoroTimerBar;
