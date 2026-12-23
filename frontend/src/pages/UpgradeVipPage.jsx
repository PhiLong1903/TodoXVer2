import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Send,
  Sparkles,
  ThumbsUp,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  FREE_ACTIVE_TASK_LIMIT,
  hasVipAccess,
  ROLE_LABELS,
  VIP_PLANS,
} from "@/lib/userService";
import {
  MAX_UPGRADE_REASON_LENGTH,
  submitUpgradeRequest,
  subscribeMyUpgradeRequests,
  UPGRADE_STATUS_LABELS,
} from "@/lib/vipService";
import { cn } from "@/lib/utils";

function formatDateTime(dateVal) {
  if (!dateVal) return "—";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const FREE_FEATURES = [
  `Tối đa ${FREE_ACTIVE_TASK_LIMIT} công việc đang làm cùng lúc`,
  "Chế độ xem Danh sách & Thùng rác khôi phục",
  "Đặt mức ưu tiên, hạn chót, thẻ và ghi chú",
  "Áp dụng các bộ mẫu công việc Miễn phí",
  "Gửi phiếu hỗ trợ tiêu chuẩn",
];

const VIP_FEATURES = [
  "Không giới hạn số lượng công việc đang làm",
  "Mở khóa bảng Kanban, Lịch hạn chót & Phân tích năng suất",
  "Bộ đếm tập trung Pomodoro lưu trực tiếp vào công việc",
  "Xuất dữ liệu công việc ra CSV / JSON",
  "Công việc lặp lại định kỳ & danh sách công việc con (subtasks)",
  "Áp dụng toàn bộ mẫu VIP & ưu tiên xử lý phiếu hỗ trợ",
];

const UpgradeVipPage = () => {
  const {
    user,
    userProfile,
    role,
    isEmailVerified,
    logout,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  const [selectedPlan, setSelectedPlan] = useState("monthly");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const isVip = hasVipAccess(role);
  const hasActivePendingRequest = requests.some(
    (r) => r.status === "pending" || r.status === "recommended"
  );

  useEffect(() => {
    if (!user?.uid || !isEmailVerified) return;
    const unsubscribe = subscribeMyUpgradeRequests(
      user.uid,
      (list) => {
        setRequests(list);
        setLoadingHistory(false);
      },
      (err) => {
        console.error("Subscribe my upgrade requests failed:", err);
        setLoadingHistory(false);
      }
    );
    return () => unsubscribe();
  }, [user?.uid, isEmailVerified]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.uid || isVip) return;
    if (!isEmailVerified) {
      toast.info("Vui lòng xác thực email trước khi gửi yêu cầu nâng cấp VIP.");
      return;
    }
    if (hasActivePendingRequest) {
      toast.info("Bạn đang có một yêu cầu nâng cấp chờ xử lý.");
      return;
    }
    setSubmitting(true);
    try {
      await submitUpgradeRequest({
        userId: user.uid,
        userName: userProfile?.fullName || user.displayName || user.email,
        plan: selectedPlan,
        reason,
      });
      toast.success(
        "Đã gửi yêu cầu nâng cấp VIP. Nhân viên sẽ rà soát và chuyển Quản trị viên phê duyệt."
      );
      setReason("");
    } catch (err) {
      console.error("Submit upgrade request failed:", err);
      toast.error("Không thể gửi yêu cầu nâng cấp VIP lúc này.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header user={user} role={role} onSignOut={logout} />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
            {isVip ? "Đặc quyền Khách VIP" : "Nâng cấp tài khoản VIP"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            So sánh rõ ràng giới hạn giữa gói Miễn phí và gói Khách VIP trên
            TodoX. Phiên bản demo sử dụng quy trình gửi yêu cầu 2 bước (Nhân viên
            rà soát → Quản trị viên phê duyệt) thay cho cổng thanh toán thật.
          </p>
        </div>

        {!isEmailVerified && (
          <UnverifiedEmailBanner
            email={user?.email}
            onResend={resendVerificationEmail}
            onRefresh={refreshAuthSession}
          />
        )}

        {isVip && (
          <section className="rounded-xl border border-border bg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold font-display text-foreground inline-flex items-center gap-2">
                <Crown className="size-4 text-[hsl(var(--warning))]" />
                <span>
                  Tài khoản của bạn đang ở vai trò {ROLE_LABELS[role]}
                </span>
              </p>
              <p className="text-xs text-muted-foreground">
                {userProfile?.vipPlan
                  ? `Gói đang kích hoạt: ${VIP_PLANS[userProfile.vipPlan]?.label}. `
                  : ""}
                Toàn bộ tính năng nâng cao (Kanban, Lịch, Phân tích, Pomodoro,
                Xuất CSV/JSON, Lặp lại, Việc con và không giới hạn số lượng
                việc) đều đã mở khóa.
              </p>
            </div>
            <Button asChild size="sm" className="whitespace-nowrap shrink-0">
              <Link to="/">Quay lại không gian việc</Link>
            </Button>
          </section>
        )}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-border bg-card p-6 flex flex-col gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold font-display text-foreground">
                Khách thường (Miễn phí)
              </h2>
              <p className="text-xs text-muted-foreground">
                Dành cho cá nhân mới bắt đầu ghi chép việc cần làm hằng ngày.
              </p>
              <p className="pt-2 font-mono tabular-nums text-2xl font-bold text-foreground">
                0 ₫{" "}
                <span className="text-xs font-sans font-normal text-muted-foreground">
                  /mãi mãi
                </span>
              </p>
            </div>
            <ul className="space-y-2.5 text-xs text-muted-foreground flex-1">
              {FREE_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-primary/50 bg-card p-6 flex flex-col gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold font-display text-foreground inline-flex items-center gap-2">
                <Crown className="size-4 text-[hsl(var(--warning))]" />
                <span>Khách VIP</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Dành cho người dùng tối ưu năng suất và quản lý nhiều đầu việc.
              </p>
              <p className="pt-2 font-mono tabular-nums text-2xl font-bold text-foreground">
                49.000 ₫{" "}
                <span className="text-xs font-sans font-normal text-muted-foreground">
                  /tháng · hoặc 399.000 ₫/năm
                </span>
              </p>
            </div>
            <ul className="space-y-2.5 text-xs text-foreground flex-1">
              {VIP_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {!isVip && (
          <section className="rounded-xl border border-border bg-card p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-base font-semibold font-display text-foreground flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <span>Gửi yêu cầu nâng cấp VIP</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Sau khi gửi, Nhân viên sẽ rà soát và đề xuất, Quản trị viên sẽ
                phê duyệt cuối cùng để tự động nâng vai trò tài khoản của bạn.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(VIP_PLANS).map((plan) => {
                  const active = selectedPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlan(plan.id)}
                      className={cn(
                        "text-left rounded-lg border p-4 transition-colors cursor-pointer space-y-1",
                        active
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background hover:bg-secondary/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {plan.label}
                        </span>
                        <span className="font-mono tabular-nums text-sm font-bold text-primary">
                          {plan.priceText}
                          <span className="text-[11px] font-sans font-normal text-muted-foreground">
                            {plan.periodText}
                          </span>
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {plan.summary}
                      </p>
                    </button>
                  );
                })}
              </div>

              <label className="block space-y-1.5 text-xs">
                <span className="font-medium text-muted-foreground block">
                  Lý do / nhu cầu sử dụng (tùy chọn)
                </span>
                <textarea
                  rows={3}
                  maxLength={MAX_UPGRADE_REASON_LENGTH}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ví dụ: Cần sử dụng bảng Kanban, Pomodoro và không giới hạn việc cho đồ án tốt nghiệp..."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground resize-y"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {hasActivePendingRequest ? (
                  <p className="text-xs text-[hsl(var(--warning))]">
                    Bạn đang có yêu cầu nâng cấp chờ xử lý. Vui lòng theo dõi
                    bên dưới.
                  </p>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Không thu phí thật trong bản demo này.
                  </span>
                )}
                <Button
                  type="submit"
                  disabled={submitting || hasActivePendingRequest || !isEmailVerified}
                  className="gap-1.5 text-xs cursor-pointer"
                >
                  <Send className="size-3.5" />
                  <span>
                    {submitting ? "Đang gửi..." : "Gửi yêu cầu nâng cấp"}
                  </span>
                </Button>
              </div>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-4 border-b border-border">
            <h2 className="text-sm font-semibold font-display text-foreground">
              Lịch sử yêu cầu nâng cấp của bạn
            </h2>
          </div>

          {loadingHistory && isEmailVerified ? (
            <div className="p-4 space-y-2.5">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 rounded bg-secondary animate-pulse"
                />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Bạn chưa gửi yêu cầu nâng cấp VIP nào.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {requests.map((req) => {
                const planInfo = VIP_PLANS[req.plan] || VIP_PLANS.monthly;
                const StatusIcon =
                  req.status === "approved"
                    ? CheckCircle2
                    : req.status === "recommended"
                      ? ThumbsUp
                      : req.status === "rejected"
                        ? XCircle
                        : Clock;
                return (
                  <div
                    key={req.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="font-medium text-foreground">
                        {planInfo.label} ({planInfo.priceText}
                        {planInfo.periodText})
                      </p>
                      {req.reason && (
                        <p className="text-muted-foreground">“{req.reason}”</p>
                      )}
                      {req.reviewNote && (
                        <p className="text-foreground bg-secondary/50 rounded px-2.5 py-1.5">
                          Phản hồi: {req.reviewNote}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col sm:items-end gap-1 shrink-0">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-medium",
                          req.status === "approved"
                            ? "text-success"
                            : req.status === "recommended"
                              ? "text-primary"
                              : req.status === "rejected"
                                ? "text-destructive"
                                : "text-[hsl(var(--warning))]"
                        )}
                      >
                        <StatusIcon className="size-3.5 shrink-0" />
                        <span>{UPGRADE_STATUS_LABELS[req.status]}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                        {formatDateTime(req.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default UpgradeVipPage;
