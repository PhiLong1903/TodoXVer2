import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  ClipboardList,
  Clock,
  Crown,
  LayoutTemplate,
  LifeBuoy,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { PriorityConfig } from "@/lib/data";
import { subscribeAllSupportTickets } from "@/lib/supportService";
import { subscribeAllTemplates } from "@/lib/templateService";
import {
  createStaffTaskRecord,
  deleteStaffTaskRecord,
  isAccountLocked,
  MAX_STAFF_DESC_LENGTH,
  MAX_STAFF_TITLE_LENGTH,
  ROLE_LABELS,
  STAFF_TASK_STATUS_LABELS,
  subscribeAllUsers,
  subscribeStaffTasks,
  updateStaffTaskAdminRecord,
} from "@/lib/userService";
import { subscribeAllUpgradeRequests } from "@/lib/vipService";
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

const AdminDashboard = () => {
  const {
    user,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  const [users, setUsers] = useState([]);
  const [vipRequests, setVipRequests] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [staffTasks, setStaffTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);

  const [taskSearch, setTaskSearch] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [newAssigneeId, setNewAssigneeId] = useState("");
  const [newDueAt, setNewDueAt] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!user?.uid || !isEmailVerified) return;

    const unsubUsers = subscribeAllUsers(
      (list) => setUsers(list),
      () => {}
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
    const unsubTasks = subscribeStaffTasks(
      { uid: user.uid, isAdminView: true },
      (list) => {
        setStaffTasks(list);
        setLoadingTasks(false);
      },
      () => setLoadingTasks(false)
    );

    return () => {
      unsubUsers();
      unsubVip();
      unsubTickets();
      unsubTemplates();
      unsubTasks();
    };
  }, [user?.uid, isEmailVerified]);

  const overview = useMemo(() => {
    const totalUsers = users.length;
    const vipUsers = users.filter((u) => u.role === "vip").length;
    const lockedUsers = users.filter((u) => isAccountLocked(u.status)).length;
    const pendingVip = vipRequests.filter(
      (r) => r.status === "pending" || r.status === "recommended"
    ).length;
    const recommendedVip = vipRequests.filter(
      (r) => r.status === "recommended"
    ).length;
    const openTickets = tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress"
    ).length;
    const publishedTemplates = templates.filter((t) => t.isPublished).length;
    return {
      totalUsers,
      vipUsers,
      lockedUsers,
      pendingVip,
      recommendedVip,
      openTickets,
      publishedTemplates,
    };
  }, [users, vipRequests, tickets, templates]);

  const assignableMembers = useMemo(
    () =>
      users.filter(
        (u) =>
          !isAccountLocked(u.status) &&
          (u.role === "user" || u.role === "admin")
      ),
    [users]
  );

  const filteredStaffTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return staffTasks.filter((t) => {
      if (taskStatusFilter !== "all" && t.status !== taskStatusFilter) {
        return false;
      }
      if (q) {
        const hitTitle = t.title.toLowerCase().includes(q);
        const hitAssignee = t.assigneeName.toLowerCase().includes(q);
        if (!hitTitle && !hitAssignee) return false;
      }
      return true;
    });
  }, [staffTasks, taskSearch, taskStatusFilter]);

  const handleOpenCreateTask = () => {
    setNewAssigneeId(assignableMembers[0]?.uid || "");
    setCreateOpen(true);
  };

  const handleCreateStaffTask = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) {
      toast.error("Vui lòng nhập tiêu đề công việc.");
      return;
    }
    const assignee = assignableMembers.find((m) => m.uid === newAssigneeId);
    if (!assignee) {
      toast.error("Vui lòng chọn nhân viên hoặc quản trị viên phụ trách.");
      return;
    }

    setCreatingTask(true);
    try {
      await createStaffTaskRecord(user.uid, {
        title,
        description: newDesc,
        priority: newPriority,
        assigneeId: assignee.uid,
        assigneeName: assignee.fullName,
        dueAt: newDueAt || null,
      });
      toast.success(`Đã giao "${title}" cho ${assignee.fullName}.`);
      setNewTitle("");
      setNewDesc("");
      setNewPriority("medium");
      setNewAssigneeId("");
      setNewDueAt("");
      setCreateOpen(false);
    } catch (err) {
      console.error("Create staff task failed:", err);
      toast.error("Không thể tạo công việc vận hành.");
    } finally {
      setCreatingTask(false);
    }
  };

  const handleAdminUpdateTaskStatus = async (task, nextStatus) => {
    try {
      await updateStaffTaskAdminRecord(task.id, { status: nextStatus });
      toast.success(
        `Đã chuyển "${task.title}" sang ${STAFF_TASK_STATUS_LABELS[nextStatus]}.`
      );
    } catch (err) {
      console.error("Update staff task status failed:", err);
      toast.error("Không thể cập nhật trạng thái công việc.");
    }
  };

  const handleDeleteStaffTask = async (taskId) => {
    try {
      await deleteStaffTaskRecord(taskId);
      toast.success("Đã xóa công việc vận hành.");
    } catch (err) {
      console.error("Delete staff task failed:", err);
      toast.error("Không thể xóa công việc.");
    }
  };

  return (
    <DashboardShell
      section="admin"
      title="Tổng quan hệ thống"
      headerActions={
        <Button
          type="button"
          size="sm"
          onClick={handleOpenCreateTask}
          disabled={!isEmailVerified}
          className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="size-3.5" />
          <span>Giao việc nội bộ</span>
        </Button>
      }
    >
      {!isEmailVerified && (
        <UnverifiedEmailBanner
          email={user?.email}
          onResend={resendVerificationEmail}
          onRefresh={refreshAuthSession}
        />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/users"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Người dùng</span>
            <Users className="size-3.5 text-primary" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {overview.totalUsers}
          </p>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {overview.vipUsers} VIP · {overview.lockedUsers} khóa
          </p>
        </Link>

        <Link
          to="/admin/vip-requests"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Yêu cầu nâng VIP</span>
            <Crown className="size-3.5 text-[hsl(var(--warning))]" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-[hsl(var(--warning))]">
            {overview.pendingVip}
          </p>
          <p className="text-[11px] text-primary font-mono tabular-nums">
            {overview.recommendedVip} chờ bạn chốt duyệt
          </p>
        </Link>

        <Link
          to="/admin/support"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Phiếu hỗ trợ mở</span>
            <LifeBuoy className="size-3.5 text-destructive" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-destructive">
            {overview.openTickets}
          </p>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            Tổng {tickets.length} phiếu
          </p>
        </Link>

        <Link
          to="/admin/templates"
          className="rounded-xl border border-border bg-card p-4 space-y-1 hover:bg-secondary/30 transition-colors"
        >
          <span className="text-xs text-muted-foreground flex items-center justify-between gap-2">
            <span>Kho mẫu việc</span>
            <LayoutTemplate className="size-3.5 text-success" />
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-success">
            {templates.length}
          </p>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            {overview.publishedTemplates} đang hiển thị
          </p>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/admin/users"
          className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3 hover:bg-secondary/30 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Quản lý người dùng
            </p>
            <p className="text-xs text-muted-foreground">
              Phân quyền 4 vai trò (Free/VIP/NV/Admin) và khóa tài khoản.
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground shrink-0" />
        </Link>
        <Link
          to="/admin/vip-requests"
          className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3 hover:bg-secondary/30 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Phê duyệt Khách VIP
            </p>
            <p className="text-xs text-muted-foreground">
              Chốt duyệt yêu cầu và tự động nâng quyền VIP cho tài khoản.
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground shrink-0" />
        </Link>
        <Link
          to="/admin/templates"
          className="rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3 hover:bg-secondary/30 transition-colors"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Kho mẫu công việc
            </p>
            <p className="text-xs text-muted-foreground">
              Toàn quyền thêm, sửa, xuất bản và xóa bộ mẫu TodoX.
            </p>
          </div>
          <ArrowRight className="size-4 text-muted-foreground shrink-0" />
        </Link>
      </div>

      <section className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold font-display text-foreground">
              Hàng đợi điều phối công việc nội bộ
            </h2>
            <p className="text-xs text-muted-foreground">
              Giao việc vận hành cho nhân viên và theo dõi tiến độ trực tiếp.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="text"
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                placeholder="Tìm việc hoặc người phụ trách..."
                className="pl-9 h-9 text-xs bg-background sm:w-56"
              />
            </div>
            <select
              aria-label="Lọc trạng thái công việc"
              value={taskStatusFilter}
              onChange={(e) => setTaskStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="pending">Chờ xử lý</option>
              <option value="in_progress">Đang thực hiện</option>
              <option value="completed">Hoàn thành</option>
            </select>
          </div>
        </div>

        {loadingTasks && isEmailVerified ? (
          <div className="p-4 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded bg-secondary animate-pulse"
              />
            ))}
          </div>
        ) : filteredStaffTasks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <ClipboardList className="size-8 text-muted-foreground/60 mx-auto" />
            <p className="text-xs text-muted-foreground">
              Chưa có công việc vận hành nào được giao.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={handleOpenCreateTask}
              disabled={!isEmailVerified}
              className="gap-1.5 text-xs cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Giao công việc đầu tiên</span>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/40 text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-3 px-4 font-medium">Công việc</th>
                  <th className="py-3 px-4 font-medium">Phụ trách</th>
                  <th className="py-3 px-4 font-medium">Trạng thái</th>
                  <th className="py-3 px-4 font-medium text-right">Hạn chót</th>
                  <th className="py-3 px-4 font-medium text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredStaffTasks.map((t) => {
                  const overdue =
                    t.status !== "completed" &&
                    t.dueAt &&
                    t.dueAt.getTime() < nowMs;
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-2.5 px-4 min-w-[240px]">
                        <p className="font-medium text-foreground">{t.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          Ưu tiên:{" "}
                          {PriorityConfig[t.priority]?.label || "Trung bình"}
                          {t.staffNote ? ` · Ghi chú: ${t.staffNote}` : ""}
                        </p>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap text-foreground">
                        {t.assigneeName}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Trạng thái của ${t.title}`}
                          value={t.status}
                          onChange={(e) =>
                            handleAdminUpdateTaskStatus(t, e.target.value)
                          }
                          className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
                        >
                          <option value="pending">Chờ xử lý</option>
                          <option value="in_progress">Đang thực hiện</option>
                          <option value="completed">Hoàn thành</option>
                        </select>
                      </td>
                      <td
                        className={cn(
                          "py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap",
                          overdue
                            ? "text-destructive font-medium"
                            : "text-muted-foreground"
                        )}
                      >
                        {overdue && <Clock className="size-3 inline mr-1" />}
                        {formatDateTime(t.dueAt)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteStaffTask(t.id)}
                          aria-label={`Xóa ${t.title}`}
                          className="size-7 text-muted-foreground hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg bg-card text-card-foreground border-border">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">
              Giao công việc vận hành mới
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Chọn nhân viên hoặc quản trị viên đang hoạt động để phụ trách công
              việc.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateStaffTask} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground block">
                Tiêu đề công việc
              </label>
              <Input
                type="text"
                maxLength={MAX_STAFF_TITLE_LENGTH}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ví dụ: Rà soát yêu cầu hỗ trợ tuần này"
                className="h-9 text-sm bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground block">
                Mô tả chi tiết
              </label>
              <textarea
                rows={3}
                maxLength={MAX_STAFF_DESC_LENGTH}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Hướng dẫn thực hiện và tiêu chí hoàn thành..."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-muted-foreground block">
                  Người phụ trách
                </span>
                <select
                  value={newAssigneeId}
                  onChange={(e) => setNewAssigneeId(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
                >
                  <option value="">-- Chọn người --</option>
                  {assignableMembers.map((m) => (
                    <option key={m.uid} value={m.uid}>
                      {m.fullName} ({ROLE_LABELS[m.role]})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground block">Độ ưu tiên</span>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground cursor-pointer"
                >
                  {Object.entries(PriorityConfig).map(([key, cfg]) => (
                    <option key={key} value={key}>
                      {cfg.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground block">Hạn chót</span>
                <input
                  type="datetime-local"
                  value={newDueAt}
                  onChange={(e) => setNewDueAt(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground font-mono tabular-nums"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateOpen(false)}
                className="gap-1 text-xs cursor-pointer"
              >
                <X className="size-3.5" />
                <span>Hủy</span>
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={creatingTask || !newTitle.trim() || !newAssigneeId}
                className="text-xs cursor-pointer"
              >
                {creatingTask ? "Đang giao việc..." : "Xác nhận giao việc"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
};

export default AdminDashboard;
