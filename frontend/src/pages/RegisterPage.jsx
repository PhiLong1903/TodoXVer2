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
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { getRoleRedirectPath, MAX_FULLNAME_LENGTH } from "@/lib/userService";

const RegisterPage = () => {
  const navigate = useNavigate();
  const { user, role, status, authReady, profileLoading, signingIn, register, loginWithGoogle } =
    useAuth();
  const { theme, toggleTheme } = useTheme();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);


  useEffect(() => {
    if (authReady && !profileLoading && user && status === "active" && role) {
      navigate(getRoleRedirectPath(role), { replace: true });
    }
  }, [authReady, profileLoading, user, role, status, navigate]);

  const validate = () => {
    const errors = {};
    if (!fullName.trim()) {
      errors.fullName = "Vui lòng nhập họ và tên.";
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Vui lòng nhập địa chỉ email hợp lệ.";
    }
    if (password.length < 6) {
      errors.password = "Mật khẩu phải có ít nhất 6 ký tự.";
    }
    if (confirmPassword !== password) {
      errors.confirmPassword = "Mật khẩu xác nhận không khớp.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      if (!result) return;
      navigate("/", { replace: true });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Không thể đăng ký lúc này. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError("");
    const result = await loginWithGoogle();
    if (!result) return;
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
              to="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap shrink-0"
            >
              Đăng nhập
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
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
          <div className="lg:col-span-5 space-y-5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight font-display text-balance leading-tight">
              Tạo tài khoản TodoX miễn phí
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Mọi tài khoản mới đều được khởi tạo hồ sơ riêng biệt với vai trò{" "}
              <span className="text-foreground font-medium">Khách hàng</span>{" "}
              và truy cập đầy đủ 5 chế độ làm việc cá nhân.
            </p>
            <div className="pt-2 space-y-2.5 text-xs sm:text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-success shrink-0" />
                <span>Dữ liệu riêng tư theo từng tài khoản</span>
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary shrink-0" />
                <span>Tự động gửi email xác thực để bảo vệ quyền truy cập</span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold font-display text-foreground">
                Đăng ký tài khoản
              </h2>
              <p className="text-xs text-muted-foreground">
                Điền đầy đủ thông tin bên dưới để bắt đầu sử dụng TodoX.
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="register-fullname"
                  className="text-xs font-medium text-foreground block"
                >
                  Họ và tên
                </label>
                <div className="relative">
                  <User className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="register-fullname"
                    type="text"
                    maxLength={MAX_FULLNAME_LENGTH}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName) {
                        setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                      }
                    }}
                    placeholder="Nguyễn Văn A"
                    disabled={busy}
                    className="pl-9 h-10 bg-background text-sm"
                  />
                </div>
                {fieldErrors.fullName && (
                  <p className="text-xs text-destructive">{fieldErrors.fullName}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="register-email"
                  className="text-xs font-medium text-foreground block"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) {
                        setFieldErrors((prev) => ({ ...prev, email: "" }));
                      }
                    }}
                    placeholder="ban@example.com"
                    disabled={busy}
                    className="pl-9 h-10 bg-background text-sm"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-xs text-destructive">{fieldErrors.email}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label
                    htmlFor="register-password"
                    className="text-xs font-medium text-foreground block"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) {
                          setFieldErrors((prev) => ({ ...prev, password: "" }));
                        }
                      }}
                      placeholder="Tối thiểu 6 ký tự"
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
                  {fieldErrors.password && (
                    <p className="text-xs text-destructive">{fieldErrors.password}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="register-confirm"
                    className="text-xs font-medium text-foreground block"
                  >
                    Xác nhận mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="register-confirm"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            confirmPassword: "",
                          }));
                        }
                      }}
                      placeholder="Nhập lại mật khẩu"
                      disabled={busy}
                      className="pl-9 h-10 bg-background text-sm"
                    />
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="text-xs text-destructive">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={busy}
                className="w-full h-10 gap-2 text-sm font-medium cursor-pointer mt-1"
              >
                <span>
                  {submitting ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}
                </span>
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
              className="w-full h-10 text-sm font-medium cursor-pointer"
            >
              <span>
                {signingIn ? "Đang kết nối..." : "Đăng ký nhanh bằng Google"}
              </span>
            </Button>

            <p className="text-center text-xs text-muted-foreground pt-1">
              Đã có tài khoản?{" "}
              <Link
                to="/login"
                className="text-primary font-medium hover:underline underline-offset-2"
              >
                Đăng nhập ngay
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RegisterPage;
