import React, { useEffect, useState } from "react";
import { Crown, LifeBuoy, Send } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import {
  closeOwnSupportTicket,
  createSupportTicket,
  MAX_TICKET_MESSAGE_LENGTH,
  MAX_TICKET_SUBJECT_LENGTH,
  subscribeMySupportTickets,
  TICKET_CATEGORY_LABELS,
  TICKET_STATUS_LABELS,
} from "@/lib/supportService";
import { cn } from "@/lib/utils";

function formatDateTime(dateVal) {
  if (!dateVal) return "—";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const SupportPage = () => {
  const {
    user,
    userProfile,
    role,
    isEmailVerified,
    logout,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState(role === "vip" ? "vip" : "other");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [closingId, setClosingId] = useState(null);

  useEffect(() => {
    if (!user?.uid || !isEmailVerified) return;
    const unsubscribe = subscribeMySupportTickets(
      user.uid,
      (list) => {
        setTickets(list);
        setLoading(false);
      },
      (err) => {
        console.error("Subscribe my support tickets failed:", err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [user?.uid, isEmailVerified]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.uid) return;
    if (!isEmailVerified) {
      toast.info("Vui lòng xác thực email trước khi gửi phiếu hỗ trợ.");
      return;
    }
    setSubmitting(true);
    try {
      await createSupportTicket({
        userId: user.uid,
        userName: userProfile?.fullName || user.displayName || user.email,
        userRole: role,
        subject,
        category,
        message,
      });
      toast.success("Đã gửi yêu cầu hỗ trợ thành công.");
      setSubject("");
      setMessage("");
    } catch (err) {
      console.error("Create support ticket failed:", err);
      toast.error(err?.message || "Không thể gửi yêu cầu hỗ trợ.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseTicket = async (ticketId) => {
    setClosingId(ticketId);
    try {
      await closeOwnSupportTicket(ticketId);
      toast.success("Đã đóng phiếu hỗ trợ.");
    } catch (err) {
      console.error("Close ticket failed:", err);
      toast.error("Không thể đóng phiếu hỗ trợ.");
    } finally {
      setClosingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header user={user} role={role} onSignOut={logout} />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
            Trung tâm hỗ trợ TodoX
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Gửi báo lỗi, đề xuất tính năng hoặc câu hỏi về tài khoản.{" "}
            {role === "vip" && (
              <span className="inline-flex items-center gap-1 font-medium text-[hsl(var(--warning))]">
                <Crown className="size-3.5" />
                Phiếu của Khách VIP được tự động ưu tiên xử lý.
              </span>
            )}
          </p>
        </div>

        {!isEmailVerified && (
          <UnverifiedEmailBanner
            email={user?.email}
            onResend={resendVerificationEmail}
            onRefresh={refreshAuthSession}
          />
        )}

        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-base font-semibold font-display text-foreground">
            Gửi phiếu hỗ trợ mới
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-medium text-muted-foreground block">
                  Tiêu đề vấn đề
                </span>
                <Input
                  type="text"
                  maxLength={MAX_TICKET_SUBJECT_LENGTH}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ví dụ: Không xuất được file CSV trên trình duyệt..."
                  className="h-9 text-sm bg-background"
                />
              </label>

              <label className="space-y-1">
                <span className="font-medium text-muted-foreground block">
                  Chủ đề
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
                >
                  {Object.entries(TICKET_CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-medium text-muted-foreground block">
                Nội dung chi tiết
              </span>
              <textarea
                rows={4}
                maxLength={MAX_TICKET_MESSAGE_LENGTH}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Mô tả chi tiết tình huống gặp phải để nhân viên hỗ trợ nhanh nhất..."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground resize-y"
              />
            </label>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting || !subject.trim() || !message.trim() || !isEmailVerified}
                className="gap-1.5 text-xs cursor-pointer"
              >
                <Send className="size-3.5" />
                <span>{submitting ? "Đang gửi..." : "Gửi phiếu hỗ trợ"}</span>
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="p-4 border-b border-border">
            <h2 className="text-sm font-semibold font-display text-foreground">
              Phiếu hỗ trợ của bạn
            </h2>
          </div>

          {loading && isEmailVerified ? (
            <div className="p-4 space-y-2.5">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded bg-secondary animate-pulse"
                />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <LifeBuoy className="size-8 text-muted-foreground/60 mx-auto" />
              <p className="text-xs text-muted-foreground">
                Bạn chưa gửi phiếu hỗ trợ nào.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {tickets.map((ticket) => (
                <article key={ticket.id} className="p-5 space-y-2.5 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <h3 className="text-sm font-semibold text-foreground">
                        {ticket.subject}
                      </h3>
                      <p className="text-muted-foreground">
                        {TICKET_CATEGORY_LABELS[ticket.category]} ·{" "}
                        <span className="font-mono tabular-nums">
                          {formatDateTime(ticket.createdAt)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={cn(
                          "font-medium",
                          ticket.status === "resolved"
                            ? "text-success"
                            : ticket.status === "closed"
                              ? "text-muted-foreground"
                              : ticket.status === "in_progress"
                                ? "text-primary"
                                : "text-[hsl(var(--warning))]"
                        )}
                      >
                        {TICKET_STATUS_LABELS[ticket.status]}
                      </span>
                      {ticket.status !== "closed" && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={closingId === ticket.id}
                          onClick={() => handleCloseTicket(ticket.id)}
                          className="h-7 px-2 text-xs cursor-pointer"
                        >
                          Đóng phiếu
                        </Button>
                      )}
                    </div>
                  </div>

                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {ticket.message}
                  </p>

                  {ticket.staffReply && (
                    <div className="rounded-lg border border-border bg-secondary/40 p-3 space-y-1">
                      <p className="font-medium text-foreground">
                        Phản hồi từ đội ngũ TodoX:
                      </p>
                      <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                        {ticket.staffReply}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default SupportPage;
