import React from "react";
import DashboardShell from "@/components/DashboardShell";
import UsersManagementPanel from "@/components/management/UsersManagementPanel";
import UnverifiedEmailBanner from "@/components/UnverifiedEmailBanner";
import { useAuth } from "@/contexts/AuthContext";

const AdminUsersPage = () => {
  const {
    user,
    isEmailVerified,
    resendVerificationEmail,
    refreshAuthSession,
  } = useAuth();

  return (
    <DashboardShell section="admin" title="Quản lý người dùng">
      {!isEmailVerified && (
        <UnverifiedEmailBanner
          email={user?.email}
          onResend={resendVerificationEmail}
          onRefresh={refreshAuthSession}
        />
      )}

      <UsersManagementPanel
        currentUserId={user?.uid}
        isEmailVerified={isEmailVerified}
      />
    </DashboardShell>
  );
};

export default AdminUsersPage;
