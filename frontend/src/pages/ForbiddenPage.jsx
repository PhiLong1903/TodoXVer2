import React from "react";
import { Link } from "react-router";
import { ArrowLeft, Home, ShieldAlert } from "lucide-react";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { getRoleRedirectPath, ROLE_LABELS } from "@/lib/userService";

const ForbiddenPage = () => {
  const { user, role, logout } = useAuth();
  const dashboardPath = role ? getRoleRedirectPath(role) : "/";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header user={user} role={role} onSignOut={logout} />

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl border border-border bg-card p-8 text-center space-y-6">
          <div className="size-14 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <ShieldAlert className="size-7" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-destructive tabular-nums">
              Mã lỗi 403 · Không đủ quyền truy cập
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground tracking-tight">
              Bạn không có quyền xem trang này
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {user && role ? (
                <>
                  Tài khoản của bạn hiện đang có vai trò{" "}
                  <span className="font-medium text-foreground">
                    {ROLE_LABELS[role] || role}
                  </span>
                  , không đủ quyền truy cập khu vực này. Vui lòng quay về trang
                  chủ hoặc liên hệ quản trị viên nếu bạn cần được cấp quyền.
                </>
              ) : (
                "Khu vực này chỉ dành cho tài khoản có vai trò được phân quyền. Vui lòng quay về trang chủ hoặc đăng nhập bằng tài khoản phù hợp."
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Button
              asChild
              size="default"
              className="w-full sm:w-auto gap-2 whitespace-nowrap shrink-0"
            >
              <Link to="/">
                <Home className="size-4" />
                <span>Quay về Trang chủ</span>
              </Link>
            </Button>

            {user && dashboardPath !== "/" && (
              <Button
                asChild
                variant="outline"
                size="default"
                className="w-full sm:w-auto gap-2 whitespace-nowrap shrink-0"
              >
                <Link to={dashboardPath}>
                  <ArrowLeft className="size-4" />
                  <span>Về bảng làm việc</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ForbiddenPage;
