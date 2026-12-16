import React, { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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

const TrashView = ({
  trashedTasks,
  onRestoreTask,
  onDeletePermanent,
  onEmptyTrash,
}) => {
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  if (trashedTasks.length === 0) {
    return (
      <Card className="p-8 text-center border border-border bg-card shadow-sm">
        <div className="space-y-2 max-w-sm mx-auto">
          <Trash2 className="mx-auto size-10 text-muted-foreground/60" />
          <h3 className="text-base font-semibold text-foreground">
            Thùng rác đang trống
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Các công việc bị xóa sẽ được giữ tạm tại đây để bạn có thể khôi
            phục bất cứ lúc nào.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <section aria-label="Thùng rác" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <span className="text-xs text-muted-foreground tabular-nums">
          Có{" "}
          <strong className="text-foreground font-semibold">
            {trashedTasks.length}
          </strong>{" "}
          công việc trong thùng rác
        </span>

        <div className="flex items-center gap-2">
          {confirmEmpty ? (
            <>
              <span className="text-xs text-destructive font-medium">
                Xóa vĩnh viễn tất cả?
              </span>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  onEmptyTrash(trashedTasks.map((t) => t._id));
                  setConfirmEmpty(false);
                }}
                className="text-xs cursor-pointer"
              >
                Xác nhận xóa hết
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmEmpty(false)}
                className="text-xs cursor-pointer"
              >
                Hủy
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmEmpty(true)}
              className="gap-1.5 text-xs text-destructive hover:text-destructive cursor-pointer"
            >
              <Trash2 className="size-3.5" />
              <span>Dọn sạch thùng rác</span>
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {trashedTasks.map((task) => (
          <Card
            key={task._id}
            className="px-4 py-3.5 border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-medium text-foreground line-through opacity-80 truncate">
                {task.title}
              </p>
              <p className="text-xs text-muted-foreground font-mono tabular-nums">
                Đã xóa lúc: {formatShortDateTime(task.deletedAt)}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onRestoreTask(task._id)}
                className="gap-1.5 text-xs cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
                <span>Khôi phục</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onDeletePermanent(task._id)}
                className="gap-1.5 text-xs text-destructive hover:text-destructive cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>Xóa vĩnh viễn</span>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
};

export default TrashView;
