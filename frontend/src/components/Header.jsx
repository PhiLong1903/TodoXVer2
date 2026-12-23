import React from "react";
import { Link, useLocation } from "react-router";
import { Crown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function getRoleNavItems(role) {
  if (role === "admin") {
    return [
      { to: "/admin/dashboard", label: "Tổng quan" },
      { to: "/admin/users", label: "Người dùng" },
      { to: "/admin/vip-requests", label: "Duyệt VIP" },
      { to: "/admin/support", label: "Hỗ trợ" },
      { to: "/admin/templates", label: "Kho mẫu việc" },
    ];
  }
  if (role === "user") {
    return [
      { to: "/staff/dashboard", label: "Bàn làm việc" },
      { to: "/staff/vip-requests", label: "Duyệt VIP" },
      { to: "/staff/support", label: "Hỗ trợ" },
      { to: "/staff/templates", label: "Kho mẫu việc" },
      { to: "/profile", label: "Hồ sơ" },
    ];
  }
  if (role === "vip") {
    return [
      { to: "/", label: "Không gian việc" },
      { to: "/templates", label: "Mẫu công việc" },
      { to: "/upgrade", label: "Đặc quyền VIP" },
      { to: "/support", label: "Hỗ trợ" },
      { to: "/profile", label: "Hồ sơ" },
    ];
  }
  return [
    { to: "/", label: "Không gian việc" },
    { to: "/templates", label: "Mẫu công việc" },
    { to: "/upgrade", label: "Nâng cấp VIP" },
    { to: "/support", label: "Hỗ trợ" },
    { to: "/profile", label: "Hồ sơ" },
  ];
}

const Header = ({ user, role, onSignOut }) => {
  const location = useLocation();
  const displayName = user?.displayName || user?.email || "Tài khoản";
  const initialLetter = displayName.charAt(0).toUpperCase();
  const navItems = user
    ? getRoleNavItems(role)
    : [{ to: "/templates", label: "Mẫu công việc" }];

  return (
    <header className="w-full border-b border-border bg-card/85 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        <Link
          to="/"
          className="text-xl font-bold tracking-tight font-display text-foreground whitespace-nowrap shrink-0"
        >
          TodoX
        </Link>

        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-5 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0",
                  isActive
                    ? "border-primary text-foreground font-semibold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {user ? (
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/profile"
              className="hidden sm:flex items-center gap-2 min-w-0 hover:opacity-85 transition-opacity"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="size-7 rounded-full object-cover border border-border shrink-0"
                />
              ) : (
                <span className="size-7 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold flex items-center justify-center shrink-0">
                  {initialLetter}
                </span>
              )}
              <span className="text-sm font-medium text-foreground truncate max-w-[130px] inline-flex items-center gap-1">
                {role === "vip" && (
                  <Crown className="size-3.5 text-[hsl(var(--warning))] shrink-0" />
                )}
                <span className="truncate">{displayName}</span>
              </span>
            </Link>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSignOut}
              className="gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="size-3.5" />
              <span>Đăng xuất</span>
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="whitespace-nowrap shrink-0"
            >
              <Link to="/login">Đăng nhập</Link>
            </Button>
            <Button asChild size="sm" className="whitespace-nowrap shrink-0">
              <Link to="/register">Đăng ký</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="flex md:hidden items-center gap-5 px-4 pb-2.5 overflow-x-auto border-t border-border/60 pt-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "text-xs font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0",
                isActive
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
};

export default Header;