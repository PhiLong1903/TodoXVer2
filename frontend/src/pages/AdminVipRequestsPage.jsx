import React from "react";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import VipRequestsPanel from "@/components/management/VipRequestsPanel";
import { useAuth } from "@/contexts/AuthContext";

const AdminVipRequestsPage = () => {
  const {
    user,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  return (
    <DashboardShell section="admin" title="Phê duyệt nâng cấp VIP">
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
        isAdmin={true}
      />
    </DashboardShell>
  );
};

export default AdminVipRequestsPage;
