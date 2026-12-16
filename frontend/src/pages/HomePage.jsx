import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import AddTask from "@/components/AddTask";
import AnalyticsView from "@/components/AnalyticsView";
import AuthLanding from "@/components/AuthLanding";
import CalendarView from "@/components/CalendarView";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import KanbanBoardView from "@/components/KanbanBoardView";
import KeyboardShortcutsDialog from "@/components/KeyboardShortcutsDialog";
import PomodoroTimerBar from "@/components/PomodoroTimerBar";
import StatsAndFilters from "@/components/StatsAndFilters";
import TaskDetailDialog from "@/components/TaskDetailDialog";
import TaskList from "@/components/TaskList";
import TaskListPagination from "@/components/TaskListPagination";
import TrashView from "@/components/TrashView";
import WorkspaceToolbar from "@/components/WorkspaceToolbar";
import { useAuth } from "@/contexts/AuthContext";
import { useAnalyticsMetrics } from "@/hooks/useAnalyticsMetrics";
import {
  isTaskDueSoon,
  isTaskOverdue,
  useDeadlineReminders,
} from "@/hooks/useDeadlineReminders";
import { usePomodoroTimer } from "@/hooks/usePomodoroTimer";
import { PriorityConfig, visibleTaskLimit } from "@/lib/data";
import { exportTasksToCSV, exportTasksToJSON } from "@/lib/exportTasks";
import {
  createTaskRecord,
  deleteTaskRecord,
  emptyTrashBatch,
  loadUserPreferences,
  logPomodoroFocusRecord,
  moveTaskBoardColumn,
  reorderTasksBatch,
  rescheduleTaskDueAt,
  restoreTaskRecord,
  saveUserPreferences,
  softDeleteTaskRecord,
  subscribeUserTasks,
  toggleTaskStatusRecord,
  updateTaskDetailsRecord,
} from "@/lib/taskService";

function getInitialTheme() {
  try {
    return localStorage.getItem("todox-theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function getDateBoundary(dateQuery) {
  const now = new Date();
  switch (dateQuery) {
    case "today":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week": {
      const mondayDate =
        now.getDate() - (now.getDay() - 1) - (now.getDay() === 0 ? 7 : 0);
      return new Date(now.getFullYear(), now.getMonth(), mondayDate);
    }
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "all":
    default:
      return null;
  }
}

function formatPomodoroClock(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const HomePage = () => {
  const { user, authReady, signingIn, signInWithGoogle, signOutUser } =
    useAuth();

  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [fatalError, setFatalError] = useState(null);

  const [theme, setTheme] = useState(getInitialTheme);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const [workspaceMode, setWorkspaceMode] = useState("list");
  const [activeNavView, setActiveNavView] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [dateQuery, setDateQuery] = useState("all");
  const [sortBy, setSortBy] = useState("manual");
  const [page, setPage] = useState(1);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [detailTaskId, setDetailTaskId] = useState(null);

  const addTaskInputRef = useRef(null);
  const searchInputRef = useRef(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("todox-theme", theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      return;
    }

    let cancelled = false;
    loadUserPreferences(user.uid)
      .then((prefs) => {
        if (cancelled || !prefs) return;
        setTheme(prefs.theme);
        setNotificationsEnabled(prefs.notificationsEnabled);
      })
      .catch((err) => {
        console.error("Load preferences failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user?.uid]);

  useEffect(() => {
    if (!authReady || !user?.uid) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingTasks(true);
    const unsubscribe = subscribeUserTasks(
      user.uid,
      (loadedTasks) => {
        setTasks(loadedTasks);
        setLoadingTasks(false);
      },
      (err) => {
        setLoadingTasks(false);
        setFatalError(err);
      }
    );

    return () => unsubscribe();
  }, [authReady, user?.uid]);

  const activeWorkspaceTasks = useMemo(
    () => tasks.filter((t) => !t.deletedAt),
    [tasks]
  );

  const trashedTasks = useMemo(
    () =>
      tasks
        .filter((t) => Boolean(t.deletedAt))
        .sort(
          (a, b) =>
            new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
        ),
    [tasks]
  );

  const { overdueTasks, dueSoonTasks, nowMs } = useDeadlineReminders(
    activeWorkspaceTasks,
    notificationsEnabled
  );

  const analyticsMetrics = useAnalyticsMetrics(activeWorkspaceTasks, nowMs);

  const pomodoro = usePomodoroTimer({
    onFocusComplete: async (taskId, minutes) => {
      const target = activeWorkspaceTasks.find((t) => t._id === taskId);
      if (!target || !user?.uid) {
        toast.success("Hoàn thành phiên tập trung Pomodoro!");
        return;
      }
      try {
        await logPomodoroFocusRecord(user.uid, target, minutes);
        toast.success(`Đã ghi nhận ${minutes} phút tập trung cho "${target.title}".`);
      } catch (err) {
        console.error("Log Pomodoro failed:", err);
        toast.error("Không thể lưu thời gian Pomodoro.");
      }
    },
  });

  const handleToggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (user?.uid) {
      saveUserPreferences(user.uid, {
        theme: nextTheme,
        notificationsEnabled,
      }).catch((err) => console.error("Save theme pref failed:", err));
    }
  };

  const handleToggleNotifications = async () => {
    const nextValue = !notificationsEnabled;
    if (nextValue && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          toast.info(
            "Trình duyệt chưa cấp quyền thông báo. Nhắc hẹn vẫn hiển thị trong ứng dụng."
          );
        }
      } else if (Notification.permission === "denied") {
        toast.info(
          "Quyền thông báo trình duyệt đang bị tắt; nhắc hẹn sẽ hiển thị trong ứng dụng."
        );
      }
    }

    setNotificationsEnabled(nextValue);
    toast.success(
      nextValue ? "Đã bật nhắc nhở hạn chót." : "Đã tắt nhắc nhở hạn chót."
    );
    if (user?.uid) {
      saveUserPreferences(user.uid, {
        theme,
        notificationsEnabled: nextValue,
      }).catch((err) => console.error("Save notification pref failed:", err));
    }
  };

  useEffect(() => {
    if (!user) return;

    const handleKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setWorkspaceMode("list");
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === "Escape") {
        if (shortcutsOpen) setShortcutsOpen(false);
        if (detailTaskId) setDetailTaskId(null);
        return;
      }

      if (isTyping) return;

      if (event.key === "/") {
        event.preventDefault();
        setWorkspaceMode("list");
        searchInputRef.current?.focus();
      } else if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        if (workspaceMode === "analytics" || workspaceMode === "trash") {
          setWorkspaceMode("list");
        }
        addTaskInputRef.current?.focus();
      } else if (event.key === "1") {
        setWorkspaceMode("list");
        setFilter("all");
        setPage(1);
      } else if (event.key === "2") {
        setWorkspaceMode("list");
        setFilter("active");
        setPage(1);
      } else if (event.key === "3") {
        setWorkspaceMode("list");
        setFilter("completed");
        setPage(1);
      } else if (event.key.toLowerCase() === "p") {
        event.preventDefault();
        pomodoro.setIsOpen((prev) => !prev);
      } else if (event.key.toLowerCase() === "t") {
        event.preventDefault();
        const nextTheme = theme === "dark" ? "light" : "dark";
        setTheme(nextTheme);
        if (user?.uid) {
          saveUserPreferences(user.uid, {
            theme: nextTheme,
            notificationsEnabled,
          }).catch(() => {});
        }
      } else if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    user,
    shortcutsOpen,
    detailTaskId,
    theme,
    notificationsEnabled,
    workspaceMode,
    pomodoro,
  ]);

  const availableTags = useMemo(() => {
    const tagSet = new Set();
    for (const t of activeWorkspaceTasks) {
      for (const tag of t.tags || []) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [activeWorkspaceTasks]);

  const activeTasksList = useMemo(
    () => activeWorkspaceTasks.filter((t) => t.status === "active"),
    [activeWorkspaceTasks]
  );

  const activeCount = activeTasksList.length;

  const completeCount = useMemo(
    () => activeWorkspaceTasks.filter((t) => t.status === "completed").length,
    [activeWorkspaceTasks]
  );

  const filteredAndSortedTasks = useMemo(() => {
    const dateStart = getDateBoundary(dateQuery);
    const queryLower = searchQuery.trim().toLowerCase();

    const filtered = activeWorkspaceTasks.filter((task) => {
      if (activeNavView === "overdue" && !isTaskOverdue(task, nowMs)) {
        return false;
      }
      if (activeNavView === "upcoming") {
        const isFutureActive =
          task.status === "active" &&
          task.dueAt &&
          new Date(task.dueAt).getTime() >= nowMs;
        if (!isFutureActive && !isTaskDueSoon(task, nowMs)) {
          return false;
        }
      }

      if (filter === "active" && task.status !== "active") return false;
      if (filter === "completed" && task.status !== "completed") return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }
      if (tagFilter !== "all" && !(task.tags || []).includes(tagFilter)) {
        return false;
      }
      if (dateStart && new Date(task.createdAt) < dateStart) {
        return false;
      }
      if (queryLower) {
        const inTitle = task.title.toLowerCase().includes(queryLower);
        const inNotes = (task.notes || "").toLowerCase().includes(queryLower);
        const inTags = (task.tags || []).some((tg) =>
          tg.toLowerCase().includes(queryLower.replace(/^#/, ""))
        );
        if (!inTitle && !inNotes && !inTags) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === "dueAt") {
        if (!a.dueAt && !b.dueAt) return a.order - b.order;
        if (!a.dueAt) return 1;
        if (!b.dueAt) return -1;
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
      }
      if (sortBy === "priority") {
        const weightDiff =
          (PriorityConfig[b.priority]?.weight || 0) -
          (PriorityConfig[a.priority]?.weight || 0);
        if (weightDiff !== 0) return weightDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (a.order !== b.order) return a.order - b.order;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return sorted;
  }, [
    activeWorkspaceTasks,
    activeNavView,
    filter,
    priorityFilter,
    tagFilter,
    dateQuery,
    searchQuery,
    sortBy,
    nowMs,
  ]);

  const hasActiveFilters =
    activeNavView !== "all" ||
    searchQuery.trim() !== "" ||
    filter !== "all" ||
    priorityFilter !== "all" ||
    tagFilter !== "all" ||
    dateQuery !== "all";

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedTasks.length / visibleTaskLimit)
  );
  const safePage = Math.min(page, totalPages);
  const visibleTasks = filteredAndSortedTasks.slice(
    (safePage - 1) * visibleTaskLimit,
    safePage * visibleTaskLimit
  );

  const detailTask = useMemo(
    () => tasks.find((t) => t._id === detailTaskId) || null,
    [tasks, detailTaskId]
  );

  const handleSelectNavView = (view) => {
    setActiveNavView(view);
    if (workspaceMode !== "list") {
      setWorkspaceMode("list");
    }
    if (view === "today") {
      setDateQuery("today");
      setFilter("all");
    } else if (view === "upcoming" || view === "overdue") {
      setDateQuery("all");
      setFilter("active");
    } else {
      setDateQuery("all");
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setActiveNavView("all");
    setSearchQuery("");
    setFilter("all");
    setPriorityFilter("all");
    setTagFilter("all");
    setDateQuery("all");
    setPage(1);
  };

  const handleCreateTask = async ({
    title,
    notes = "",
    priority,
    recurrence = "none",
    dueAt,
    tags,
    subtasks = [],
  }) => {
    if (!user?.uid) return;
    const minOrder =
      activeWorkspaceTasks.length > 0
        ? Math.min(...activeWorkspaceTasks.map((t) => t.order || 0))
        : 1;
    await createTaskRecord(user.uid, {
      title,
      notes,
      priority,
      recurrence,
      dueAt,
      tags,
      subtasks,
      boardColumn: "todo",
      order: minOrder - 1,
    });
    toast.success(`Đã thêm công việc "${title}"`);
  };

  const handleQuickCreateForDate = async (title, dueDate) => {
    if (!user?.uid) return;
    try {
      const minOrder =
        activeWorkspaceTasks.length > 0
          ? Math.min(...activeWorkspaceTasks.map((t) => t.order || 0))
          : 1;
      await createTaskRecord(user.uid, {
        title,
        priority: "medium",
        dueAt: dueDate,
        order: minOrder - 1,
      });
      toast.success(`Đã lên lịch "${title}"`);
    } catch (error) {
      console.error("Quick create failed:", error);
      toast.error("Không thể thêm công việc cho ngày này.");
    }
  };

  const handleToggleStatus = async (task) => {
    if (!user?.uid) return;
    try {
      const result = await toggleTaskStatusRecord(user.uid, task);
      if (result?.spawnedNextDue) {
        const nextLabel = result.spawnedNextDue.toLocaleDateString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
        });
        toast.success(
          `Đã hoàn thành "${task.title}" và tạo kỳ lặp tiếp theo (${nextLabel})`
        );
      } else {
        toast.success(
          task.status === "active"
            ? `Đã hoàn thành "${task.title}"`
            : `Đã mở lại "${task.title}"`
        );
      }
    } catch (error) {
      console.error("Toggle status failed:", error);
      toast.error("Không thể cập nhật trạng thái công việc.");
    }
  };

  const handleToggleSubtask = async (task, subtaskId) => {
    if (!user?.uid || !task) return;
    const nextSubtasks = (task.subtasks || []).map((s) =>
      s.id === subtaskId ? { ...s, done: !s.done } : s
    );
    try {
      await updateTaskDetailsRecord(user.uid, task._id, {
        title: task.title,
        priority: task.priority,
        dueAt: task.dueAt,
        tags: task.tags || [],
        notes: task.notes || "",
        subtasks: nextSubtasks,
        recurrence: task.recurrence || "none",
      });
    } catch (error) {
      console.error("Toggle subtask failed:", error);
      toast.error("Không thể cập nhật công việc con.");
    }
  };

  const handleUpdateDetails = async (taskId, details) => {
    if (!user?.uid) return;
    const existing = tasks.find((t) => t._id === taskId);
    if (existing) {
      const existingDue = existing.dueAt
        ? new Date(existing.dueAt).getTime()
        : null;
      const nextDue = details.dueAt ? new Date(details.dueAt).getTime() : null;
      const sameTags =
        JSON.stringify(existing.tags || []) ===
        JSON.stringify(details.tags || []);
      const sameSubtasks =
        JSON.stringify(existing.subtasks || []) ===
        JSON.stringify(details.subtasks || []);
      if (
        existing.title === details.title &&
        (existing.notes || "") === (details.notes || "") &&
        existing.priority === details.priority &&
        (existing.recurrence || "none") === (details.recurrence || "none") &&
        existingDue === nextDue &&
        sameTags &&
        sameSubtasks
      ) {
        return;
      }
    }
    await updateTaskDetailsRecord(user.uid, taskId, details);
    toast.success("Đã cập nhật công việc.");
  };

  const handleMoveBoardColumn = async (task, targetColumn) => {
    if (!user?.uid) return;
    try {
      const result = await moveTaskBoardColumn(user.uid, task, targetColumn);
      if (result?.spawnedNextDue) {
        const nextLabel = result.spawnedNextDue.toLocaleDateString("vi-VN", {
          day: "2-digit",
          month: "2-digit",
        });
        toast.success(
          `Đã hoàn thành "${task.title}" và tạo kỳ lặp tiếp theo (${nextLabel})`
        );
      }
    } catch (error) {
      console.error("Move column failed:", error);
      toast.error("Không thể chuyển cột Kanban.");
    }
  };

  const handleRescheduleDueAt = async (taskId, nextDueDate) => {
    if (!user?.uid) return;
    try {
      await rescheduleTaskDueAt(user.uid, taskId, nextDueDate);
      toast.success("Đã dời hạn chót công việc.");
    } catch (error) {
      console.error("Reschedule failed:", error);
      toast.error("Không thể cập nhật hạn chót.");
    }
  };

  const handleSoftDeleteTask = async (taskId) => {
    if (!user?.uid) return;
    try {
      await softDeleteTaskRecord(user.uid, taskId);
      if (pomodoro.attachedTaskId === taskId) {
        pomodoro.setAttachedTaskId(null);
      }
      toast("Đã chuyển công việc vào thùng rác", {
        duration: 6000,
        action: {
          label: "Hoàn tác",
          onClick: () => {
            restoreTaskRecord(user.uid, taskId)
              .then(() => toast.success("Đã khôi phục công việc."))
              .catch(() => toast.error("Không thể hoàn tác."));
          },
        },
      });
    } catch (error) {
      console.error("Soft delete task failed:", error);
      toast.error("Không thể chuyển công việc vào thùng rác.");
    }
  };

  const handleRestoreTask = async (taskId) => {
    if (!user?.uid) return;
    try {
      await restoreTaskRecord(user.uid, taskId);
      toast.success("Đã khôi phục công việc.");
    } catch (error) {
      console.error("Restore task failed:", error);
      toast.error("Không thể khôi phục công việc.");
    }
  };

  const handleDeletePermanent = async (taskId) => {
    if (!user?.uid) return;
    try {
      await deleteTaskRecord(user.uid, taskId);
      toast.success("Đã xóa vĩnh viễn công việc.");
    } catch (error) {
      console.error("Permanent delete failed:", error);
      toast.error("Không thể xóa vĩnh viễn.");
    }
  };

  const handleEmptyTrash = async (taskIds) => {
    if (!user?.uid || !taskIds?.length) return;
    try {
      await emptyTrashBatch(user.uid, taskIds);
      toast.success(`Đã dọn sạch ${taskIds.length} công việc trong thùng rác.`);
    } catch (error) {
      console.error("Empty trash failed:", error);
      toast.error("Không thể dọn sạch thùng rác.");
    }
  };

  const handleReorderTasks = async (sourceId, targetId) => {
    if (!user?.uid || sourceId === targetId) return;

    const orderedAll = [...activeWorkspaceTasks].sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const fromIndex = orderedAll.findIndex((t) => t._id === sourceId);
    const toIndex = orderedAll.findIndex((t) => t._id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...orderedAll];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const updates = [];
    const updatedMap = new Map();
    reordered.forEach((item, idx) => {
      if (item.order !== idx) {
        updates.push({ id: item._id, order: idx });
        updatedMap.set(item._id, { ...item, order: idx });
      }
    });

    if (updates.length === 0) return;

    setTasks((prev) =>
      prev.map((item) => updatedMap.get(item._id) || item)
    );
    try {
      await reorderTasksBatch(user.uid, updates);
    } catch (error) {
      console.error("Reorder batch failed:", error);
      toast.error("Không thể lưu thứ tự mới.");
    }
  };

  const handleMoveRelative = (taskId, delta) => {
    const idx = visibleTasks.findIndex((t) => t._id === taskId);
    if (idx === -1) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= visibleTasks.length) return;
    handleReorderTasks(taskId, visibleTasks[targetIdx]._id);
  };

  const handleExportCsv = () => {
    if (filteredAndSortedTasks.length === 0) return;
    exportTasksToCSV(filteredAndSortedTasks);
    toast.success(`Đã xuất ${filteredAndSortedTasks.length} công việc ra CSV.`);
  };

  const handleExportJson = () => {
    if (filteredAndSortedTasks.length === 0) return;
    exportTasksToJSON(filteredAndSortedTasks);
    toast.success(`Đã xuất ${filteredAndSortedTasks.length} công việc ra JSON.`);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <div className="h-6 w-28 rounded bg-secondary animate-pulse mx-auto" />
          <div className="h-24 rounded-xl border border-border bg-card animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthLanding
        onSignIn={signInWithGoogle}
        signingIn={signingIn}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header
        user={user}
        activeNavView={activeNavView}
        onSelectNavView={handleSelectNavView}
        onSignOut={() => {
          setTasks([]);
          signOutUser();
        }}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <WorkspaceToolbar
          workspaceMode={workspaceMode}
          onSelectWorkspaceMode={setWorkspaceMode}
          trashCount={trashedTasks.length}
          overdueCount={overdueTasks.length}
          dueSoonCount={dueSoonTasks.length}
          onJumpToDeadlineView={handleSelectNavView}
          pomodoroOpen={pomodoro.isOpen}
          pomodoroRunning={pomodoro.isRunning}
          pomodoroClock={formatPomodoroClock(pomodoro.secondsLeft)}
          onTogglePomodoro={() => pomodoro.setIsOpen((prev) => !prev)}
          notificationsEnabled={notificationsEnabled}
          onToggleNotifications={handleToggleNotifications}
          onExportCsv={handleExportCsv}
          onExportJson={handleExportJson}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          totalExportCount={filteredAndSortedTasks.length}
        />

        <PomodoroTimerBar
          isOpen={pomodoro.isOpen}
          onClose={() => pomodoro.setIsOpen(false)}
          mode={pomodoro.mode}
          onSelectMode={pomodoro.selectMode}
          isRunning={pomodoro.isRunning}
          secondsLeft={pomodoro.secondsLeft}
          onToggleRunning={pomodoro.toggleRunning}
          onReset={pomodoro.resetTimer}
          onFinishEarly={pomodoro.finishFocusEarly}
          attachedTaskId={pomodoro.attachedTaskId}
          onAttachTask={pomodoro.setAttachedTaskId}
          activeTasks={activeTasksList}
        />

        {(workspaceMode === "list" ||
          workspaceMode === "kanban" ||
          workspaceMode === "calendar") && (
          <AddTask
            onCreateTask={handleCreateTask}
            inputRef={addTaskInputRef}
            availableTags={availableTags}
          />
        )}

        {workspaceMode === "list" && (
          <>
            <StatsAndFilters
              activeTasksCount={activeCount}
              completedTasksCount={completeCount}
              overdueTasksCount={overdueTasks.length}
              searchQuery={searchQuery}
              setSearchQuery={(v) => {
                setSearchQuery(v);
                setPage(1);
              }}
              searchInputRef={searchInputRef}
              filter={filter}
              setFilter={(v) => {
                setFilter(v);
                setPage(1);
              }}
              priorityFilter={priorityFilter}
              setPriorityFilter={(v) => {
                setPriorityFilter(v);
                setPage(1);
              }}
              tagFilter={tagFilter}
              setTagFilter={(v) => {
                setTagFilter(v);
                setPage(1);
              }}
              availableTags={availableTags}
              dateQuery={dateQuery}
              setDateQuery={(v) => {
                setDateQuery(v);
                setActiveNavView(v === "today" ? "today" : "all");
                setPage(1);
              }}
              sortBy={sortBy}
              setSortBy={(v) => {
                setSortBy(v);
                setPage(1);
              }}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />

            <TaskList
              tasks={visibleTasks}
              nowMs={nowMs}
              loading={loadingTasks}
              filter={filter}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
              onFocusAddTask={() => addTaskInputRef.current?.focus()}
              canReorder={sortBy === "manual"}
              activePomodoroTaskId={
                pomodoro.isRunning ? pomodoro.attachedTaskId : null
              }
              onReorderTasks={handleReorderTasks}
              onMoveRelative={handleMoveRelative}
              onToggleStatus={handleToggleStatus}
              onToggleSubtask={handleToggleSubtask}
              onOpenDetail={(task) => setDetailTaskId(task._id)}
              onStartPomodoro={(taskId) => pomodoro.startForTask(taskId)}
              onDeleteTask={handleSoftDeleteTask}
              onTagClick={(tag) => {
                setTagFilter(tag);
                setPage(1);
              }}
            />

            <TaskListPagination
              handleNext={() => setPage((p) => Math.min(totalPages, p + 1))}
              handlePrev={() => setPage((p) => Math.max(1, p - 1))}
              handlePageChange={(newPage) => setPage(newPage)}
              page={safePage}
              totalPages={totalPages}
            />
          </>
        )}

        {workspaceMode === "kanban" && (
          <KanbanBoardView
            tasks={activeWorkspaceTasks}
            nowMs={nowMs}
            activePomodoroTaskId={
              pomodoro.isRunning ? pomodoro.attachedTaskId : null
            }
            onMoveColumn={handleMoveBoardColumn}
            onOpenDetail={(task) => setDetailTaskId(task._id)}
            onStartPomodoro={(taskId) => pomodoro.startForTask(taskId)}
            onDeleteTask={handleSoftDeleteTask}
          />
        )}

        {workspaceMode === "calendar" && (
          <CalendarView
            tasks={activeWorkspaceTasks}
            nowMs={nowMs}
            onOpenDetail={(task) => setDetailTaskId(task._id)}
            onRescheduleDueAt={handleRescheduleDueAt}
            onQuickCreateForDate={handleQuickCreateForDate}
          />
        )}

        {workspaceMode === "analytics" && (
          <AnalyticsView metrics={analyticsMetrics} />
        )}

        {workspaceMode === "trash" && (
          <TrashView
            trashedTasks={trashedTasks}
            onRestoreTask={handleRestoreTask}
            onDeletePermanent={handleDeletePermanent}
            onEmptyTrash={handleEmptyTrash}
          />
        )}

        <Footer
          activeTasksCount={activeCount}
          completedTasksCount={completeCount}
        />
      </main>

      <TaskDetailDialog
        task={detailTask}
        open={Boolean(detailTask)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDetailTaskId(null);
        }}
        onSaveDetails={handleUpdateDetails}
        onStartPomodoro={(taskId) => pomodoro.startForTask(taskId)}
        onMoveToTrash={handleSoftDeleteTask}
      />

      <KeyboardShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />
    </div>
  );
};

export default HomePage;
