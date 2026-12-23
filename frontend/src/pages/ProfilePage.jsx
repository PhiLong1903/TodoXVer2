import React, { useState } from "react";
import { Link } from "react-router";
import {
  CheckCircle2,
  ClipboardList,
  Crown,
  LayoutTemplate,
  LifeBuoy,
  LogOut,
  Mail,
  Save,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import {
  MAX_FULLNAME_LENGTH,
  ROLE_LABELS,
  STATUS_LABELS,
  VIP_PLANS,
} from "@/lib/userService";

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

function ProfileNameForm({ initialName, onSave, saving }) {
  const [fullName, setFullName] = useState(initialName || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Họ tên không được để trống.");
      return;
    }
    onSave(fullName.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1.5 text-xs">
        <span className="font-medium text-muted-foreground block">
          Họ và tên hiển thị
        </span>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Input
            type="text"
            maxLength={MAX_FULLNAME_LENGTH}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập họ và tên của bạn"
            className="h-10 text-sm bg-background flex-1"
          />
          <Button
            type="submit"
            disabled={saving || !fullName.trim() || fullName.trim() === initialName}
            className="h-10 gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="size-4" />
            <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </Button>
        </div>
      </label>
    </form>
  );
}

const ProfilePage = () => {
  const {
    user,
    userProfile,
    role,
    status,
    isEmailVerified,
    updateProfileName,
    logout,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  const [saving, setSaving] = useState(false);

  const displayName =
    userProfile?.fullName || user?.displayName || user?.email || "Tài khoản";
  const initialLetter = displayName.charAt(0).toUpperCase();

  const handleSaveName = async (nextName) => {
    setSaving(true);
    try {
      await updateProfileName(nextName);
      toast.success("Đã cập nhật họ tên thành công.");
    } catch (err) {
      console.error("Update profile name failed:", err);
      toast.error("Không thể cập nhật thông tin hồ sơ lúc này.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header user={user} role={role} onSignOut={logout} />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-display text-foreground tracking-tight">
            Hồ sơ cá nhân
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Quản lý thông tin tài khoản, hạng thành viên và trạng thái xác thực
            email.
          </p>
        </div>

        {!isEmailVerified && (
          <UnverifiedEmailBanner
            email={user?.email}
            onResend={resendVerificationEmail}
            onRefresh={refreshAuthSession}
          />
        )}

        <section className="rounded-xl border border-border bg-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-border">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="size-16 rounded-full object-cover border border-border shrink-0"
              />
            ) : (
              <div className="size-16 rounded-full bg-secondary text-secondary-foreground text-xl font-bold flex items-center justify-center shrink-0">
                {initialLetter}
              </div>
            )}
            <div className="space-y-1 min-w-0">
              <h2 className="text-lg font-semibold font-display text-foreground truncate">
                {displayName}
              </h2>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
                <Mail className="size-3.5 shrink-0" />
                <span>{user?.email}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pt-0.5">
                <span className="inline-flex items-center gap-1 text-foreground font-medium">
                  {role === "vip" ? (
                    <Crown className="size-3.5 text-[hsl(var(--warning))] shrink-0" />
                  ) : (
                    <Shield className="size-3.5 text-primary shrink-0" />
                  )}
                  <span>
                    {ROLE_LABELS[role] || "Khách thường"}
                    {role === "vip" && userProfile?.vipPlan
                      ? ` (${VIP_PLANS[userProfile.vipPlan]?.label})`
                      : ""}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-success font-medium">
                  <CheckCircle2 className="size-3.5 shrink-0" />
                  <span>{STATUS_LABELS[status] || "Đang hoạt động"}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Tham gia {formatDate(userProfile?.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <ProfileNameForm
            key={userProfile?.fullName || user?.uid || "profile"}
            initialName={userProfile?.fullName || user?.displayName || ""}
            onSave={handleSaveName}
            saving={saving}
          />
        </section>

        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h3 className="text-sm font-semibold text-foreground">
            Lối tắt theo vai trò của bạn
          </h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <Link to="/">
                <CheckCircle2 className="size-3.5" />
                <span>Không gian việc</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <Link to="/templates">
                <LayoutTemplate className="size-3.5" />
                <span>Mẫu công việc</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <Link to="/upgrade">
                <Crown className="size-3.5" />
                <span>{role === "customer" ? "Nâng cấp VIP" : "Đặc quyền VIP"}</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
              <Link to="/support">
                <LifeBuoy className="size-3.5" />
                <span>Hỗ trợ</span>
              </Link>
            </Button>
            {(role === "user" || role === "admin") && (
              <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                <Link to="/staff/dashboard">
                  <ClipboardList className="size-3.5" />
                  <span>Bàn làm việc NV</span>
                </Link>
              </Button>
            )}
            {role === "admin" && (
              <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                <Link to="/admin/dashboard">
                  <Shield className="size-3.5" />
                  <span>Tổng quan quản trị</span>
                </Link>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={logout}
              className="gap-1.5 text-xs text-destructive hover:text-destructive ml-auto cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span>Đăng xuất</span>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
};

export default ProfilePage;
