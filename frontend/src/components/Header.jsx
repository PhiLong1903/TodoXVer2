import React from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TopNavViews } from "@/lib/data";
import { cn } from "@/lib/utils";

const Header = ({ user, activeNavView, onSelectNavView, onSignOut }) => {
  const displayName = user?.displayName || user?.email || "Tài khoản";
  const initialLetter = displayName.charAt(0).toUpperCase();

  return (
    <header className="w-full border-b border-border bg-card/80 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectNavView("all");
          }}
          className="text-xl font-bold tracking-tight font-display text-foreground whitespace-nowrap shrink-0"
        >
          TodoX
        </a>

        <nav
          aria-label="Chế độ xem nhanh"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {TopNavViews.map((item) => {
            const isActive = activeNavView === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onSelectNavView(item.value)}
                className={cn(
                  "py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  isActive
                    ? "border-primary text-foreground font-semibold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 min-w-0">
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
            <span className="text-sm font-medium text-foreground truncate max-w-[140px]">
              {displayName}
            </span>
          </div>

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
      </div>

      <div className="flex md:hidden items-center gap-4 px-4 pb-2.5 overflow-x-auto border-t border-border/60 pt-2">
        {TopNavViews.map((item) => {
          const isActive = activeNavView === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onSelectNavView(item.value)}
              className={cn(
                "text-xs font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                isActive
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};

export default Header;