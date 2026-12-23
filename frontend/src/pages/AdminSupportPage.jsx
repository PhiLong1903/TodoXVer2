import React from "react";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import SupportTicketsPanel from "@/components/management/SupportTicketsPanel";
import { useAuth } from "@/contexts/AuthContext";

const AdminSupportPage = () => {
  const {
    user,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  return (
    <DashboardShell section="admin" title="Quản lý phiếu hỗ trợ">
      {!isEmailVerified && (
        <UnverifiedEmailBanner
          email={user?.email}
          onResend={resendVerificationEmail}
          onRefresh={refreshAuthSession}
        />
      )}
      <SupportTicketsPanel
        currentUserId={user?.uid}
        isEmailVerified={isEmailVerified}
        isAdmin={true}
      />
    </DashboardShell>
  );
};

export default AdminSupportPage;
