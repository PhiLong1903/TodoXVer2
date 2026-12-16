import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Đã xảy ra lỗi không mong muốn.",
    };
  }

  componentDidCatch(error, info) {
    console.error("TodoX ErrorBoundary caught:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendlyMessage = `Lỗi đồng bộ dữ liệu (${parsed.operationType || "read"}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON error message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="size-5 shrink-0" />
              <h2 className="text-lg font-semibold">Không thể tải dữ liệu</h2>
            </div>
            <p className="text-sm text-muted-foreground break-words">
              {friendlyMessage}
            </p>
            <Button onClick={this.handleReset} className="w-full gap-2">
              <RefreshCw className="size-4" />
              Tải lại ứng dụng
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
