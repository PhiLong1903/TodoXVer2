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
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/firebase";

export const MAX_FULLNAME_LENGTH = 120;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_STAFF_TITLE_LENGTH = 200;
export const MAX_STAFF_DESC_LENGTH = 1000;
export const MAX_STAFF_NOTE_LENGTH = 1000;

export const FREE_ACTIVE_TASK_LIMIT = 10;

export const VIP_PLANS = {
  monthly: {
    id: "monthly",
    label: "VIP Tháng",
    price: 49000,
    priceText: "49.000 ₫",
    periodText: "/tháng",
    summary: "Phù hợp để trải nghiệm đầy đủ tính năng nâng cao.",
  },
  yearly: {
    id: "yearly",
    label: "VIP Năm",
    price: 399000,
    priceText: "399.000 ₫",
    periodText: "/năm",
    summary: "Tiết kiệm hơn 32% cho người dùng làm việc dài hạn.",
  },
};

export const ROLE_LABELS = {
  admin: "Quản trị viên",
  user: "Nhân viên",
  vip: "Khách VIP",
  customer: "Khách thường",
};

export const STATUS_LABELS = {
  active: "Đang hoạt động",
  locked: "Đã bị khóa",
  disabled: "Đã bị khóa",
};

export function hasVipAccess(role) {
  return role === "vip" || role === "user" || role === "admin";
}

export function isAccountLocked(status) {
  return status === "locked" || status === "disabled";
}

export const STAFF_TASK_STATUS_LABELS = {
  pending: "Chờ xử lý",
  in_progress: "Đang thực hiện",
  completed: "Hoàn thành",
};

export function getRoleRedirectPath(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "user") return "/staff/dashboard";
  return "/";
}

export function sanitizeFullName(raw, fallbackEmail = "Người dùng") {
  const trimmed = String(raw ?? "")
    .trim()
    .slice(0, MAX_FULLNAME_LENGTH);
  if (trimmed) return trimmed;
  const localPart = String(fallbackEmail || "").split("@")[0];
  return (localPart || "Người dùng").slice(0, MAX_FULLNAME_LENGTH);
}

function toDateValue(tsOrIso) {
  if (!tsOrIso) return null;
  if (typeof tsOrIso?.toDate === "function") return tsOrIso.toDate();
  const d = new Date(tsOrIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeUserDoc(docSnap) {
  const data = docSnap.data();
  const role = ["admin", "user", "vip", "customer"].includes(data.role)
    ? data.role
    : "customer";
  const status = ["locked", "disabled"].includes(data.status)
    ? data.status
    : "active";
  const vipPlan =
    data.vipPlan === "monthly" || data.vipPlan === "yearly"
      ? data.vipPlan
      : null;
  return {
    uid: data.uid || docSnap.id,
    email: data.email || "",
    fullName: data.fullName || data.email || "Người dùng",
    role,
    status,
    vipPlan,
    vipApprovedAt: toDateValue(data.vipApprovedAt),
    createdAt: toDateValue(data.createdAt),
    updatedAt: toDateValue(data.updatedAt),
  };
}

function normalizeStaffTaskDoc(docSnap) {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    title: data.title || "",
    description: typeof data.description === "string" ? data.description : "",
    status: ["pending", "in_progress", "completed"].includes(data.status)
      ? data.status
      : "pending",
    priority: ["high", "medium", "low"].includes(data.priority)
      ? data.priority
      : "medium",
    assigneeId: data.assigneeId || "",
    assigneeName: data.assigneeName || "",
    createdBy: data.createdBy || "",
    dueAt: toDateValue(data.dueAt),
    staffNote: typeof data.staffNote === "string" ? data.staffNote : "",
    createdAt: toDateValue(data.createdAt) || new Date(),
    updatedAt: toDateValue(data.updatedAt) || new Date(),
  };
}

export async function fetchUserProfile(uid) {
  if (!uid) return null;
  const userPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    return normalizeUserDoc(snap);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function createUserProfileRecord({
  uid,
  email,
  fullName,
  role = "customer",
}) {
  const userPath = `users/${uid}`;
  const safeRole = role === "admin" ? "admin" : "customer";
  const cleanEmail = String(email || "")
    .trim()
    .slice(0, MAX_EMAIL_LENGTH);
  const cleanName = sanitizeFullName(fullName, cleanEmail);

  const payload = {
    uid,
    email: cleanEmail,
    fullName: cleanName,
    role: safeRole,
    status: "active",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "users", uid), payload);
    return {
      uid,
      email: cleanEmail,
      fullName: cleanName,
      role: safeRole,
      status: "active",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }
}

export function subscribeAllUsers(onData, onError) {
  const usersPath = "users";
  const q = query(collection(db, usersPath), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map(normalizeUserDoc)
        .sort((a, b) => {
          const at = a.createdAt ? a.createdAt.getTime() : 0;
          const bt = b.createdAt ? b.createdAt.getTime() : 0;
          return bt - at;
        });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, usersPath);
    }
  );
}

export async function updateUserByAdmin(
  targetUid,
  { role, status, fullName, vipPlan }
) {
  const userPath = `users/${targetUid}`;
  const updates = {
    updatedAt: serverTimestamp(),
  };
  if (["admin", "user", "vip", "customer"].includes(role)) {
    updates.role = role;
    if (role === "vip") {
      updates.vipPlan =
        vipPlan === "yearly" || vipPlan === "monthly" ? vipPlan : "monthly";
      updates.vipApprovedAt = serverTimestamp();
    } else if (role === "customer") {
      updates.vipPlan = null;
      updates.vipApprovedAt = null;
    }
  }
  if (["active", "locked", "disabled"].includes(status)) {
    updates.status = status;
  }
  if (typeof fullName === "string" && fullName.trim()) {
    updates.fullName = sanitizeFullName(fullName);
  }

  try {
    await updateDoc(doc(db, "users", targetUid), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function updateOwnProfileName(uid, fullName) {
  const cleanName = sanitizeFullName(fullName);
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      fullName: cleanName,
      updatedAt: serverTimestamp(),
    });
    return cleanName;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export function subscribeStaffTasks({ uid, isAdminView }, onData, onError) {
  if (!uid) return () => {};
  const path = "staffTasks";
  const q = isAdminView
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where("assigneeId", "==", uid), limit(200));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map(normalizeStaffTaskDoc)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createStaffTaskRecord(
  adminUid,
  { title, description = "", priority = "medium", assigneeId, assigneeName, dueAt }
) {
  const cleanTitle = String(title ?? "")
    .trim()
    .slice(0, MAX_STAFF_TITLE_LENGTH);
  if (!cleanTitle) {
    throw new Error("Tiêu đề công việc không được để trống.");
  }
  const itemId = crypto.randomUUID();
  const itemPath = `staffTasks/${itemId}`;
  const dueObj = dueAt ? new Date(dueAt) : null;
  const validDue =
    dueObj && !Number.isNaN(dueObj.getTime())
      ? Timestamp.fromDate(dueObj)
      : null;

  const payload = {
    title: cleanTitle,
    description: String(description ?? "")
      .trim()
      .slice(0, MAX_STAFF_DESC_LENGTH),
    status: "pending",
    priority: ["high", "medium", "low"].includes(priority)
      ? priority
      : "medium",
    assigneeId,
    assigneeName: sanitizeFullName(assigneeName),
    createdBy: adminUid,
    dueAt: validDue,
    staffNote: "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "staffTasks", itemId), payload);
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, itemPath);
  }
}

export async function updateStaffTaskAdminRecord(
  itemId,
  { title, description, status, priority, assigneeId, assigneeName, dueAt, staffNote }
) {
  const itemPath = `staffTasks/${itemId}`;
  const updates = {
    updatedAt: serverTimestamp(),
  };
  if (typeof title === "string") {
    updates.title = title.trim().slice(0, MAX_STAFF_TITLE_LENGTH);
  }
  if (typeof description === "string") {
    updates.description = description.trim().slice(0, MAX_STAFF_DESC_LENGTH);
  }
  if (["pending", "in_progress", "completed"].includes(status)) {
    updates.status = status;
  }
  if (["high", "medium", "low"].includes(priority)) {
    updates.priority = priority;
  }
  if (typeof assigneeId === "string" && assigneeId) {
    updates.assigneeId = assigneeId;
  }
  if (typeof assigneeName === "string" && assigneeName.trim()) {
    updates.assigneeName = sanitizeFullName(assigneeName);
  }
  if (dueAt !== undefined) {
    const dueObj = dueAt ? new Date(dueAt) : null;
    updates.dueAt =
      dueObj && !Number.isNaN(dueObj.getTime())
        ? Timestamp.fromDate(dueObj)
        : null;
  }
  if (typeof staffNote === "string") {
    updates.staffNote = staffNote.slice(0, MAX_STAFF_NOTE_LENGTH);
  }

  try {
    await updateDoc(doc(db, "staffTasks", itemId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, itemPath);
  }
}

export async function updateStaffTaskProgressRecord(
  itemId,
  { status, staffNote }
) {
  const itemPath = `staffTasks/${itemId}`;
  const updates = {
    updatedAt: serverTimestamp(),
  };
  if (["pending", "in_progress", "completed"].includes(status)) {
    updates.status = status;
  }
  if (typeof staffNote === "string") {
    updates.staffNote = staffNote.slice(0, MAX_STAFF_NOTE_LENGTH);
  }

  try {
    await updateDoc(doc(db, "staffTasks", itemId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, itemPath);
  }
}

export async function deleteStaffTaskRecord(itemId) {
  const itemPath = `staffTasks/${itemId}`;
  try {
    await deleteDoc(doc(db, "staffTasks", itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, itemPath);
  }
}
