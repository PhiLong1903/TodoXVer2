import React, { useState } from "react";
import { MailCheck, RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

const UnverifiedEmailBanner = ({ email, onResend, onRefresh }) => {
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);

  const handleResend = async () => {
    setSending(true);
    try {
      await onResend();
    } finally {
      setSending(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await onRefresh();
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      aria-label="Xác thực email"
      className="rounded-xl border border-border bg-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3 min-w-0">
        <MailCheck className="size-5 text-primary shrink-0 mt-0.5" />
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-sm font-semibold text-foreground">
            Vui lòng xác thực địa chỉ email để đồng bộ dữ liệu
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Hệ thống đã gửi liên kết xác nhận đến{" "}
            <span className="text-foreground font-medium">{email}</span>. Sau
            khi bấm liên kết trong hộp thư, hãy chọn nút kiểm tra lại bên cạnh.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={sending}
          onClick={handleResend}
          className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="size-3.5" />
          <span>{sending ? "Đang gửi..." : "Gửi lại email"}</span>
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={checking}
          onClick={handleRefresh}
          className="gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="size-3.5" />
          <span>{checking ? "Đang kiểm tra..." : "Tôi đã xác nhận"}</span>
        </Button>
      </div>
    </section>
  );
};

export default UnverifiedEmailBanner;
