import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Crown, Lock, Search, Shield, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  isAccountLocked,
  ROLE_LABELS,
  STATUS_LABELS,
  subscribeAllUsers,
  updateUserByAdmin,
  VIP_PLANS,
} from "@/lib/userService";
import { cn } from "@/lib/utils";

function formatDate(dateVal) {
  if (!dateVal) return "—";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

const UsersManagementPanel = ({ currentUserId, isEmailVerified }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingUid, setUpdatingUid] = useState(null);

  useEffect(() => {
    if (!currentUserId || !isEmailVerified) return;

    const unsubscribe = subscribeAllUsers(
      (list) => {
        setUsers(list);
        setLoading(false);
        setErrorMsg("");
      },
      (err) => {
        console.error("Subscribe users error:", err);
        setLoading(false);
        const raw = err?.code || err?.message || "";
        if (String(raw).includes("permission-denied") || String(raw).includes("permissions")) {
          setErrorMsg(
            "Không đủ quyền tải danh sách người dùng. Hãy đảm bảo bạn đang đăng nhập bằng tài khoản Quản trị viên đã xác thực email."
          );
        } else {
          setErrorMsg("Không thể tải danh sách người dùng từ Firestore. Vui lòng thử tải lại trang.");
        }
      }
    );

    return () => unsubscribe();
  }, [currentUserId, isEmailVerified]);

  const metrics = useMemo(() => {
    const total = users.length;
    const vipCount = users.filter((u) => u.role === "vip").length;
    const privileged = users.filter(
      (u) => u.role === "admin" || u.role === "user"
    ).length;
    const locked = users.filter((u) => isAccountLocked(u.status)).length;
    return { total, vipCount, privileged, locked };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "active" && isAccountLocked(u.status)) return false;
      if (statusFilter === "locked" && !isAccountLocked(u.status)) return false;
      if (q) {
        const hitName = (u.fullName || "").toLowerCase().includes(q);
        const hitEmail = (u.email || "").toLowerCase().includes(q);
        if (!hitName && !hitEmail) return false;
      }
      return true;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const handleChangeRole = async (targetUser, nextRole) => {
    if (targetUser.uid === currentUserId) {
      toast.error("Không thể tự thay đổi vai trò quản trị của chính bạn.");
      return;
    }
    setUpdatingUid(targetUser.uid);
    try {
      await updateUserByAdmin(targetUser.uid, {
        role: nextRole,
        vipPlan: nextRole === "vip" ? targetUser.vipPlan || "monthly" : null,
      });
      toast.success(
        `Đã chuyển "${targetUser.fullName}" sang vai trò ${ROLE_LABELS[nextRole]}.`
      );
    } catch (err) {
      console.error("Change role failed:", err);
      toast.error("Không thể cập nhật vai trò người dùng.");
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleToggleLock = async (targetUser) => {
    if (targetUser.uid === currentUserId) {
      toast.error("Không thể tự khóa tài khoản của chính bạn.");
      return;
    }
    const currentlyLocked = isAccountLocked(targetUser.status);
    const nextStatus = currentlyLocked ? "active" : "locked";
    setUpdatingUid(targetUser.uid);
    try {
      await updateUserByAdmin(targetUser.uid, { status: nextStatus });
      toast.success(
        nextStatus === "locked"
          ? `Đã khóa tài khoản "${targetUser.fullName}".`
          : `Đã mở khóa tài khoản "${targetUser.fullName}".`
      );
    } catch (err) {
      console.error("Toggle user lock failed:", err);
      toast.error("Không thể cập nhật trạng thái tài khoản.");
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Tổng tài khoản</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <Crown className="size-3.5 text-[hsl(var(--warning))]" />
            <span>Khách VIP</span>
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-[hsl(var(--warning))]">
            {metrics.vipCount}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">
            Quản trị &amp; Nhân viên
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-primary">
            {metrics.privileged}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Đã bị khóa</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-destructive">
            {metrics.locked}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              className="pl-9 h-9 text-xs bg-background"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Lọc theo vai trò"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
            >
              <option value="all">Mọi vai trò</option>
              <option value="customer">Khách thường (Free)</option>
              <option value="vip">Khách VIP</option>
              <option value="user">Nhân viên</option>
              <option value="admin">Quản trị viên</option>
            </select>
            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
            >
              <option value="all">Mọi trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="locked">Đã bị khóa</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading && isEmailVerified ? (
          <div className="p-4 space-y-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-11 rounded bg-secondary animate-pulse"
              />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="size-8 text-muted-foreground/60 mx-auto" />
            <p className="text-xs text-muted-foreground">
              Không tìm thấy tài khoản phù hợp với bộ lọc hiện tại.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/40 text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-3 px-4 font-medium">Người dùng</th>
                  <th className="py-3 px-4 font-medium">Vai trò</th>
                  <th className="py-3 px-4 font-medium">Gói VIP</th>
                  <th className="py-3 px-4 font-medium">Trạng thái</th>
                  <th className="py-3 px-4 font-medium text-right">Ngày tạo</th>
                  <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === currentUserId;
                  const isBusy = updatingUid === u.uid;
                  const locked = isAccountLocked(u.status);
                  return (
                    <tr
                      key={u.uid}
                      className="hover:bg-secondary/30 transition-colors"
                    >
                      <td className="py-3 px-4 min-w-[200px]">
                        <p className="font-medium text-foreground inline-flex items-center gap-1.5">
                          {u.role === "vip" && (
                            <Crown className="size-3.5 text-[hsl(var(--warning))] shrink-0" />
                          )}
                          <span>{u.fullName}</span>
                          {isSelf && (
                            <span className="text-muted-foreground font-normal">
                              · Bạn
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {u.email}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Vai trò của ${u.fullName}`}
                          disabled={isSelf || isBusy}
                          value={u.role}
                          onChange={(e) => handleChangeRole(u, e.target.value)}
                          className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground disabled:opacity-60 cursor-pointer"
                        >
                          <option value="customer">Khách thường</option>
                          <option value="vip">Khách VIP</option>
                          <option value="user">Nhân viên</option>
                          <option value="admin">Quản trị viên</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-muted-foreground">
                        {u.role === "vip"
                          ? VIP_PLANS[u.vipPlan]?.label || "VIP Tháng"
                          : "—"}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium",
                            locked ? "text-destructive" : "text-success"
                          )}
                        >
                          {locked ? (
                            <Lock className="size-3.5 shrink-0" />
                          ) : (
                            <Shield className="size-3.5 shrink-0" />
                          )}
                          <span>
                            {STATUS_LABELS[u.status] ||
                              (locked ? "Đã bị khóa" : "Đang hoạt động")}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant={locked ? "outline" : "ghost"}
                          size="sm"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleLock(u)}
                          className={cn(
                            "h-8 px-2.5 text-xs cursor-pointer",
                            locked
                              ? "text-foreground"
                              : "text-destructive hover:text-destructive"
                          )}
                        >
                          {locked ? "Mở khóa" : "Khóa tài khoản"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsersManagementPanel;
