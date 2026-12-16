import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import {
  MAX_NOTES_LENGTH,
  MAX_SUBTASK_LENGTH,
  MAX_SUBTASKS_COUNT,
  MAX_TAG_LENGTH,
  MAX_TAGS_COUNT,
  MAX_TITLE_LENGTH,
} from "@/lib/data";

const VALID_PRIORITIES = new Set(["high", "medium", "low"]);
const VALID_RECURRENCE = new Set(["none", "daily", "weekly", "monthly"]);
const VALID_COLUMNS = new Set(["todo", "in_progress", "done"]);

export function sanitizeTitle(raw) {
  return String(raw ?? "")
    .trim()
    .slice(0, MAX_TITLE_LENGTH);
}

export function sanitizeNotes(raw) {
  return String(raw ?? "").slice(0, MAX_NOTES_LENGTH);
}

export function sanitizePriority(raw) {
  return VALID_PRIORITIES.has(raw) ? raw : "medium";
}

export function sanitizeRecurrence(raw) {
  return VALID_RECURRENCE.has(raw) ? raw : "none";
}

export function sanitizeBoardColumn(raw, fallbackStatus = "active") {
  if (fallbackStatus === "completed") return "done";
  if (raw === "in_progress") return "in_progress";
  return VALID_COLUMNS.has(raw) && raw !== "done" ? raw : "todo";
}

export function sanitizeTags(tagsInput) {
  const list = Array.isArray(tagsInput)
    ? tagsInput
    : String(tagsInput ?? "")
        .split(",")
        .map((t) => t.trim());

  const unique = [];
  for (const rawTag of list) {
    const clean = String(rawTag ?? "")
      .replace(/^#/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH);
    if (clean && !unique.includes(clean)) {
      unique.push(clean);
      if (unique.length >= MAX_TAGS_COUNT) break;
    }
  }
  return unique;
}

export function sanitizeSubtasks(subtasksInput) {
  if (!Array.isArray(subtasksInput)) return [];
  const cleaned = [];
  for (const item of subtasksInput) {
    const title = String(item?.title ?? "")
      .trim()
      .slice(0, MAX_SUBTASK_LENGTH);
    if (!title) continue;
    const rawId = String(item?.id ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
    const id = rawId || crypto.randomUUID();
    cleaned.push({
      id: id.slice(0, 128),
      title,
      done: Boolean(item?.done),
    });
    if (cleaned.length >= MAX_SUBTASKS_COUNT) break;
  }
  return cleaned;
}

export function toDateValue(tsOrIso) {
  if (!tsOrIso) return null;
  if (typeof tsOrIso?.toDate === "function") return tsOrIso.toDate();
  const d = new Date(tsOrIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function computeNextDueDate(currentDueAt, recurrence) {
  const base = currentDueAt ? new Date(currentDueAt) : new Date();
  const next = new Date(base.getTime());
  if (recurrence === "daily") {
    next.setDate(next.getDate() + 1);
  } else if (recurrence === "weekly") {
    next.setDate(next.getDate() + 7);
  } else if (recurrence === "monthly") {
    next.setMonth(next.getMonth() + 1);
  } else {
    return null;
  }
  return next;
}

function normalizeTaskDoc(docSnap) {
  const data = docSnap.data();
  const status = data.status === "completed" ? "completed" : "active";
  return {
    _id: docSnap.id,
    ownerId: data.ownerId,
    title: data.title || "",
    notes: typeof data.notes === "string" ? data.notes : "",
    status,
    boardColumn: sanitizeBoardColumn(data.boardColumn, status),
    priority: sanitizePriority(data.priority),
    recurrence: sanitizeRecurrence(data.recurrence),
    tags: Array.isArray(data.tags) ? data.tags : [],
    subtasks: sanitizeSubtasks(data.subtasks),
    order: typeof data.order === "number" ? data.order : 0,
    dueAt: toDateValue(data.dueAt),
    completedAt: toDateValue(data.completedAt),
    deletedAt: toDateValue(data.deletedAt),
    focusMinutes: typeof data.focusMinutes === "number" ? data.focusMinutes : 0,
    pomodoroCount:
      typeof data.pomodoroCount === "number" ? data.pomodoroCount : 0,
    createdAt: toDateValue(data.createdAt) || new Date(),
    updatedAt: toDateValue(data.updatedAt) || new Date(),
  };
}

export function subscribeUserTasks(uid, onData, onError) {
  if (!uid) return () => {};
  const tasksPath = `users/${uid}/tasks`;
  const q = query(
    collection(db, tasksPath),
    where("ownerId", "==", uid),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map(normalizeTaskDoc);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, tasksPath);
    }
  );
}

export async function createTaskRecord(
  uid,
  {
    title,
    notes = "",
    priority = "medium",
    dueAt = null,
    tags = [],
    subtasks = [],
    recurrence = "none",
    boardColumn = "todo",
    order = 0,
  }
) {
  const cleanTitle = sanitizeTitle(title);
  if (!cleanTitle) {
    throw new Error("Nội dung công việc không được để trống.");
  }

  const taskId = crypto.randomUUID();
  const taskPath = `users/${uid}/tasks/${taskId}`;
  const dueDateObj = dueAt ? new Date(dueAt) : null;
  const validDueAt =
    dueDateObj && !Number.isNaN(dueDateObj.getTime())
      ? Timestamp.fromDate(dueDateObj)
      : null;

  const payload = {
    ownerId: uid,
    title: cleanTitle,
    notes: sanitizeNotes(notes),
    status: "active",
    boardColumn: boardColumn === "in_progress" ? "in_progress" : "todo",
    priority: sanitizePriority(priority),
    recurrence: sanitizeRecurrence(recurrence),
    tags: sanitizeTags(tags),
    subtasks: sanitizeSubtasks(subtasks),
    order: Number.isFinite(Number(order)) ? Number(order) : 0,
    dueAt: validDueAt,
    completedAt: null,
    deletedAt: null,
    focusMinutes: 0,
    pomodoroCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "users", uid, "tasks", taskId), payload);
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, taskPath);
  }
}

export async function toggleTaskStatusRecord(uid, task) {
  const taskPath = `users/${uid}/tasks/${task._id}`;
  const isCompleting = task.status === "active";

  if (!isCompleting) {
    try {
      await updateDoc(doc(db, "users", uid, "tasks", task._id), {
        status: "active",
        boardColumn: "todo",
        completedAt: null,
        updatedAt: serverTimestamp(),
      });
      return { spawnedNextDue: null };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, taskPath);
    }
  }

  const recurrence = sanitizeRecurrence(task.recurrence);
  if (recurrence === "none") {
    try {
      await updateDoc(doc(db, "users", uid, "tasks", task._id), {
        status: "completed",
        boardColumn: "done",
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { spawnedNextDue: null };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, taskPath);
    }
  }

  const nextDue = computeNextDueDate(task.dueAt, recurrence);
  const nextTaskId = crypto.randomUUID();
  const batch = writeBatch(db);

  batch.update(doc(db, "users", uid, "tasks", task._id), {
    status: "completed",
    boardColumn: "done",
    completedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, "users", uid, "tasks", nextTaskId), {
    ownerId: uid,
    title: sanitizeTitle(task.title),
    notes: sanitizeNotes(task.notes),
    status: "active",
    boardColumn: "todo",
    priority: sanitizePriority(task.priority),
    recurrence,
    tags: sanitizeTags(task.tags),
    subtasks: sanitizeSubtasks(task.subtasks).map((s) => ({
      ...s,
      done: false,
    })),
    order: typeof task.order === "number" ? task.order : 0,
    dueAt: nextDue ? Timestamp.fromDate(nextDue) : null,
    completedAt: null,
    deletedAt: null,
    focusMinutes: 0,
    pomodoroCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { spawnedNextDue: nextDue };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, taskPath);
  }
}

export async function moveTaskBoardColumn(uid, task, targetColumn) {
  if (!uid || !task) return { spawnedNextDue: null };
  if (targetColumn === "done") {
    if (task.status === "completed") return { spawnedNextDue: null };
    return toggleTaskStatusRecord(uid, task);
  }

  const safeCol = targetColumn === "in_progress" ? "in_progress" : "todo";
  const taskPath = `users/${uid}/tasks/${task._id}`;

  try {
    if (task.status === "completed") {
      await updateDoc(doc(db, "users", uid, "tasks", task._id), {
        status: "active",
        boardColumn: safeCol,
        completedAt: null,
        updatedAt: serverTimestamp(),
      });
    } else if (task.boardColumn !== safeCol) {
      await updateDoc(doc(db, "users", uid, "tasks", task._id), {
        boardColumn: safeCol,
        updatedAt: serverTimestamp(),
      });
    }
    return { spawnedNextDue: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function updateTaskDetailsRecord(
  uid,
  taskId,
  { title, priority, dueAt, tags, notes, subtasks, recurrence }
) {
  const cleanTitle = sanitizeTitle(title);
  if (!cleanTitle) {
    throw new Error("Nội dung công việc không được để trống.");
  }

  const dueDateObj = dueAt ? new Date(dueAt) : null;
  const validDueAt =
    dueDateObj && !Number.isNaN(dueDateObj.getTime())
      ? Timestamp.fromDate(dueDateObj)
      : null;

  const taskPath = `users/${uid}/tasks/${taskId}`;
  const payload = {
    title: cleanTitle,
    priority: sanitizePriority(priority),
    dueAt: validDueAt,
    tags: sanitizeTags(tags),
    notes: sanitizeNotes(notes),
    subtasks: sanitizeSubtasks(subtasks),
    recurrence: sanitizeRecurrence(recurrence),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, "users", uid, "tasks", taskId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function rescheduleTaskDueAt(uid, taskId, nextDueDate) {
  const taskPath = `users/${uid}/tasks/${taskId}`;
  const validDueAt =
    nextDueDate && !Number.isNaN(new Date(nextDueDate).getTime())
      ? Timestamp.fromDate(new Date(nextDueDate))
      : null;

  try {
    await updateDoc(doc(db, "users", uid, "tasks", taskId), {
      dueAt: validDueAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function reorderTasksBatch(uid, updates) {
  if (!uid || !Array.isArray(updates) || updates.length === 0) return;
  const tasksPath = `users/${uid}/tasks`;
  const batch = writeBatch(db);

  for (const item of updates) {
    const ref = doc(db, "users", uid, "tasks", item.id);
    batch.update(ref, {
      order: item.order,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, tasksPath);
  }
}

export async function softDeleteTaskRecord(uid, taskId) {
  const taskPath = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, "users", uid, "tasks", taskId), {
      deletedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function restoreTaskRecord(uid, taskId) {
  const taskPath = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, "users", uid, "tasks", taskId), {
      deletedAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function deleteTaskRecord(uid, taskId) {
  const taskPath = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "tasks", taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, taskPath);
  }
}

export async function emptyTrashBatch(uid, taskIds) {
  if (!uid || !Array.isArray(taskIds) || taskIds.length === 0) return;
  const tasksPath = `users/${uid}/tasks`;
  const batch = writeBatch(db);
  for (const id of taskIds) {
    batch.delete(doc(db, "users", uid, "tasks", id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, tasksPath);
  }
}

export async function logPomodoroFocusRecord(uid, task, addedMinutes) {
  if (!uid || !task) return;
  const taskPath = `users/${uid}/tasks/${task._id}`;
  const mins = Math.max(1, Math.round(Number(addedMinutes) || 25));
  const nextMinutes = Math.min(100000, (task.focusMinutes || 0) + mins);
  const nextCount = Math.min(100000, (task.pomodoroCount || 0) + 1);

  try {
    await updateDoc(doc(db, "users", uid, "tasks", task._id), {
      focusMinutes: nextMinutes,
      pomodoroCount: nextCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, taskPath);
  }
}

export async function loadUserPreferences(uid) {
  if (!uid) return null;
  const prefPath = `users/${uid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, "users", uid, "preferences", "settings"));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      theme: data.theme === "light" ? "light" : "dark",
      notificationsEnabled: Boolean(data.notificationsEnabled),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }
}

export async function saveUserPreferences(uid, { theme, notificationsEnabled }) {
  if (!uid) return;
  const prefPath = `users/${uid}/preferences/settings`;
  const payload = {
    ownerId: uid,
    theme: theme === "light" ? "light" : "dark",
    notificationsEnabled: Boolean(notificationsEnabled),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "users", uid, "preferences", "settings"), payload, {
      merge: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, prefPath);
  }
}
