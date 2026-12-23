import React from "react";
import DashboardShell from "@/components/DashboardShell";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import TemplatesManagementPanel from "@/components/management/TemplatesManagementPanel";
import { useAuth } from "@/contexts/AuthContext";

const StaffTemplatesPage = () => {
  const {
    user,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  return (
    <DashboardShell section="staff" title="Kho mẫu công việc">
      {!isEmailVerified && (
        <UnverifiedEmailBanner
          email={user?.email}
          onResend={resendVerificationEmail}
          onRefresh={refreshAuthSession}
        />
      )}
      <TemplatesManagementPanel
        currentUserId={user?.uid}
        isEmailVerified={isEmailVerified}
        canDelete={false}
      />
    </DashboardShell>
  );
};

export default StaffTemplatesPage;
