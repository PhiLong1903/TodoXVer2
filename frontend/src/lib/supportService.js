import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/firebase";
import { sanitizeFullName } from "@/lib/userService";

export const MAX_TICKET_SUBJECT_LENGTH = 160;
export const MAX_TICKET_MESSAGE_LENGTH = 2000;
export const MAX_TICKET_REPLY_LENGTH = 2000;

export const TICKET_STATUS_LABELS = {
  open: "Mới gửi",
  in_progress: "Đang xử lý",
  resolved: "Đã giải quyết",
  closed: "Đã đóng",
};

export const TICKET_CATEGORY_LABELS = {
  vip: "Đặc quyền VIP",
  bug: "Báo lỗi",
  feature: "Đề xuất tính năng",
  account: "Tài khoản",
  other: "Khác",
};

export const TICKET_PRIORITY_LABELS = {
  high: "Cao",
  medium: "Trung bình",
  low: "Thấp",
};

function toDateValue(tsOrIso) {
  if (!tsOrIso) return null;
  if (typeof tsOrIso?.toDate === "function") return tsOrIso.toDate();
  const d = new Date(tsOrIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeTicket(docSnap) {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    userId: data.userId || "",
    userName: data.userName || "Người dùng",
    userRole: ["customer", "vip", "user", "admin"].includes(data.userRole)
      ? data.userRole
      : "customer",
    subject: data.subject || "",
    category: ["bug", "feature", "account", "vip", "other"].includes(
      data.category
    )
      ? data.category
      : "other",
    message: data.message || "",
    priority: ["high", "medium", "low"].includes(data.priority)
      ? data.priority
      : "medium",
    status: ["open", "in_progress", "resolved", "closed"].includes(data.status)
      ? data.status
      : "open",
    staffReply: typeof data.staffReply === "string" ? data.staffReply : "",
    handledBy: data.handledBy || null,
    createdAt: toDateValue(data.createdAt) || new Date(),
    updatedAt: toDateValue(data.updatedAt) || new Date(),
  };
}

export async function createSupportTicket({
  userId,
  userName,
  userRole = "customer",
  subject,
  category = "other",
  message,
  priority = "medium",
}) {
  const cleanSubject = String(subject ?? "")
    .trim()
    .slice(0, MAX_TICKET_SUBJECT_LENGTH);
  const cleanMessage = String(message ?? "")
    .trim()
    .slice(0, MAX_TICKET_MESSAGE_LENGTH);

  if (!cleanSubject) throw new Error("Vui lòng nhập tiêu đề yêu cầu hỗ trợ.");
  if (!cleanMessage) throw new Error("Vui lòng mô tả chi tiết vấn đề cần hỗ trợ.");

  const ticketId = crypto.randomUUID();
  const path = `supportTickets/${ticketId}`;
  const safeRole = ["customer", "vip", "user", "admin"].includes(userRole)
    ? userRole
    : "customer";
  const safePriority =
    safeRole === "vip"
      ? "high"
      : ["high", "medium", "low"].includes(priority)
        ? priority
        : "medium";

  const payload = {
    userId,
    userName: sanitizeFullName(userName),
    userRole: safeRole,
    subject: cleanSubject,
    category: ["bug", "feature", "account", "vip", "other"].includes(category)
      ? category
      : "other",
    message: cleanMessage,
    priority: safePriority,
    status: "open",
    staffReply: "",
    handledBy: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "supportTickets", ticketId), payload);
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeMySupportTickets(uid, onData, onError) {
  if (!uid) return () => {};
  const path = "supportTickets";
  const q = query(
    collection(db, path),
    where("userId", "==", uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map(normalizeTicket)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllSupportTickets(onData, onError) {
  const path = "supportTickets";
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const statusWeight = { open: 0, in_progress: 1, resolved: 2, closed: 3 };
      const priorityWeight = { high: 0, medium: 1, low: 2 };
      const list = snap.docs
        .map(normalizeTicket)
        .sort((a, b) => {
          const sa = statusWeight[a.status] ?? 9;
          const sb = statusWeight[b.status] ?? 9;
          if (sa !== sb) return sa - sb;
          const avip = a.userRole === "vip" ? 0 : 1;
          const bvip = b.userRole === "vip" ? 0 : 1;
          if (avip !== bvip) return avip - bvip;
          const pa = priorityWeight[a.priority] ?? 9;
          const pb = priorityWeight[b.priority] ?? 9;
          if (pa !== pb) return pa - pb;
          return b.createdAt.getTime() - a.createdAt.getTime();
        });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function replySupportTicket(
  ticketId,
  { status, priority, staffReply, handlerUid }
) {
  const path = `supportTickets/${ticketId}`;
  const updates = {
    handledBy: handlerUid,
    updatedAt: serverTimestamp(),
  };
  if (["open", "in_progress", "resolved", "closed"].includes(status)) {
    updates.status = status;
  }
  if (["high", "medium", "low"].includes(priority)) {
    updates.priority = priority;
  }
  if (typeof staffReply === "string") {
    updates.staffReply = staffReply.trim().slice(0, MAX_TICKET_REPLY_LENGTH);
  }
  try {
    await updateDoc(doc(db, "supportTickets", ticketId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function closeOwnSupportTicket(ticketId) {
  const path = `supportTickets/${ticketId}`;
  try {
    await updateDoc(doc(db, "supportTickets", ticketId), {
      status: "closed",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSupportTicket(ticketId) {
  const path = `supportTickets/${ticketId}`;
  try {
    await deleteDoc(doc(db, "supportTickets", ticketId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
