import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "@/contexts/AuthContext";
import { loadUserPreferences, saveUserPreferences } from "@/lib/taskService";
import { isAccountLocked } from "@/lib/userService";

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const { user, status, isEmailVerified, authReady } = useAuth();
  const uid = user?.uid || null;
  const [theme, setTheme] = useState("dark");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    if (!authReady || !uid || !isEmailVerified || isAccountLocked(status)) {
      return;
    }

    let cancelled = false;
    loadUserPreferences(uid)
      .then((prefs) => {
        if (cancelled || !prefs) return;
        setTheme(prefs.theme);
        setNotificationsEnabled(prefs.notificationsEnabled);
      })
      .catch((err) => {
        console.error("Load theme preference failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, isEmailVerified, status]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      if (uid && isEmailVerified && !isAccountLocked(status)) {
        saveUserPreferences(uid, {
          theme: next,
          notificationsEnabled,
        }).catch((err) => console.error("Save theme pref failed:", err));
      }
      return next;
    });
  }, [uid, isEmailVerified, status, notificationsEnabled]);

  const setNotifications = useCallback(
    (nextValue) => {
      setNotificationsEnabled(nextValue);
      if (uid && isEmailVerified && !isAccountLocked(status)) {
        saveUserPreferences(uid, {
          theme,
          notificationsEnabled: nextValue,
        }).catch((err) => console.error("Save notification pref failed:", err));
      }
    },
    [uid, isEmailVerified, status, theme]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        notificationsEnabled,
        setNotifications,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
};
