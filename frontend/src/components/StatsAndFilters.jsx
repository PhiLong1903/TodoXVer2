import React from "react";
import { RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DateOptions,
  FilterType,
  PriorityConfig,
  SortOptions,
} from "@/lib/data";
import { cn } from "@/lib/utils";

const StatsAndFilters = ({
  activeTasksCount = 0,
  completedTasksCount = 0,
  overdueTasksCount = 0,
  searchQuery,
  setSearchQuery,
  searchInputRef,
  filter,
  setFilter,
  priorityFilter,
  setPriorityFilter,
  tagFilter,
  setTagFilter,
  availableTags = [],
  dateQuery,
  setDateQuery,
  sortBy,
  setSortBy,
  hasActiveFilters,
  onResetFilters,
}) => {
  return (
    <section aria-label="Thống kê, tìm kiếm và lọc" className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
          <span>
            <strong className="font-semibold text-foreground">
              {activeTasksCount}
            </strong>{" "}
            đang làm
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-success">
              {completedTasksCount}
            </strong>{" "}
            đã xong
          </span>
          {overdueTasksCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-destructive">
                  {overdueTasksCount}
                </strong>{" "}
                quá hạn
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-secondary border border-border w-fit">
          {Object.entries(FilterType).map(([type, label]) => {
            const isSelected = filter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setFilter(type)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  isSelected
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-5 relative">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tiêu đề hoặc #thẻ... (/ hoặc Ctrl+K)"
            className="h-9 pl-9 pr-8 text-xs bg-card border-border"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="sm:col-span-7 flex flex-wrap items-center gap-2">
          <select
            aria-label="Lọc theo độ ưu tiên"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            <option value="all">Ưu tiên: Tất cả</option>
            {Object.entries(PriorityConfig).map(([key, cfg]) => (
              <option key={key} value={key}>
                Ưu tiên: {cfg.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo thẻ"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            <option value="all">Thẻ: Tất cả</option>
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo thời gian"
            value={dateQuery}
            onChange={(e) => setDateQuery(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            {DateOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sắp xếp danh sách"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 rounded-md border border-border bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
          >
            {SortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9 px-2.5 gap-1 text-xs text-muted-foreground hover:text-foreground whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Đặt lại</span>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};

export default StatsAndFilters;
