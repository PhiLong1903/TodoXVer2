import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { toast } from "sonner";
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from "@/firebase";
import {
  createUserProfileRecord,
  fetchUserProfile,
  isAccountLocked,
  sanitizeFullName,
  updateOwnProfileName,
} from "@/lib/userService";

const AuthContext = createContext(null);

function isVerifiedBootstrappedAdmin(firebaseUser) {
  return Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser?.email?.toLowerCase() ===
        BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}

function mapFirebaseAuthError(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email hoặc mật khẩu không chính xác.";
    case "auth/invalid-email":
      return "Địa chỉ email không hợp lệ.";
    case "auth/email-already-in-use":
      return "Email này đã được đăng ký. Vui lòng chuyển sang đăng nhập.";
    case "auth/weak-password":
      return "Mật khẩu quá yếu. Vui lòng nhập ít nhất 6 ký tự.";
    case "auth/user-disabled":
      return "Tài khoản này đã bị vô hiệu hóa trên hệ thống xác thực.";
    case "auth/too-many-requests":
      return "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.";
    case "auth/operation-not-allowed":
      return "Phương thức Email/Mật khẩu chưa được bật trong Firebase Console (Authentication → Sign-in method).";
    case "auth/unauthorized-domain":
      return "Tên miền hiện tại chưa được cấp phép trong Firebase Console (Authentication → Authorized domains).";
    case "auth/popup-closed-by-user":
      return "Bạn đã đóng cửa sổ đăng nhập Google.";
    case "auth/popup-blocked":
      return "Trình duyệt đã chặn cửa sổ đăng nhập. Vui lòng cho phép popup.";
    default:
      return error?.message || "Không thể xác thực lúc này. Vui lòng thử lại.";
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [emailVerifiedFlag, setEmailVerifiedFlag] = useState(false);

  const registeringRef = useRef(false);

  const ensureUserProfile = useCallback(async (firebaseUser, preferredName) => {
    if (!firebaseUser?.uid) return null;
    const existing = await fetchUserProfile(firebaseUser.uid);
    if (existing) {
      return existing;
    }

    const bootstrapAdmin = isVerifiedBootstrappedAdmin(firebaseUser);
    return createUserProfileRecord({
      uid: firebaseUser.uid,
      email: firebaseUser.email || "",
      fullName: sanitizeFullName(
        preferredName || firebaseUser.displayName,
        firebaseUser.email
      ),
      role: bootstrapAdmin ? "admin" : "customer",
    });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setUserProfile(null);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      if (registeringRef.current) {
        return;
      }

      setProfileLoading(true);
      try {
        const profile = await ensureUserProfile(firebaseUser);
        setUserProfile(profile);
      } catch (err) {
        console.error("Load user profile failed:", err);
        setUserProfile({
          uid: firebaseUser.uid,
          email: firebaseUser.email || "",
          fullName: sanitizeFullName(
            firebaseUser.displayName,
            firebaseUser.email
          ),
          role: isVerifiedBootstrappedAdmin(firebaseUser)
            ? "admin"
            : "customer",
          status: "active",
        });
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [ensureUserProfile]);

  const login = useCallback(
    async (email, password) => {
      if (signingIn) return null;
      setSigningIn(true);
      try {
        const cred = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        const profile = await ensureUserProfile(cred.user);
        setUser(cred.user);
        setUserProfile(profile);
        setAuthReady(true);
        toast.success("Đăng nhập thành công!");
        return {
          user: cred.user,
          profile,
          role: profile?.role || "customer",
          status: profile?.status || "active",
        };
      } catch (error) {
        const message = mapFirebaseAuthError(error);
        throw new Error(message);
      } finally {
        setSigningIn(false);
      }
    },
    [signingIn, ensureUserProfile]
  );

  const register = useCallback(
    async ({ fullName, email, password }) => {
      if (signingIn) return null;
      setSigningIn(true);
      registeringRef.current = true;
      try {
        const cleanName = sanitizeFullName(fullName, email);
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        await updateProfile(cred.user, { displayName: cleanName }).catch(
          () => {}
        );

        const profile = await createUserProfileRecord({
          uid: cred.user.uid,
          email: cred.user.email || email.trim(),
          fullName: cleanName,
          role: "customer",
        });

        await sendEmailVerification(cred.user).catch((err) => {
          console.warn("Could not send verification email:", err);
        });

        setUser(cred.user);
        setUserProfile(profile);
        setAuthReady(true);
        setProfileLoading(false);
        toast.success(
          "Đăng ký thành công! Vui lòng kiểm tra email để xác thực tài khoản."
        );
        return {
          user: cred.user,
          profile,
          role: profile.role,
          status: profile.status,
        };
      } catch (error) {
        const message = mapFirebaseAuthError(error);
        throw new Error(message);
      } finally {
        registeringRef.current = false;
        setSigningIn(false);
      }
    },
    [signingIn]
  );

  const signInWithGoogle = useCallback(async () => {
    if (signingIn) return null;
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfile(
        cred.user,
        cred.user.displayName
      );
      setUser(cred.user);
      setUserProfile(profile);
      setAuthReady(true);
      toast.success("Đăng nhập thành công!");
      return {
        user: cred.user,
        profile,
        role: profile?.role || "customer",
        status: profile?.status || "active",
      };
    } catch (error) {
      const message = mapFirebaseAuthError(error);
      if (error?.code === "auth/popup-closed-by-user") {
        toast.info(message);
      } else {
        console.error("Sign-in error:", error);
        toast.error(message);
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, [signingIn, ensureUserProfile]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      setEmailVerifiedFlag(false);
      toast.success("Đã đăng xuất.");
    } catch (error) {
      console.error("Sign-out error:", error);
      toast.error("Không thể đăng xuất lúc này.");
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      toast.success(
        "Đã gửi lại email xác thực. Hãy kiểm tra hộp thư (kể cả mục Spam)."
      );
    } catch (error) {
      toast.error(mapFirebaseAuthError(error));
    }
  }, []);

  const refreshAuthSession = useCallback(async () => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const nextUser = auth.currentUser;
      setUser(nextUser);
      setEmailVerifiedFlag(Boolean(nextUser.emailVerified));
      const profile = await ensureUserProfile(nextUser);
      setUserProfile(profile);
      if (nextUser.emailVerified) {
        toast.success("Email đã được xác thực thành công!");
        return true;
      }
      toast.info("Email chưa được xác nhận. Vui lòng bấm liên kết trong hộp thư.");
      return false;
    } catch (error) {
      console.error("Refresh auth session failed:", error);
      toast.error("Không thể kiểm tra trạng thái xác thực.");
      return false;
    }
  }, [ensureUserProfile]);

  const updateProfileName = useCallback(
    async (nextFullName) => {
      if (!auth.currentUser?.uid) {
        throw new Error("Bạn chưa đăng nhập.");
      }
      const cleanName = await updateOwnProfileName(
        auth.currentUser.uid,
        nextFullName
      );
      await updateProfile(auth.currentUser, { displayName: cleanName }).catch(
        () => {}
      );
      setUserProfile((prev) =>
        prev ? { ...prev, fullName: cleanName, updatedAt: new Date() } : prev
      );
      return cleanName;
    },
    []
  );

  const role = userProfile?.role || null;
  const status = userProfile?.status || null;
  const isLocked = isAccountLocked(status);
  const isEmailVerified = Boolean(user?.emailVerified || emailVerifiedFlag);

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        role,
        status,
        isLocked,
        isEmailVerified,
        authReady,
        profileLoading,
        signingIn,
        login,
        register,
        loginWithGoogle: signInWithGoogle,
        signInWithGoogle,
        updateProfileName,
        logout,
        signOutUser: logout,
        resendVerificationEmail,
        refreshAuthSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
