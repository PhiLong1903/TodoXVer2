import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SHORTCUTS = [
  { keys: ["N"], description: "Tạo công việc mới nhanh" },
  { keys: ["/", "Ctrl+K"], description: "Tìm kiếm công việc hoặc thẻ" },
  { keys: ["1", "2", "3"], description: "Chuyển tab Tất cả / Đang làm / Đã xong" },
  { keys: ["P"], description: "Mở hoặc ẩn bộ đếm tập trung Pomodoro" },
  { keys: ["T"], description: "Chuyển đổi chế độ Sáng / Tối" },
  { keys: ["?"], description: "Mở hoặc đóng bảng phím tắt" },
  { keys: ["Esc"], description: "Hủy chỉnh sửa hoặc đóng hộp thoại" },
];

const KeyboardShortcutsDialog = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card text-card-foreground border-border">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">
            Phím tắt bàn phím
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Các phím tắt đơn ký tự tự động tạm dừng khi bạn đang gõ trong ô nhập
            liệu.
          </DialogDescription>
        </DialogHeader>

        <div className="divide-y divide-border text-sm pt-1">
          {SHORTCUTS.map((item) => (
            <div
              key={item.description}
              className="py-2.5 flex items-center justify-between gap-4"
            >
              <span className="text-xs sm:text-sm text-foreground">
                {item.description}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.keys.map((keyLabel) => (
                  <kbd
                    key={keyLabel}
                    className="px-2 py-0.5 text-xs font-mono rounded border border-border bg-secondary text-secondary-foreground"
                  >
                    {keyLabel}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default KeyboardShortcutsDialog;
