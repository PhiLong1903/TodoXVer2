import React from "react";
import { Link } from "react-router";
import { Check, Crown, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FREE_ACTIVE_TASK_LIMIT } from "@/lib/userService";

const VIP_PERKS = [
  "Không giới hạn số lượng công việc đang làm (Miễn phí tối đa 10 việc)",
  "Bảng Kanban, Lịch hạn chót và trang Phân tích năng suất",
  "Bộ đếm tập trung Pomodoro & xuất dữ liệu CSV / JSON",
  "Công việc lặp lại định kỳ & danh sách công việc con (subtasks)",
  "Áp dụng toàn bộ kho mẫu công việc VIP chuyên sâu",
];

const VipUpgradeModal = ({ open, onOpenChange, featureName }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border border-border bg-card">
        <DialogHeader className="space-y-2">
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Crown className="size-5" />
          </div>
          <DialogTitle className="font-display text-lg text-foreground">
            Tính năng dành cho Khách VIP
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {featureName ? (
              <>
                <span className="font-medium text-foreground">{featureName}</span>{" "}
                chỉ khả dụng trên tài khoản <strong className="text-foreground">Khách VIP</strong>{" "}
                (hoặc Nhân viên / Quản trị viên). Tài khoản Miễn phí giới hạn tối đa{" "}
                <span className="font-mono tabular-nums">{FREE_ACTIVE_TASK_LIMIT}</span>{" "}
                công việc đang làm.
              </>
            ) : (
              "Nâng cấp lên Khách VIP để mở khóa toàn bộ bộ công cụ năng suất nâng cao trên TodoX."
            )}
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 py-2 text-sm text-foreground">
          {VIP_PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2.5">
              <Check className="size-4 text-primary shrink-0 mt-0.5" />
              <span className="text-xs leading-relaxed text-muted-foreground">
                {perk}
              </span>
            </li>
          ))}
        </ul>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="cursor-pointer"
          >
            Để sau
          </Button>
          <Button asChild className="gap-1.5 cursor-pointer">
            <Link to="/upgrade" onClick={() => onOpenChange(false)}>
              <Sparkles className="size-4" />
              <span>Xem gói VIP &amp; Gửi yêu cầu</span>
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default VipUpgradeModal;
