import React, { useEffect, useMemo, useState } from "react";
import {
  Crown,
  LifeBuoy,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteSupportTicket,
  MAX_TICKET_REPLY_LENGTH,
  replySupportTicket,
  subscribeAllSupportTickets,
  TICKET_CATEGORY_LABELS,
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
} from "@/lib/supportService";
import { ROLE_LABELS } from "@/lib/userService";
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

const SupportTicketsPanel = ({
  currentUserId,
  isEmailVerified,
  isAdmin = false,
}) => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [statusDrafts, setStatusDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!currentUserId || !isEmailVerified) return;
    const unsubscribe = subscribeAllSupportTickets(
      (list) => {
        setTickets(list);
        setLoading(false);
      },
      (err) => {
        console.error("Subscribe support tickets failed:", err);
        setLoading(false);
        toast.error("Không thể tải danh sách yêu cầu hỗ trợ.");
      }
    );
    return () => unsubscribe();
  }, [currentUserId, isEmailVerified]);

  const metrics = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "open").length,
      vipOpen: tickets.filter(
        (t) => t.userRole === "vip" && t.status !== "closed" && t.status !== "resolved"
      ).length,
      resolved: tickets.filter(
        (t) => t.status === "resolved" || t.status === "closed"
      ).length,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (roleFilter === "vip" && t.userRole !== "vip") return false;
      if (roleFilter === "customer" && t.userRole !== "customer") return false;
      if (q) {
        const hitSub = t.subject.toLowerCase().includes(q);
        const hitMsg = t.message.toLowerCase().includes(q);
        const hitUser = t.userName.toLowerCase().includes(q);
        if (!hitSub && !hitMsg && !hitUser) return false;
      }
      return true;
    });
  }, [tickets, searchQuery, statusFilter, roleFilter]);

  const handleSaveReply = async (ticket) => {
    const nextReply =
      replyDrafts[ticket.id] !== undefined
        ? replyDrafts[ticket.id]
        : ticket.staffReply;
    const nextStatus =
      statusDrafts[ticket.id] !== undefined
        ? statusDrafts[ticket.id]
        : ticket.status === "open"
          ? "in_progress"
          : ticket.status;

    setBusyId(ticket.id);
    try {
      await replySupportTicket(ticket.id, {
        status: nextStatus,
        staffReply: nextReply,
        handlerUid: currentUserId,
      });
      toast.success(`Đã cập nhật phản hồi cho "${ticket.subject}".`);
    } catch (err) {
      console.error("Reply ticket failed:", err);
      toast.error("Không thể gửi phản hồi hỗ trợ.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (ticket) => {
    setBusyId(ticket.id);
    try {
      await deleteSupportTicket(ticket.id);
      toast.success("Đã xóa phiếu hỗ trợ.");
    } catch (err) {
      console.error("Delete ticket failed:", err);
      toast.error("Không thể xóa phiếu hỗ trợ.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Tổng phiếu</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Mới gửi</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-[hsl(var(--warning))]">
            {metrics.open}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <Crown className="size-3.5 text-[hsl(var(--warning))]" />
            <span>VIP đang chờ</span>
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-destructive">
            {metrics.vipOpen}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Đã giải quyết</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-success">
            {metrics.resolved}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề, nội dung hoặc người gửi..."
            className="pl-9 h-9 text-xs bg-background"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Lọc trạng thái phiếu hỗ trợ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="open">Mới gửi</option>
            <option value="in_progress">Đang xử lý</option>
            <option value="resolved">Đã giải quyết</option>
            <option value="closed">Đã đóng</option>
          </select>
          <select
            aria-label="Lọc nhóm người dùng"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
          >
            <option value="all">Tất cả hạng</option>
            <option value="vip">Ưu tiên Khách VIP</option>
            <option value="customer">Khách thường</option>
          </select>
        </div>
      </div>

      {loading && isEmailVerified ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-xl border border-border bg-card animate-pulse"
            />
          ))}
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-2">
          <LifeBuoy className="size-8 text-muted-foreground/60 mx-auto" />
          <p className="text-xs text-muted-foreground">
            Chưa có yêu cầu hỗ trợ nào phù hợp bộ lọc.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredTickets.map((ticket) => {
            const isVipTicket = ticket.userRole === "vip";
            const staffLocked = !isAdmin && ticket.status === "closed";
            const isBusy = busyId === ticket.id;
            const draftReply =
              replyDrafts[ticket.id] !== undefined
                ? replyDrafts[ticket.id]
                : ticket.staffReply;
            const draftStatus =
              statusDrafts[ticket.id] !== undefined
                ? statusDrafts[ticket.id]
                : ticket.status;

            return (
              <article
                key={ticket.id}
                className="rounded-xl border border-border bg-card p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base font-semibold font-display text-foreground flex items-center gap-1.5">
                      {isVipTicket && (
                        <Crown
                          className="size-4 text-[hsl(var(--warning))] shrink-0"
                          title="Yêu cầu ưu tiên từ Khách VIP"
                        />
                      )}
                      <span className="truncate">{ticket.subject}</span>
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {ticket.userName} ({ROLE_LABELS[ticket.userRole]})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {TICKET_CATEGORY_LABELS[ticket.category] || "Khác"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={cn(
                          "font-medium",
                          ticket.priority === "high"
                            ? "text-destructive"
                            : ticket.priority === "medium"
                              ? "text-[hsl(var(--warning))]"
                              : "text-muted-foreground"
                        )}
                      >
                        Ưu tiên: {TICKET_PRIORITY_LABELS[ticket.priority]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateTime(ticket.createdAt)}
                      </span>
                    </div>
                  </div>

                  {isAdmin && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isBusy}
                      onClick={() => handleDelete(ticket)}
                      aria-label={`Xóa phiếu ${ticket.subject}`}
                      className="size-8 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>

                <p className="text-sm text-muted-foreground bg-secondary/40 rounded-lg px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap">
                  {ticket.message}
                </p>

                <div className="pt-2 border-t border-border space-y-2.5">
                  <textarea
                    rows={2}
                    maxLength={MAX_TICKET_REPLY_LENGTH}
                    disabled={staffLocked || isBusy}
                    value={draftReply}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({
                        ...prev,
                        [ticket.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      staffLocked
                        ? "Phiếu đã đóng."
                        : "Nhập câu trả lời hướng dẫn cho người dùng..."
                    }
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y disabled:opacity-60"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label={`Trạng thái phiếu ${ticket.subject}`}
                      disabled={staffLocked || isBusy}
                      value={draftStatus}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [ticket.id]: e.target.value,
                        }))
                      }
                      className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground disabled:opacity-60 cursor-pointer"
                    >
                      {Object.entries(TICKET_STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>

                    {!staffLocked && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleSaveReply(ticket)}
                        className="h-9 gap-1.5 text-xs cursor-pointer"
                      >
                        <Send className="size-3.5" />
                        <span>
                          {isBusy ? "Đang lưu..." : "Lưu phản hồi"}
                        </span>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SupportTicketsPanel;
