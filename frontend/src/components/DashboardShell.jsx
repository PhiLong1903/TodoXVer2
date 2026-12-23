import React from "react";
import { Link, useLocation } from "react-router";
import {
  CheckCircle2,
  ClipboardList,
  Crown,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserCircle,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { ROLE_LABELS } from "@/lib/userService";
import { cn } from "@/lib/utils";

function getAdminNavItems() {
  return [
    { to: "/admin/dashboard", label: "Tổng quan", icon: LayoutDashboard },
    { to: "/admin/users", label: "Người dùng", icon: Users },
    { to: "/admin/vip-requests", label: "Duyệt VIP", icon: Crown },
    { to: "/admin/support", label: "Hỗ trợ người dùng", icon: LifeBuoy },
    { to: "/admin/templates", label: "Kho mẫu việc", icon: LayoutTemplate },
  ];
}

function getStaffNavItems() {
  return [
    { to: "/staff/dashboard", label: "Bàn làm việc", icon: ClipboardList },
    { to: "/staff/vip-requests", label: "Duyệt VIP", icon: Crown },
    { to: "/staff/support", label: "Hỗ trợ người dùng", icon: LifeBuoy },
    { to: "/staff/templates", label: "Kho mẫu việc", icon: LayoutTemplate },
    { to: "/profile", label: "Hồ sơ cá nhân", icon: UserCircle },
  ];
}

const DashboardShell = ({
  section = "admin",
  title,
  breadcrumbLabel,
  headerActions,
  children,
}) => {
  const { user, userProfile, role, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const isAdminSection = section === "admin";
  const navItems = isAdminSection ? getAdminNavItems() : getStaffNavItems();
  const sectionLabel = isAdminSection ? "Quản trị" : "Nhân viên";
  const brandLabel = isAdminSection ? "TodoX Admin" : "TodoX Staff";
  const brandHref = isAdminSection ? "/admin/dashboard" : "/staff/dashboard";

  const displayName =
    userProfile?.fullName ||
    user?.displayName ||
    user?.email ||
    (isAdminSection ? "Quản trị viên" : "Nhân viên");

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      <aside className="lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-col">
        <div className="h-16 px-5 flex items-center justify-between lg:justify-start border-b border-border">
          <Link
            to={brandHref}
            className="text-lg font-bold tracking-tight font-display text-foreground whitespace-nowrap shrink-0"
          >
            {brandLabel}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="lg:hidden size-8 cursor-pointer"
            aria-label="Đổi giao diện Sáng / Tối"
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>
        </div>

        <nav
          aria-label={`Điều hướng ${sectionLabel}`}
          className="flex lg:flex-col gap-1 p-3 overflow-x-auto lg:overflow-visible flex-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0",
                  isActive
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="hidden lg:block h-px bg-border my-2" />

          {isAdminSection && (
            <Link
              to="/staff/dashboard"
              className="inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardList className="size-4 shrink-0" />
              <span>Bàn làm việc NV</span>
            </Link>
          )}

          {!isAdminSection && role === "admin" && (
            <Link
              to="/admin/dashboard"
              className="inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="size-4 shrink-0" />
              <span>Bảng quản trị</span>
            </Link>
          )}

          {isAdminSection && (
            <Link
              to="/profile"
              className="inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors whitespace-nowrap shrink-0"
            >
              <UserCircle className="size-4 shrink-0" />
              <span>Hồ sơ cá nhân</span>
            </Link>
          )}

          <Link
            to="/"
            className="inline-flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Không gian TodoX</span>
          </Link>
        </nav>

        <div className="hidden lg:block p-3 border-t border-border space-y-2">
          <div className="px-2 py-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {ROLE_LABELS[role] || "Thành viên"} · {user?.email}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            className="w-full justify-start gap-2 text-xs cursor-pointer"
          >
            {theme === "dark" ? (
              <>
                <Sun className="size-3.5" />
                <span>Chế độ Sáng</span>
              </>
            ) : (
              <>
                <Moon className="size-3.5" />
                <span>Chế độ Tối</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={logout}
            className="w-full justify-start gap-2 text-xs cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>Đăng xuất</span>
          </Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card/70 backdrop-blur-sm px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-muted-foreground whitespace-nowrap shrink-0">
              {breadcrumbLabel || sectionLabel}
            </span>
            <span className="text-muted-foreground">/</span>
            <h1 className="font-semibold font-display text-foreground truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={logout}
              className="lg:hidden gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span>Đăng xuất</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardShell;
