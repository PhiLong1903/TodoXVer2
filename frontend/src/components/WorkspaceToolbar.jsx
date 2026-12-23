import React, { useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Bell,
  BellOff,
  CalendarDays,
  Clock,
  Download,
  Flame,
  Kanban,
  Keyboard,
  List,
  Lock,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { WorkspaceModes } from "@/lib/data";
import { cn } from "@/lib/utils";

const MODE_ICONS = {
  list: List,
  kanban: Kanban,
  calendar: CalendarDays,
  analytics: BarChart3,
  trash: Trash2,
};

const VIP_MODES = new Set(["kanban", "calendar", "analytics"]);

const WorkspaceToolbar = ({
  isVip = false,
  onRequireVip,
  workspaceMode,
  onSelectWorkspaceMode,
  trashCount,
  overdueCount,
  dueSoonCount,
  onJumpToDeadlineView,
  pomodoroOpen,
  pomodoroRunning,
  pomodoroClock,
  onTogglePomodoro,
  notificationsEnabled,
  onToggleNotifications,
  onExportCsv,
  onExportJson,
  onOpenShortcuts,
  theme,
  onToggleTheme,
  totalExportCount,
}) => {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <section
      aria-label="Thanh công cụ không gian làm việc"
      className="space-y-3 pb-3 border-b border-border"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Chế độ hiển thị"
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-secondary border border-border w-fit"
        >
          {WorkspaceModes.map((m) => {
            const Icon = MODE_ICONS[m.value] || List;
            const isActive = workspaceMode === m.value;
            const locked = !isVip && VIP_MODES.has(m.value);
            return (
              <button
                key={m.value}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => {
                  if (locked) {
                    onRequireVip?.(`Chế độ xem ${m.label}`);
                    return;
                  }
                  onSelectWorkspaceMode(m.value);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  isActive
                    ? "bg-card text-foreground shadow-sm"
                    : locked
                      ? "text-muted-foreground/75 hover:text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{m.label}</span>
                {locked && (
                  <Lock className="size-3 text-[hsl(var(--warning))] shrink-0" />
                )}
                {m.value === "trash" && trashCount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                    ({trashCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant={pomodoroOpen || pomodoroRunning ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              if (!isVip) {
                onRequireVip?.("Bộ đếm tập trung Pomodoro");
                return;
              }
              onTogglePomodoro();
            }}
            className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            title="Mở hoặc ẩn bộ đếm tập trung Pomodoro (VIP)"
          >
            <Flame
              className={cn(
                "size-3.5",
                pomodoroRunning ? "text-primary" : ""
              )}
            />
            <span className="font-mono tabular-nums">
              {pomodoroRunning ? `Pomodoro ${pomodoroClock}` : "Pomodoro"}
            </span>
            {!isVip && (
              <Lock className="size-3 text-[hsl(var(--warning))] shrink-0" />
            )}
          </Button>

          <Button
            type="button"
            variant={notificationsEnabled ? "secondary" : "ghost"}
            size="sm"
            onClick={onToggleNotifications}
            className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            title="Bật hoặc tắt nhắc nhở hạn chót trên trình duyệt"
          >
            {notificationsEnabled ? (
              <>
                <Bell className="size-3.5 text-primary" />
                <span>Nhắc hẹn: Bật</span>
              </>
            ) : (
              <>
                <BellOff className="size-3.5" />
                <span>Nhắc hẹn: Tắt</span>
              </>
            )}
          </Button>

          {isVip ? (
            <Popover open={exportOpen} onOpenChange={setExportOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={totalExportCount === 0}
                  className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="size-3.5" />
                  <span>Xuất dữ liệu</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-1.5">
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onExportCsv();
                      setExportOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs rounded-md hover:bg-accent text-foreground transition-colors cursor-pointer"
                  >
                    Xuất định dạng CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExportJson();
                      setExportOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs rounded-md hover:bg-accent text-foreground transition-colors cursor-pointer"
                  >
                    Xuất định dạng JSON
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onRequireVip?.("Xuất dữ liệu CSV / JSON")}
              className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>Xuất dữ liệu</span>
              <Lock className="size-3 text-[hsl(var(--warning))] shrink-0" />
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenShortcuts}
            className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            title="Xem phím tắt (?)"
          >
            <Keyboard className="size-3.5" />
            <span>Phím tắt</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleTheme}
            className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            title="Chuyển đổi chế độ Sáng / Tối (T)"
          >
            {theme === "dark" ? (
              <>
                <Sun className="size-3.5" />
                <span>Sáng</span>
              </>
            ) : (
              <>
                <Moon className="size-3.5" />
                <span>Tối</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {overdueCount > 0 && (
          <button
            type="button"
            onClick={() => onJumpToDeadlineView("overdue")}
            className="inline-flex items-center gap-1.5 text-destructive hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <AlertCircle className="size-3.5 shrink-0" />
            <span className="tabular-nums">{overdueCount} việc quá hạn</span>
          </button>
        )}

        {dueSoonCount > 0 && (
          <button
            type="button"
            onClick={() => onJumpToDeadlineView("upcoming")}
            className="inline-flex items-center gap-1.5 text-[hsl(var(--warning))] hover:underline font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Clock className="size-3.5 shrink-0" />
            <span className="tabular-nums">
              {dueSoonCount} việc đến hạn trong 24h
            </span>
          </button>
        )}

        {overdueCount === 0 && dueSoonCount === 0 && (
          <span className="text-muted-foreground">
            Không có công việc quá hạn hoặc sắp đến hạn
          </span>
        )}
      </div>
    </section>
  );
};

export default WorkspaceToolbar;
