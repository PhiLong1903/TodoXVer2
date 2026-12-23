import React from "react";
import { Navigate } from "react-router";
import { Loader2, Lock, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { isAccountLocked } from "@/lib/userService";

export const LockedAccountView = ({ email, onLogout }) => (
  <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
    <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 sm:p-7 space-y-5 text-center">
      <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
        <Lock className="size-6" />
      </div>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold font-display text-foreground">
          Tài khoản đã bị khóa
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Tài khoản{" "}
          <span className="text-foreground font-medium">{email}</span> hiện đang
          bị khóa bởi quản trị viên và không thể truy cập vào hệ thống. Vui lòng
          liên hệ bộ phận hỗ trợ để được mở khóa.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={onLogout}
        className="w-full gap-2 cursor-pointer"
      >
        <LogOut className="size-4" />
        <span>Đăng xuất</span>
      </Button>
    </div>
  </div>
);

export const DisabledAccountView = LockedAccountView;

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, role, status, authReady, profileLoading, logout } = useAuth();

  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2
            className="size-8 text-primary animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-muted-foreground">
            Đang kiểm tra trạng thái đăng nhập...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAccountLocked(status)) {
    return <LockedAccountView email={user.email} onLogout={logout} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/403" replace />;
  }

  return children;
};

export default ProtectedRoute;
