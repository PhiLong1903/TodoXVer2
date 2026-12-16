import React, { createContext, useContext, useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { toast } from "sonner";
import { auth, googleProvider } from "@/lib/firebase";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success("Đăng nhập thành công!");
    } catch (error) {
      if (error?.code === "auth/popup-closed-by-user") {
        toast.info("Bạn đã đóng cửa sổ đăng nhập.");
      } else if (error?.code === "auth/popup-blocked") {
        toast.error("Trình duyệt đã chặn cửa sổ đăng nhập. Vui lòng cho phép popup.");
      } else {
        console.error("Sign-in error:", error);
        toast.error("Không thể đăng nhập lúc này. Vui lòng thử lại.");
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      toast.success("Đã đăng xuất.");
    } catch (error) {
      console.error("Sign-out error:", error);
      toast.error("Không thể đăng xuất lúc này.");
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, authReady, signingIn, signInWithGoogle, signOutUser }}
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
