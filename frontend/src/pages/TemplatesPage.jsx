import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import {
  CheckSquare,
  Crown,
  LayoutTemplate,
  Lock,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import VipUpgradeModal from "@/components/VipUpgradeModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import {
  applyTemplateToUserTasks,
  countUserActiveTasks,
  fetchPublishedTemplates,
  TEMPLATE_CATEGORIES,
} from "@/lib/templateService";
import { FREE_ACTIVE_TASK_LIMIT, hasVipAccess } from "@/lib/userService";
import { cn } from "@/lib/utils";

const TemplatesPage = () => {
  const { user, role, isEmailVerified, logout } = useAuth();
  const navigate = useNavigate();

  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [applyingId, setApplyingId] = useState(null);
  const [vipModal, setVipModal] = useState({ open: false, featureName: "" });

  const isVip = hasVipAccess(role);

  useEffect(() => {
    let active = true;
    fetchPublishedTemplates()
      .then((list) => {
        if (active) {
          setTemplates(list || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Fetch published templates failed:", err);
        if (active) {
          setLoading(false);
          toast.error("Không thể tải thư viện mẫu công việc.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (categoryFilter !== "all" && tpl.category !== categoryFilter) {
        return false;
      }
      if (tierFilter !== "all" && tpl.accessLevel !== tierFilter) {
        return false;
      }
      if (q) {
        const hitTitle = tpl.title.toLowerCase().includes(q);
        const hitDesc = (tpl.description || "").toLowerCase().includes(q);
        if (!hitTitle && !hitDesc) return false;
      }
      return true;
    });
  }, [templates, searchQuery, categoryFilter, tierFilter]);

  const handleApplyTemplate = async (tpl) => {
    if (!user) {
      toast.info("Vui lòng đăng nhập để áp dụng mẫu vào không gian TodoX.");
      navigate("/login");
      return;
    }
    if (!isEmailVerified) {
      toast.info("Vui lòng xác thực email trước khi thêm công việc từ mẫu.");
      return;
    }
    if (tpl.accessLevel === "vip" && !isVip) {
      setVipModal({
        open: true,
        featureName: `Bộ mẫu VIP "${tpl.title}"`,
      });
      return;
    }

    setApplyingId(tpl.id);
    try {
      if (!isVip) {
        const currentActive = await countUserActiveTasks(user.uid);
        if (currentActive + tpl.tasks.length > FREE_ACTIVE_TASK_LIMIT) {
          setVipModal({
            open: true,
            featureName: `Áp dụng bộ mẫu "${tpl.title}" (${tpl.tasks.length} việc vượt hạn mức ${FREE_ACTIVE_TASK_LIMIT} việc Miễn phí)`,
          });
          return;
        }
      }
      const added = await applyTemplateToUserTasks(user.uid, tpl);
      toast.success(`Đã thêm ${added} công việc từ mẫu "${tpl.title}".`);
      navigate("/");
    } catch (err) {
      console.error("Apply template failed:", err);
      toast.error("Không thể áp dụng bộ mẫu công việc lúc này.");
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header user={user} role={role} onSignOut={logout} />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
              Thư viện mẫu công việc
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
              Chọn bộ danh sách công việc dựng sẵn do đội ngũ TodoX biên soạn và
              sao chép thẳng vào không gian làm việc của bạn.
            </p>
          </div>
          {!isVip && user && (
            <Button asChild size="sm" className="gap-1.5 text-xs whitespace-nowrap shrink-0">
              <Link to="/upgrade">
                <Crown className="size-3.5" />
                <span>Mở khóa toàn bộ mẫu VIP</span>
              </Link>
            </Button>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-4 flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bộ mẫu công việc..."
              className="pl-9 h-9 text-xs bg-background"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Lọc theo danh mục"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
            >
              <option value="all">Mọi danh mục</option>
              {TEMPLATE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              aria-label="Lọc theo hạng"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
            >
              <option value="all">Mọi hạng</option>
              <option value="free">Miễn phí</option>
              <option value="vip">Chỉ VIP</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 rounded-xl border border-border bg-card animate-pulse"
              />
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center space-y-2.5">
            <LayoutTemplate className="size-9 text-muted-foreground/60 mx-auto" />
            <h2 className="text-sm font-semibold text-foreground">
              Chưa có bộ mẫu công việc phù hợp
            </h2>
            <p className="text-xs text-muted-foreground">
              Nhân viên hoặc Quản trị viên có thể xuất bản bộ mẫu mới từ mục Kho
              mẫu việc.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((tpl) => {
              const isLocked = tpl.accessLevel === "vip" && !isVip;
              const isBusy = applyingId === tpl.id;
              return (
                <article
                  key={tpl.id}
                  className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground font-medium">
                        {tpl.category}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-medium",
                          tpl.accessLevel === "vip"
                            ? "text-[hsl(var(--warning))]"
                            : "text-primary"
                        )}
                      >
                        {tpl.accessLevel === "vip" && (
                          <Crown className="size-3.5 shrink-0" />
                        )}
                        <span>
                          {tpl.accessLevel === "vip" ? "VIP" : "Miễn phí"}
                        </span>
                      </span>
                    </div>

                    <h2 className="text-base font-semibold font-display text-foreground leading-snug">
                      {tpl.title}
                    </h2>

                    {tpl.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                    )}

                    <ul className="space-y-1.5 pt-2 border-t border-border/70">
                      {tpl.tasks.slice(0, 3).map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-foreground"
                        >
                          <CheckSquare className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                          <span className="truncate">{item.title}</span>
                        </li>
                      ))}
                      {tpl.tasks.length > 3 && (
                        <li className="text-[11px] text-muted-foreground font-mono tabular-nums pl-5">
                          +{tpl.tasks.length - 3} công việc khác
                        </li>
                      )}
                    </ul>
                  </div>

                  <Button
                    type="button"
                    variant={isLocked ? "outline" : "default"}
                    size="sm"
                    disabled={isBusy}
                    onClick={() => handleApplyTemplate(tpl)}
                    className="w-full gap-1.5 text-xs cursor-pointer"
                  >
                    {isLocked ? (
                      <>
                        <Lock className="size-3.5 text-[hsl(var(--warning))]" />
                        <span>Mở khóa bằng VIP</span>
                      </>
                    ) : (
                      <>
                        <Plus className="size-3.5" />
                        <span>
                          {isBusy
                            ? "Đang sao chép..."
                            : `Áp dụng mẫu (${tpl.tasks.length} việc)`}
                        </span>
                      </>
                    )}
                  </Button>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <VipUpgradeModal
        open={vipModal.open}
        onOpenChange={(isOpen) =>
          setVipModal((prev) => ({ ...prev, open: isOpen }))
        }
        featureName={vipModal.featureName}
      />
    </div>
  );
};

export default TemplatesPage;
