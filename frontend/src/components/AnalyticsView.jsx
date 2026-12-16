import React from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  TrendingUp,
} from "lucide-react";
import { PriorityConfig } from "@/lib/data";

const AnalyticsView = ({ metrics }) => {
  const maxDayCount = Math.max(
    1,
    ...metrics.last7Days.map((d) => d.count)
  );

  const totalPriorityTasks =
    metrics.byPriority.high.active +
    metrics.byPriority.high.completed +
    metrics.byPriority.medium.active +
    metrics.byPriority.medium.completed +
    metrics.byPriority.low.active +
    metrics.byPriority.low.completed;

  const focusHours = (metrics.totalFocusMinutes / 60).toFixed(1);

  return (
    <section aria-label="Thống kê năng suất" className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Hoàn thành hôm nay</span>
            <CheckCircle2 className="size-4 text-success" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.completedToday}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Tổng {metrics.completedTotal}/{metrics.totalTasks} việc
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Chuỗi ngày liên tiếp</span>
            <Award className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.currentStreak} ngày
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Kỷ lục: {metrics.bestStreak} ngày
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tỷ lệ đúng hạn</span>
            <Clock className="size-4 text-[hsl(var(--warning))]" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.onTimeRate !== null ? `${metrics.onTimeRate}%` : "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            Tính trên việc có hạn chót
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Tập trung Pomodoro</span>
            <Flame className="size-4 text-primary" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.totalFocusMinutes} phút
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {metrics.totalPomodoros} phiên ({focusHours} giờ)
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              <h3 className="text-sm font-semibold font-display text-foreground">
                Công việc hoàn thành trong 7 ngày qua
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              Đỉnh: {maxDayCount} việc/ngày
            </span>
          </div>

          <div className="pt-2">
            <svg
              viewBox="0 0 420 175"
              className="w-full h-48 overflow-visible"
              role="img"
              aria-label="Biểu đồ hoàn thành 7 ngày qua"
            >
              {[0, 0.5, 1].map((ratio) => {
                const y = 130 - ratio * 105;
                return (
                  <line
                    key={ratio}
                    x1="10"
                    x2="410"
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-border"
                    strokeDasharray={ratio === 0 ? undefined : "3 3"}
                    strokeWidth="1"
                  />
                );
              })}

              {metrics.last7Days.map((day, idx) => {
                const slotWidth = 400 / 7;
                const barWidth = 28;
                const x = 10 + idx * slotWidth + (slotWidth - barWidth) / 2;
                const barHeight =
                  day.count > 0 ? Math.max(8, (day.count / maxDayCount) * 105) : 2;
                const y = 130 - barHeight;

                return (
                  <g key={day.dateKey}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx="4"
                      className={
                        day.count > 0
                          ? "fill-primary transition-opacity hover:opacity-85"
                          : "fill-secondary"
                      }
                    />
                    {day.count > 0 && (
                      <text
                        x={x + barWidth / 2}
                        y={y - 6}
                        textAnchor="middle"
                        className="fill-foreground text-[11px] font-mono tabular-nums font-medium"
                      >
                        {day.count}
                      </text>
                    )}
                    <text
                      x={x + barWidth / 2}
                      y={148}
                      textAnchor="middle"
                      className="fill-muted-foreground text-[10px]"
                    >
                      {day.weekday}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={162}
                      textAnchor="middle"
                      className="fill-muted-foreground/80 text-[9px] font-mono tabular-nums"
                    >
                      {day.dateLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold font-display text-foreground">
              Phân bổ theo độ ưu tiên
            </h3>

            {["high", "medium", "low"].map((key) => {
              const bucket = metrics.byPriority[key];
              const total = bucket.active + bucket.completed;
              const pct =
                totalPriorityTasks > 0
                  ? Math.round((total / totalPriorityTasks) * 100)
                  : 0;
              return (
                <div key={key} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between tabular-nums">
                    <span className="font-medium text-foreground">
                      {PriorityConfig[key].label}
                    </span>
                    <span className="text-muted-foreground font-mono">
                      {bucket.completed} xong · {bucket.active} chờ ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div
                      className={
                        key === "high"
                          ? "h-full bg-destructive"
                          : key === "medium"
                            ? "h-full bg-[hsl(var(--warning))]"
                            : "h-full bg-primary/70"
                      }
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-border">
            <h3 className="text-sm font-semibold font-display text-foreground">
              Thẻ sử dụng nhiều nhất
            </h3>
            {metrics.topTags.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Chưa có thẻ nào được gắn cho công việc.
              </p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {metrics.topTags.map((item) => (
                  <div
                    key={item.tag}
                    className="flex items-center justify-between py-1 border-b border-border/50 last:border-0"
                  >
                    <span className="text-primary font-medium">
                      #{item.tag}
                    </span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {item.count} việc
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default AnalyticsView;
