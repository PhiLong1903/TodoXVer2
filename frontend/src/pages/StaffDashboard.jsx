import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Clock,
  Crown,
  FileText,
  Flag,
  LayoutTemplate,
  LifeBuoy,
  Save,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { PriorityConfig } from "@/lib/data";
import { subscribeAllSupportTickets } from "@/lib/supportService";
import { subscribeAllTemplates } from "@/lib/templateService";
import {
  MAX_STAFF_NOTE_LENGTH,
  STAFF_TASK_STATUS_LABELS,
  subscribeStaffTasks,
  updateStaffTaskProgressRecord,
} from "@/lib/userService";
import { subscribeAllUpgradeRequests } from "@/lib/vipService";
import { cn } from "@/lib/utils";

function formatDateTime(dateVal) {
  if (!dateVal) return "Chưa đặt hạn";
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

const StaffDashboard = () => {
  const {
    user,
    role,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [vipRequests, setVipRequests] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!user?.uid || !isEmailVerified) return;

    const unsubTasks = subscribeStaffTasks(
      { uid: user.uid, isAdminView: role === "admin" },
      (list) => {
        setTasks(list);
        setLoading(false);
      },
      (err) => {
        console.error("Subscribe staff tasks failed:", err);
        setLoading(false);
      }
    );

    const unsubVip = subscribeAllUpgradeRequests(
      (list) => setVipRequests(list),
      () => {}
    );

    const unsubTickets = subscribeAllSupportTickets(
      (list) => setTickets(list),
      () => {}
    );

    const unsubTemplates = subscribeAllTemplates(
      (list) => setTemplates(list),
      () => {}
    );

    return () => {
      unsubTasks();
      unsubVip();
      unsubTickets();
      unsubTemplates();
    };
  }, [user?.uid, role, isEmailVerified]);

  const metrics = useMemo(() => {
    const totalTasks = tasks.length;
    const pendingVip = vipRequests.filter((r) => r.status === "pending").length;
    const openTickets = tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress"
    ).length;
    const publishedTemplates = templates.filter((t) => t.isPublished).length;
    return { totalTasks, pendingVip, openTickets, publishedTemplates };
  }, [tasks, vipRequests, tickets, templates]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (q) {
        const hitTitle = t.title.toLowerCase().includes(q);
        const hitDesc = (t.description || "").toLowerCase().includes(q);
        if (!hitTitle && !hitDesc) return false;
      }
      return true;
    });
  }, [tasks, searchQuery, statusFilter]);

  const handleStatusChange = async (task, nextStatus) => {
    if (task.status === "completed" && role !== "admin") {
      toast.info("Công việc đã hoàn thành. Chỉ quản trị viên mới có thể mở lại.");
      return;
    }
    setSavingId(task.id);
    try {
      const noteValue =
        noteDrafts[task.id] !== undefined ? noteDrafts[task.id] : task.staffNote;
      await updateStaffTaskProgressRecord(task.id, {
        status: nextStatus,
        staffNote: noteValue,
      });
      toast.success(
        `Đã cập nhật "${task.title}" sang ${STAFF_TASK_STATUS_LABELS[nextStatus]}.`
      );
    } catch (err) {
      console.error("Update progress failed:", err);
      toast.error("Không thể cập nhật tiến độ công việc.");
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNote = async (task) => {
    if (task.status === "completed" && role !== "admin") return;
    const nextNote =
      noteDrafts[task.id] !== undefined ? noteDrafts[task.id] : task.staffNote;
    if (nextNote === task.staffNote) return;

    setSavingId(task.id);
    try {
      await updateStaffTaskProgressRecord(task.id, {
        status: task.status,
        staffNote: nextNote,
      });
      toast.success("Đã lưu ghi chú tiến độ.");
    } catch (err) {
      console.error("Save note failed:", err);
      toast.error("Không thể lưu ghi chú tiến độ.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardShell
      section="staff"
      title={role === "admin" ? "Bàn làm việc (Xem toàn bộ)" : "Bàn làm việc"}
    >
      {!isEmailVerified && (
        <UnverifiedEmailBanner
          email={user?.email}
          onResend={resendVerificationEmail}
          onRefresh={refreshAuthSession}
        />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Việc được giao</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.totalTasks}
          </p>
        </div>
        <Link
          to="/staff/vip-requests"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Yêu cầu VIP chờ duyệt</span>
            <Crown className="size-3.5 text-[hsl(var(--warning))]" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-[hsl(var(--warning))]">
            {metrics.pendingVip}
          </p>
        </Link>
        <Link
          to="/staff/support"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Phiếu hỗ trợ đang mở</span>
            <LifeBuoy className="size-3.5 text-destructive" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-destructive">
            {metrics.openTickets}
          </p>
        </Link>
        <Link
          to="/staff/templates"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Mẫu đang hiển thị</span>
            <LayoutTemplate className="size-3.5 text-primary" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-primary">
            {metrics.publishedTemplates}
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/staff/vip-requests"
          className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3 hover:bg-secondary/30 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Rà soát yêu cầu VIP
            </p>
            <p className="text-xs text-muted-foreground">
              Đề xuất duyệt hoặc từ chối hồ sơ nâng cấp VIP.
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground shrink-0" />
        </Link>

        <Link
          to="/staff/support"
          className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3 hover:bg-secondary/30 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Hỗ trợ người dùng
            </p>
            <p className="text-xs text-muted-foreground">
              Phản hồi phiếu báo lỗi, góp ý và ưu tiên Khách VIP.
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground shrink-0" />
        </Link>

        <Link
          to="/staff/templates"
          className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3 hover:bg-secondary/30 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Kho mẫu công việc
            </p>
            <p className="text-xs text-muted-foreground">
              Tạo mới và cập nhật mẫu TodoX (không có quyền xóa).
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground shrink-0" />
        </Link>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm công việc nội bộ được giao..."
              className="pl-9 h-9 text-xs bg-background"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-secondary border border-border w-fit">
            {[
              { value: "all", label: "Tất cả" },
              { value: "pending", label: "Chờ xử lý" },
              { value: "in_progress", label: "Đang làm" },
              { value: "completed", label: "Hoàn thành" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  statusFilter === opt.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {loading && isEmailVerified ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-xl border border-border bg-card animate-pulse"
              />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center space-y-2">
            <ClipboardList className="size-9 text-muted-foreground/60 mx-auto" />
            <h2 className="text-sm font-semibold text-foreground">
              Chưa có công việc nội bộ nào phù hợp
            </h2>
            <p className="text-xs text-muted-foreground">
              Các công việc do quản trị viên giao cho bạn sẽ xuất hiện tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredTasks.map((task) => {
              const overdue =
                task.status !== "completed" &&
                task.dueAt &&
                task.dueAt.getTime() < nowMs;
              const lockedForStaff =
                task.status === "completed" && role !== "admin";
              const draftNote =
                noteDrafts[task.id] !== undefined
                  ? noteDrafts[task.id]
                  : task.staffNote;
              const noteDirty = draftNote !== task.staffNote;

              return (
                <article
                  key={task.id}
                  className="rounded-xl border border-border bg-card p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <h3
                        className={cn(
                          "text-base font-semibold font-display",
                          task.status === "completed"
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        )}
                      >
                        {task.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-medium",
                            task.priority === "high"
                              ? "text-destructive"
                              : task.priority === "medium"
                                ? "text-[hsl(var(--warning))]"
                                : "text-muted-foreground"
                          )}
                        >
                          <Flag className="size-3" />
                          <span>
                            Ưu tiên:{" "}
                            {PriorityConfig[task.priority]?.label ||
                              "Trung bình"}
                          </span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-mono tabular-nums",
                            overdue ? "text-destructive font-medium" : ""
                          )}
                        >
                          {overdue ? (
                            <AlertCircle className="size-3" />
                          ) : (
                            <Clock className="size-3" />
                          )}
                          <span>{formatDateTime(task.dueAt)}</span>
                        </span>
                        {role === "admin" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Phụ trách: {task.assigneeName}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <select
                      aria-label={`Trạng thái công việc ${task.title}`}
                      disabled={lockedForStaff || savingId === task.id}
                      value={task.status}
                      onChange={(e) =>
                        handleStatusChange(task, e.target.value)
                      }
                      className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      <option value="pending">Chờ xử lý</option>
                      <option value="in_progress">Đang thực hiện</option>
                      <option value="completed">Hoàn thành</option>
                    </select>
                  </div>

                  {task.description && (
                    <p className="text-sm text-muted-foreground leading-relaxed flex items-start gap-2">
                      <FileText className="size-4 shrink-0 mt-0.5" />
                      <span>{task.description}</span>
                    </p>
                  )}

                  <div className="pt-2 border-t border-border space-y-2">
                    <label className="text-xs font-medium text-muted-foreground block">
                      Ghi chú tiến độ
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        type="text"
                        maxLength={MAX_STAFF_NOTE_LENGTH}
                        disabled={lockedForStaff || savingId === task.id}
                        value={draftNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({
                            ...prev,
                            [task.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          lockedForStaff
                            ? "Công việc đã hoàn tất"
                            : "Cập nhật kết quả hoặc vướng mắc..."
                        }
                        className="h-9 text-xs bg-background flex-1"
                      />
                      {!lockedForStaff && (
                        <Button
                          type="button"
                          size="sm"
                          variant={noteDirty ? "default" : "outline"}
                          disabled={!noteDirty || savingId === task.id}
                          onClick={() => handleSaveNote(task)}
                          className="h-9 gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Save className="size-3.5" />
                          <span>
                            {savingId === task.id
                              ? "Đang lưu..."
                              : "Lưu ghi chú"}
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
};

export default StaffDashboard;
