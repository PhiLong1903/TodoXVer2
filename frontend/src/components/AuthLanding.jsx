import React from "react";
import { Link } from "react-router";
import {
  ArrowRight,
  CalendarClock,
  CheckSquare,
  GripVertical,
  Keyboard,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const AuthLanding = ({ onSignIn, signingIn, theme, onToggleTheme }) => {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="w-full border-b border-border bg-card/70 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-xl font-bold tracking-tight font-display whitespace-nowrap shrink-0">
            TodoX
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="whitespace-nowrap shrink-0"
            >
              <Link to="/templates">Mẫu công việc</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onToggleTheme}
              className="gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Chuyển đổi giao diện Sáng hoặc Tối"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="size-4" />
                  <span className="hidden sm:inline">Sáng</span>
                </>
              ) : (
                <>
                  <Moon className="size-4" />
                  <span className="hidden sm:inline">Tối</span>
                </>
              )}
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="whitespace-nowrap shrink-0"
            >
              <Link to="/login">Đăng nhập</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="whitespace-nowrap shrink-0"
            >
              <Link to="/register">Đăng ký</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display text-balance leading-tight">
              Không gian quản lý công việc cá nhân, tách biệt và đồng bộ tức thì
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-xl">
              Sắp xếp đầu việc theo mức độ ưu tiên, theo dõi hạn chót, phân loại
              bằng thẻ, kéo thả đổi thứ tự và thao tác nhanh bằng phím tắt trên
              tài khoản riêng của bạn.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                asChild
                size="lg"
                className="gap-2.5 px-6 h-11 font-medium whitespace-nowrap shrink-0"
              >
                <Link to="/login">
                  <span>Đăng nhập Email</span>
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onSignIn}
                disabled={signingIn}
                className="gap-2 px-5 h-11 font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>
                  {signingIn ? "Đang kết nối..." : "Đăng nhập bằng Google"}
                </span>
              </Button>
              <Link
                to="/register"
                className="text-sm font-medium text-primary hover:underline underline-offset-2 whitespace-nowrap shrink-0 px-1"
              >
                Tạo tài khoản mới
              </Link>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-success shrink-0" />
              Dữ liệu riêng tư theo tài khoản và phân quyền vai trò
            </p>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-border bg-card p-6 space-y-5">
            <h2 className="text-sm font-semibold text-foreground">
              Điểm nổi bật trong không gian làm việc
            </h2>
            <ul className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <CalendarClock className="size-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-foreground">
                    Ưu tiên, hạn chót &amp; nhắc hẹn
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Nhận diện ngay việc quá hạn và sắp đến hạn trong 24 giờ.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <CheckSquare className="size-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-foreground">
                    Tìm kiếm, lọc &amp; gắn thẻ
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Lọc kết hợp theo trạng thái, mức ưu tiên, thẻ và thời gian.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <GripVertical className="size-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-foreground">
                    Kéo thả &amp; xuất dữ liệu
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Sắp xếp lại thứ tự tùy ý và xuất danh sách CSV / JSON.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Keyboard className="size-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-foreground">
                    Phím tắt toàn diện
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Nhấn N để tạo việc, / để tìm kiếm, T để đổi chế độ Sáng/Tối.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuthLanding;
