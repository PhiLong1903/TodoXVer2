import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { getRoleRedirectPath, isAccountLocked } from "@/lib/userService";

const LoginPage = () => {
  const navigate = useNavigate();
  const { user, role, status, authReady, profileLoading, signingIn, login, loginWithGoogle } =
    useAuth();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authReady && !profileLoading && user && status === "active" && role) {
      navigate(getRoleRedirectPath(role), { replace: true });
    }
  }, [authReady, profileLoading, user, role, status, navigate]);

  const handleToggleTheme = toggleTheme;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Vui lòng nhập địa chỉ email.");
      return;
    }
    if (!password) {
      setErrorMessage("Vui lòng nhập mật khẩu.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await login(trimmedEmail, password);
      if (!result) return;
      if (isAccountLocked(result.status)) {
        setErrorMessage(
          "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ quản trị viên."
        );
        return;
      }
      navigate(getRoleRedirectPath(result.role), { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Không thể đăng nhập. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage("");
    const result = await loginWithGoogle();
    if (!result) return;
    if (isAccountLocked(result.status)) {
      setErrorMessage(
        "Tài khoản của bạn đang bị khóa. Vui lòng liên hệ quản trị viên."
      );
      return;
    }
    navigate(getRoleRedirectPath(result.role), { replace: true });
  };

  const busy = submitting || signingIn;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="w-full border-b border-border bg-card/70 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-xl font-bold tracking-tight font-display whitespace-nowrap shrink-0 text-foreground"
          >
            TodoX
          </Link>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/register"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0"
            >
              Đăng ký
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleToggleTheme}
              className="gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Chuyển đổi giao diện Sáng hoặc Tối"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="size-4" />
                  <span>Sáng</span>
                </>
              ) : (
                <>
                  <Moon className="size-4" />
                  <span>Tối</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display text-balance leading-tight">
              Đăng nhập vào không gian làm việc TodoX
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md">
              Hệ thống tự động nhận diện vai trò tài khoản (Khách hàng, Nhân viên
              hoặc Quản trị viên) để điều hướng bạn đến đúng bảng điều khiển.
            </p>
            <div className="pt-2 space-y-2.5 text-xs sm:text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-success shrink-0" />
                <span>Xác thực bảo mật qua Firebase Authentication</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary shrink-0" />
                <span>Đồng bộ công việc và phân quyền thời gian thực</span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Đăng nhập
              </h2>
              <p className="text-xs text-muted-foreground">
                Sử dụng email đã đăng ký hoặc tài khoản Google của bạn.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-xs font-medium text-foreground block"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@example.com"
                    disabled={busy}
                    className="pl-9 h-10 bg-background text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-medium text-foreground block"
                >
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    disabled={busy}
                    className="pl-9 pr-10 h-10 bg-background text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-1"
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={busy}
                className="w-full h-10 gap-2 text-sm font-medium cursor-pointer"
              >
                <span>{submitting ? "Đang đăng nhập..." : "Đăng nhập"}</span>
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              <span>hoặc</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full h-10 text-sm font-medium gap-2 cursor-pointer"
            >
              <span>
                {signingIn ? "Đang kết nối..." : "Tiếp tục bằng Google"}
              </span>
            </Button>

            <p className="text-center text-xs text-muted-foreground pt-1">
              Chưa có tài khoản?{" "}
              <Link
                to="/register"
                className="text-primary font-medium hover:underline underline-offset-2"
              >
                Đăng ký tài khoản mới
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
