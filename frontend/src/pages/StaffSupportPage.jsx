import React from "react";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import SupportTicketsPanel from "@/components/management/SupportTicketsPanel";
import { useAuth } from "@/contexts/AuthContext";

const StaffSupportPage = () => {
  const {
    user,
    role,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  return (
    <DashboardShell section="staff" title="Hỗ trợ người dùng">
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
        isAdmin={role === "admin"}
      />
    </DashboardShell>
  );
};

export default StaffSupportPage;
