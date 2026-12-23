import React from "react";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import VipRequestsPanel from "@/components/management/VipRequestsPanel";
import { useAuth } from "@/contexts/AuthContext";

const StaffVipRequestsPage = () => {
  const {
    user,
    role,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  return (
    <DashboardShell section="staff" title="Duyệt yêu cầu nâng cấp VIP">
      {!isEmailVerified && (
        <UnverifiedEmailBanner
          email={user?.email}
          onResend={resendVerificationEmail}
          onRefresh={refreshAuthSession}
        />
      )}
      <VipRequestsPanel
        currentUserId={user?.uid}
        isEmailVerified={isEmailVerified}
        isAdmin={role === "admin"}
      />
    </DashboardShell>
  );
};

export default StaffVipRequestsPage;
