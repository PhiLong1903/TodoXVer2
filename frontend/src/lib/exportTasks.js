import { PriorityConfig, RecurrenceConfig } from "@/lib/data";

function formatDateIso(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTasksToCSV(tasks) {
  const headers = [
    "Tiêu đề",
    "Ghi chú",
    "Trạng thái",
    "Cột Kanban",
    "Độ ưu tiên",
    "Lặp lại",
    "Công việc con",
    "Hạn chót",
    "Thẻ",
    "Phút tập trung",
    "Số phiên Pomodoro",
    "Ngày tạo",
    "Hoàn thành lúc",
  ];

  const rows = tasks.map((t) => {
    const subtasks = t.subtasks || [];
    const doneSub = subtasks.filter((s) => s.done).length;
    const subSummary =
      subtasks.length > 0 ? `${doneSub}/${subtasks.length}` : "";
    return [
      t.title,
      t.notes || "",
      t.status === "completed" ? "Đã xong" : "Đang làm",
      t.boardColumn || (t.status === "completed" ? "done" : "todo"),
      PriorityConfig[t.priority]?.label || "Trung bình",
      RecurrenceConfig[t.recurrence]?.label || "Không lặp",
      subSummary,
      formatDateIso(t.dueAt),
      (t.tags || []).join("; "),
      t.focusMinutes || 0,
      t.pomodoroCount || 0,
      formatDateIso(t.createdAt),
      formatDateIso(t.completedAt),
    ];
  });

  const csvBody = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");

  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `\uFEFF${csvBody}`,
    `todox-tasks-${dateStamp}.csv`,
    "text/csv;charset=utf-8;"
  );
}

export function exportTasksToJSON(tasks) {
  const serialized = tasks.map((t) => ({
    id: t._id,
    title: t.title,
    notes: t.notes || "",
    status: t.status,
    boardColumn: t.boardColumn || "todo",
    priority: t.priority,
    recurrence: t.recurrence || "none",
    subtasks: t.subtasks || [],
    dueAt: formatDateIso(t.dueAt) || null,
    tags: t.tags || [],
    focusMinutes: t.focusMinutes || 0,
    pomodoroCount: t.pomodoroCount || 0,
    order: t.order,
    createdAt: formatDateIso(t.createdAt),
    completedAt: formatDateIso(t.completedAt) || null,
  }));

  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    JSON.stringify(serialized, null, 2),
    `todox-tasks-${dateStamp}.json`,
    "application/json;charset=utf-8;"
  );
}
