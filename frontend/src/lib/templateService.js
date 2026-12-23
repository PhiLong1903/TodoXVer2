import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/firebase";

export const MAX_TEMPLATE_TITLE_LENGTH = 160;
export const MAX_TEMPLATE_DESC_LENGTH = 1000;
export const MAX_TEMPLATE_CATEGORY_LENGTH = 60;
export const MAX_TEMPLATE_TASKS_COUNT = 10;
export const MAX_TEMPLATE_TASK_TITLE_LENGTH = 200;
export const MAX_TEMPLATE_TASK_NOTES_LENGTH = 500;

export const TEMPLATE_CATEGORIES = [
  "Công việc",
  "Học tập",
  "Cá nhân",
  "Dự án",
  "Sức khỏe",
  "Tài chính",
];

function toDateValue(tsOrIso) {
  if (!tsOrIso) return null;
  if (typeof tsOrIso?.toDate === "function") return tsOrIso.toDate();
  const d = new Date(tsOrIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function sanitizeTags(rawTags) {
  const list = Array.isArray(rawTags)
    ? rawTags
    : String(rawTags ?? "")
        .split(",")
        .map((t) => t.trim());
  const out = [];
  for (const raw of list) {
    const clean = String(raw ?? "")
      .replace(/^#/, "")
      .trim()
      .slice(0, 24);
    if (clean && !out.includes(clean)) {
      out.push(clean);
      if (out.length >= 5) break;
    }
  }
  return out;
}

export function sanitizeTemplateTasks(tasksInput) {
  if (!Array.isArray(tasksInput)) return [];
  const cleaned = [];
  for (const item of tasksInput) {
    const title = String(item?.title ?? "")
      .trim()
      .slice(0, MAX_TEMPLATE_TASK_TITLE_LENGTH);
    if (!title) continue;
    cleaned.push({
      title,
      priority: ["high", "medium", "low"].includes(item?.priority)
        ? item.priority
        : "medium",
      tags: sanitizeTags(item?.tags),
      notes: String(item?.notes ?? "")
        .trim()
        .slice(0, MAX_TEMPLATE_TASK_NOTES_LENGTH),
    });
    if (cleaned.length >= MAX_TEMPLATE_TASKS_COUNT) break;
  }
  return cleaned;
}

function normalizeTemplate(docSnap) {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title || "",
    description: typeof data.description === "string" ? data.description : "",
    category: data.category || "Công việc",
    accessLevel: data.accessLevel === "vip" ? "vip" : "free",
    isPublished: Boolean(data.isPublished),
    tasks: sanitizeTemplateTasks(data.tasks),
    createdBy: data.createdBy || "",
    createdAt: toDateValue(data.createdAt) || new Date(),
    updatedAt: toDateValue(data.updatedAt) || new Date(),
  };
}

export async function fetchPublishedTemplates() {
  const path = "taskTemplates";
  try {
    const q = query(
      collection(db, path),
      where("isPublished", "==", true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(normalizeTemplate)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAllTemplates(onData, onError) {
  const path = "taskTemplates";
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map(normalizeTemplate)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createTemplateRecord(
  creatorUid,
  { title, description = "", category = "Công việc", accessLevel = "free", isPublished = true, tasks = [] }
) {
  const cleanTitle = String(title ?? "")
    .trim()
    .slice(0, MAX_TEMPLATE_TITLE_LENGTH);
  if (!cleanTitle) throw new Error("Vui lòng nhập tên bộ mẫu công việc.");
  const cleanTasks = sanitizeTemplateTasks(tasks);
  if (cleanTasks.length === 0) {
    throw new Error("Bộ mẫu cần có ít nhất 1 công việc mẫu.");
  }

  const templateId = crypto.randomUUID();
  const path = `taskTemplates/${templateId}`;
  const payload = {
    title: cleanTitle,
    description: String(description ?? "")
      .trim()
      .slice(0, MAX_TEMPLATE_DESC_LENGTH),
    category: String(category || "Công việc")
      .trim()
      .slice(0, MAX_TEMPLATE_CATEGORY_LENGTH),
    accessLevel: accessLevel === "vip" ? "vip" : "free",
    isPublished: Boolean(isPublished),
    tasks: cleanTasks,
    createdBy: creatorUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "taskTemplates", templateId), payload);
    return templateId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTemplateRecord(
  templateId,
  { title, description, category, accessLevel, isPublished, tasks }
) {
  const cleanTitle = String(title ?? "")
    .trim()
    .slice(0, MAX_TEMPLATE_TITLE_LENGTH);
  if (!cleanTitle) throw new Error("Vui lòng nhập tên bộ mẫu công việc.");
  const cleanTasks = sanitizeTemplateTasks(tasks);
  if (cleanTasks.length === 0) {
    throw new Error("Bộ mẫu cần có ít nhất 1 công việc mẫu.");
  }

  const path = `taskTemplates/${templateId}`;
  try {
    await updateDoc(doc(db, "taskTemplates", templateId), {
      title: cleanTitle,
      description: String(description ?? "")
        .trim()
        .slice(0, MAX_TEMPLATE_DESC_LENGTH),
      category: String(category || "Công việc")
        .trim()
        .slice(0, MAX_TEMPLATE_CATEGORY_LENGTH),
      accessLevel: accessLevel === "vip" ? "vip" : "free",
      isPublished: Boolean(isPublished),
      tasks: cleanTasks,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTemplateRecord(templateId) {
  const path = `taskTemplates/${templateId}`;
  try {
    await deleteDoc(doc(db, "taskTemplates", templateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function countUserActiveTasks(uid) {
  if (!uid) return 0;
  const path = `users/${uid}/tasks`;
  try {
    const q = query(
      collection(db, path),
      where("ownerId", "==", uid),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.filter((d) => {
      const data = d.data();
      return !data.deletedAt && data.status !== "completed";
    }).length;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function applyTemplateToUserTasks(uid, template) {
  if (!uid || !template || !Array.isArray(template.tasks)) return 0;
  const tasksPath = `users/${uid}/tasks`;
  const batch = writeBatch(db);
  const nowOrder = Date.now();

  template.tasks.forEach((item, index) => {
    const taskId = crypto.randomUUID();
    const ref = doc(db, "users", uid, "tasks", taskId);
    batch.set(ref, {
      ownerId: uid,
      title: String(item.title || "Công việc mẫu").slice(0, 200),
      notes: String(item.notes || "").slice(0, 2000),
      status: "active",
      boardColumn: "todo",
      priority: ["high", "medium", "low"].includes(item.priority)
        ? item.priority
        : "medium",
      recurrence: "none",
      tags: sanitizeTags(item.tags),
      subtasks: [],
      order: nowOrder + index,
      dueAt: null,
      completedAt: null,
      deletedAt: null,
      focusMinutes: 0,
      pomodoroCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
    return template.tasks.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, tasksPath);
  }
}
