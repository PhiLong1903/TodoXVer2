import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Crown,
  Search,
  ThumbsUp,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VIP_PLANS } from "@/lib/userService";
import {
  approveUpgradeRequestByAdmin,
  deleteUpgradeRequest,
  MAX_REVIEW_NOTE_LENGTH,
  rejectUpgradeRequestByAdmin,
  reviewUpgradeRequestByStaff,
  subscribeAllUpgradeRequests,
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

function getStatusColor(status) {
  if (status === "approved") return "text-success";
  if (status === "recommended") return "text-primary";
  if (status === "rejected") return "text-destructive";
  return "text-[hsl(var(--warning))]";
}

function getStatusIcon(status) {
  if (status === "approved") return CheckCircle2;
  if (status === "recommended") return ThumbsUp;
  if (status === "rejected") return XCircle;
  return Clock;
}

const VipRequestsPanel = ({
  currentUserId,
  isEmailVerified,
  isAdmin = false,
}) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [noteDrafts, setNoteDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!currentUserId || !isEmailVerified) return;
    const unsubscribe = subscribeAllUpgradeRequests(
      (list) => {
        setRequests(list);
        setLoading(false);
      },
      (err) => {
        console.error("Subscribe upgradeRequests failed:", err);
        setLoading(false);
        toast.error("Không thể tải danh sách yêu cầu nâng cấp VIP.");
      }
    );
    return () => unsubscribe();
  }, [currentUserId, isEmailVerified]);

  const metrics = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((r) => r.status === "pending").length,
      recommended: requests.filter((r) => r.status === "recommended").length,
      approved: requests.filter((r) => r.status === "approved").length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (q) {
        const hitName = r.userName.toLowerCase().includes(q);
        const hitReason = r.reason.toLowerCase().includes(q);
        if (!hitName && !hitReason) return false;
      }
      return true;
    });
  }, [requests, searchQuery, statusFilter]);

  const getDraftNote = (req) =>
    noteDrafts[req.id] !== undefined ? noteDrafts[req.id] : req.reviewNote;

  const handleStaffReview = async (req, nextStatus) => {
    setBusyId(req.id);
    try {
      await reviewUpgradeRequestByStaff(req.id, {
        status: nextStatus,
        reviewNote: getDraftNote(req),
        reviewerUid: currentUserId,
      });
      toast.success(
        nextStatus === "recommended"
          ? `Đã đề xuất duyệt VIP cho "${req.userName}".`
          : `Đã từ chối yêu cầu của "${req.userName}".`
      );
    } catch (err) {
      console.error("Staff review failed:", err);
      toast.error("Không thể cập nhật trạng thái rà soát.");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminApprove = async (req) => {
    setBusyId(req.id);
    try {
      await approveUpgradeRequestByAdmin({
        request: req,
        adminUid: currentUserId,
        reviewNote: getDraftNote(req),
      });
      toast.success(
        `Đã phê duyệt và nâng "${req.userName}" lên Khách VIP (${VIP_PLANS[req.plan]?.label}).`
      );
    } catch (err) {
      console.error("Admin approve failed:", err);
      toast.error("Không thể phê duyệt nâng cấp VIP.");
    } finally {
      setBusyId(null);
    }
  };

  const handleAdminReject = async (req) => {
    setBusyId(req.id);
    try {
      await rejectUpgradeRequestByAdmin({
        request: req,
        adminUid: currentUserId,
        reviewNote: getDraftNote(req),
      });
      toast.success(`Đã từ chối yêu cầu nâng cấp của "${req.userName}".`);
    } catch (err) {
      console.error("Admin reject failed:", err);
      toast.error("Không thể từ chối yêu cầu.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (req) => {
    setBusyId(req.id);
    try {
      await deleteUpgradeRequest(req.id);
      toast.success("Đã xóa yêu cầu nâng cấp.");
    } catch (err) {
      console.error("Delete upgrade request failed:", err);
      toast.error("Không thể xóa yêu cầu.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Tổng yêu cầu</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Chờ Staff duyệt</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-[hsl(var(--warning))]">
            {metrics.pending}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Đề xuất duyệt</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-primary">
            {metrics.recommended}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Đã duyệt VIP</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-success">
            {metrics.approved}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên người dùng hoặc lý do..."
            className="pl-9 h-9 text-xs bg-background"
          />
        </div>
        <select
          aria-label="Lọc trạng thái yêu cầu VIP"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer w-fit"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="pending">Chờ Staff duyệt</option>
          <option value="recommended">Đề xuất duyệt</option>
          <option value="approved">Đã duyệt VIP</option>
          <option value="rejected">Từ chối</option>
        </select>
      </div>

      {!isAdmin && (
        <p className="text-xs text-muted-foreground rounded-lg border border-border bg-card px-4 py-3">
          Quy trình 2 bước: Nhân viên rà soát và chuyển trạng thái{" "}
          <strong className="text-foreground">Đề xuất duyệt</strong> hoặc{" "}
          <strong className="text-foreground">Từ chối</strong>. Chỉ Quản trị
          viên mới có quyền phê duyệt cuối cùng để nâng vai trò tài khoản lên{" "}
          <strong className="text-foreground">Khách VIP</strong>.
        </p>
      )}

      {loading && isEmailVerified ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl border border-border bg-card animate-pulse"
            />
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-2">
          <Crown className="size-8 text-muted-foreground/60 mx-auto" />
          <p className="text-xs text-muted-foreground">
            Chưa có yêu cầu nâng cấp VIP nào phù hợp bộ lọc.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredRequests.map((req) => {
            const StatusIcon = getStatusIcon(req.status);
            const isBusy = busyId === req.id;
            const planInfo = VIP_PLANS[req.plan] || VIP_PLANS.monthly;
            const staffLocked =
              !isAdmin &&
              (req.status === "approved" || req.status === "rejected");

            return (
              <article
                key={req.id}
                className="rounded-xl border border-border bg-card p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base font-semibold font-display text-foreground">
                      {req.userName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {planInfo.label} ({planInfo.priceText}
                        {planInfo.periodText})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-medium",
                          getStatusColor(req.status)
                        )}
                      >
                        <StatusIcon className="size-3.5 shrink-0" />
                        <span>{UPGRADE_STATUS_LABELS[req.status]}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateTime(req.createdAt)}
                      </span>
                    </div>
                  </div>

                  {isAdmin && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      onClick={() => handleDelete(req)}
                      aria-label={`Xóa yêu cầu của ${req.userName}`}
                      className="size-8 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>

                {req.reason && (
                  <p className="text-sm text-muted-foreground bg-secondary/40 rounded-lg px-3.5 py-2.5 leading-relaxed">
                    “{req.reason}”
                  </p>
                )}

                <div className="pt-2 border-t border-border space-y-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="text-muted-foreground font-medium">
                      Ghi chú phản hồi gửi khách hàng
                    </span>
                    <Input
                      type="text"
                      maxLength={MAX_REVIEW_NOTE_LENGTH}
                      disabled={staffLocked || isBusy}
                      value={getDraftNote(req)}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder="Nhập lý do duyệt, đề xuất hoặc từ chối..."
                      className="h-9 text-xs bg-background"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin ? (
                      <>
                        {req.status !== "approved" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleAdminApprove(req)}
                            className="gap-1.5 text-xs cursor-pointer"
                          >
                            <Crown className="size-3.5" />
                            <span>
                              {isBusy
                                ? "Đang xử lý..."
                                : "Phê duyệt & Nâng VIP"}
                            </span>
                          </Button>
                        )}
                        {req.status !== "rejected" &&
                          req.status !== "approved" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleAdminReject(req)}
                              className="gap-1.5 text-xs text-destructive hover:text-destructive cursor-pointer"
                            >
                              <XCircle className="size-3.5" />
                              <span>Từ chối</span>
                            </Button>
                          )}
                      </>
                    ) : !staffLocked ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleStaffReview(req, "recommended")}
                          className="gap-1.5 text-xs cursor-pointer"
                        >
                          <ThumbsUp className="size-3.5" />
                          <span>Đề xuất duyệt cho Admin</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleStaffReview(req, "rejected")}
                          className="gap-1.5 text-xs text-destructive hover:text-destructive cursor-pointer"
                        >
                          <XCircle className="size-3.5" />
                          <span>Từ chối yêu cầu</span>
                        </Button>
                      </>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Yêu cầu đã được chốt kết quả.
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VipRequestsPanel;
