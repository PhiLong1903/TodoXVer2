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
import { sanitizeFullName, VIP_PLANS } from "@/lib/userService";

export const MAX_UPGRADE_REASON_LENGTH = 600;
export const MAX_REVIEW_NOTE_LENGTH = 600;

export const UPGRADE_STATUS_LABELS = {
  pending: "Chờ Staff duyệt",
  recommended: "Đề xuất duyệt",
  approved: "Đã duyệt VIP",
  rejected: "Từ chối",
};

function toDateValue(tsOrIso) {
  if (!tsOrIso) return null;
  if (typeof tsOrIso?.toDate === "function") return tsOrIso.toDate();
  const d = new Date(tsOrIso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeUpgradeRequest(docSnap) {
  const data = docSnap.data();
  const plan = data.plan === "yearly" ? "yearly" : "monthly";
  const status = ["pending", "recommended", "approved", "rejected"].includes(
    data.status
  )
    ? data.status
    : "pending";
  return {
    id: docSnap.id,
    userId: data.userId || "",
    userName: data.userName || "Người dùng",
    plan,
    price: typeof data.price === "number" ? data.price : VIP_PLANS[plan].price,
    reason: typeof data.reason === "string" ? data.reason : "",
    status,
    reviewNote: typeof data.reviewNote === "string" ? data.reviewNote : "",
    reviewedBy: data.reviewedBy || null,
    approvedBy: data.approvedBy || null,
    createdAt: toDateValue(data.createdAt) || new Date(),
    updatedAt: toDateValue(data.updatedAt) || new Date(),
  };
}

export async function submitUpgradeRequest({
  userId,
  userName,
  plan = "monthly",
  reason = "",
}) {
  const safePlan = plan === "yearly" ? "yearly" : "monthly";
  const requestId = crypto.randomUUID();
  const reqPath = `upgradeRequests/${requestId}`;
  const payload = {
    userId,
    userName: sanitizeFullName(userName),
    plan: safePlan,
    price: VIP_PLANS[safePlan].price,
    reason: String(reason ?? "")
      .trim()
      .slice(0, MAX_UPGRADE_REASON_LENGTH),
    status: "pending",
    reviewNote: "",
    reviewedBy: null,
    approvedBy: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "upgradeRequests", requestId), payload);
    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, reqPath);
  }
}

export async function fetchMyUpgradeRequests(uid) {
  if (!uid) return [];
  const path = "upgradeRequests";
  try {
    const q = query(
      collection(db, path),
      where("userId", "==", uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(normalizeUpgradeRequest)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeMyUpgradeRequests(uid, onData, onError) {
  if (!uid) return () => {};
  const path = "upgradeRequests";
  const q = query(
    collection(db, path),
    where("userId", "==", uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map(normalizeUpgradeRequest)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllUpgradeRequests(onData, onError) {
  const path = "upgradeRequests";
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const priority = { pending: 0, recommended: 1, rejected: 2, approved: 3 };
      const list = snap.docs
        .map(normalizeUpgradeRequest)
        .sort((a, b) => {
          const pa = priority[a.status] ?? 9;
          const pb = priority[b.status] ?? 9;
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

export async function reviewUpgradeRequestByStaff(
  requestId,
  { status, reviewNote = "", reviewerUid }
) {
  const safeStatus = status === "rejected" ? "rejected" : "recommended";
  const path = `upgradeRequests/${requestId}`;
  try {
    await updateDoc(doc(db, "upgradeRequests", requestId), {
      status: safeStatus,
      reviewNote: String(reviewNote ?? "")
        .trim()
        .slice(0, MAX_REVIEW_NOTE_LENGTH),
      reviewedBy: reviewerUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveUpgradeRequestByAdmin({
  request,
  adminUid,
  reviewNote = "",
}) {
  const reqPath = `upgradeRequests/${request.id}`;
  const batch = writeBatch(db);

  batch.update(doc(db, "upgradeRequests", request.id), {
    status: "approved",
    reviewNote: String(reviewNote || request.reviewNote || "Đã phê duyệt nâng cấp VIP.")
      .trim()
      .slice(0, MAX_REVIEW_NOTE_LENGTH),
    reviewedBy: request.reviewedBy || adminUid,
    approvedBy: adminUid,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, "users", request.userId), {
    role: "vip",
    vipPlan: request.plan === "yearly" ? "yearly" : "monthly",
    vipApprovedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reqPath);
  }
}

export async function rejectUpgradeRequestByAdmin({
  request,
  adminUid,
  reviewNote = "",
}) {
  const path = `upgradeRequests/${request.id}`;
  try {
    await updateDoc(doc(db, "upgradeRequests", request.id), {
      status: "rejected",
      reviewNote: String(reviewNote || "Yêu cầu chưa đủ điều kiện phê duyệt.")
        .trim()
        .slice(0, MAX_REVIEW_NOTE_LENGTH),
      reviewedBy: request.reviewedBy || adminUid,
      approvedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUpgradeRequest(requestId) {
  const path = `upgradeRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, "upgradeRequests", requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
