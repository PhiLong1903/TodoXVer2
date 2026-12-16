import React from "react";
import { Circle, Plus, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const TaskEmptyState = ({
  filter,
  hasActiveFilters,
  onResetFilters,
  onFocusAddTask,
}) => {
  const title = hasActiveFilters
    ? "Không tìm thấy công việc phù hợp"
    : filter === "active"
      ? "Không còn công việc nào đang chờ"
      : filter === "completed"
        ? "Chưa có công việc nào được hoàn thành"
        : "Chưa có công việc nào được tạo";

  const description = hasActiveFilters
    ? "Thử thay đổi từ khóa tìm kiếm hoặc xóa bớt điều kiện lọc hiện tại."
    : filter === "all"
      ? "Tạo công việc đầu tiên để bắt đầu sắp xếp ngày làm việc của bạn."
      : 'Chuyển sang tab "Tất cả" để xem các công việc ở trạng thái khác.';

  return (
    <Card className="p-8 text-center border border-border bg-card shadow-sm">
      <div className="space-y-3 max-w-sm mx-auto">
        <Circle className="mx-auto size-10 text-muted-foreground/60" />
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>

        <div className="pt-2 flex justify-center">
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetFilters}
              className="gap-1.5 text-xs cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Đặt lại bộ lọc</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={onFocusAddTask}
              className="gap-1.5 text-xs cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Tạo công việc mới</span>
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

export default TaskEmptyState;