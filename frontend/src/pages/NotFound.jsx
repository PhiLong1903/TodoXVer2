import React from "react";
import { Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center bg-background text-foreground px-6">
      <img
        src="/404_NotFound.png"
        alt="Không tìm thấy trang"
        referrerPolicy="no-referrer"
        className="max-w-full mb-6 w-80 rounded-xl"
      />
      <h1 className="text-xl font-semibold font-display">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="text-sm text-muted-foreground mt-1.5">
        Đường dẫn không tồn tại hoặc đã được di chuyển.
      </p>
      <Button asChild className="mt-6 gap-2">
        <Link to="/">
          <ArrowLeft className="size-4" />
          <span>Quay lại TodoX</span>
        </Link>
      </Button>
    </div>
  );
};

export default NotFound;
