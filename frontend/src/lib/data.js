export const MAX_TITLE_LENGTH = 200;
export const MAX_NOTES_LENGTH = 2000;
export const MAX_TAGS_COUNT = 5;
export const MAX_TAG_LENGTH = 24;
export const MAX_SUBTASKS_COUNT = 10;
export const MAX_SUBTASK_LENGTH = 140;

export const FilterType = {
  all: "Tất cả",
  active: "Đang làm",
  completed: "Đã xong",
};

export const PriorityConfig = {
  high: { label: "Cao", weight: 3 },
  medium: { label: "Trung bình", weight: 2 },
  low: { label: "Thấp", weight: 1 },
};

export const RecurrenceConfig = {
  none: { label: "Không lặp" },
  daily: { label: "Hằng ngày" },
  weekly: { label: "Hằng tuần" },
  monthly: { label: "Hằng tháng" },
};

export const BoardColumns = [
  { value: "todo", label: "Cần làm" },
  { value: "in_progress", label: "Đang làm" },
  { value: "done", label: "Hoàn thành" },
];

export const WorkspaceModes = [
  { value: "list", label: "Danh sách" },
  { value: "kanban", label: "Kanban" },
  { value: "calendar", label: "Lịch" },
  { value: "analytics", label: "Thống kê" },
  { value: "trash", label: "Thùng rác" },
];

export const PomodoroModes = {
  focus: { label: "Tập trung", minutes: 25 },
  shortBreak: { label: "Nghỉ ngắn", minutes: 5 },
  longBreak: { label: "Nghỉ dài", minutes: 15 },
};

export const DateOptions = [
  { value: "all", label: "Mọi thời gian" },
  { value: "today", label: "Hôm nay" },
  { value: "week", label: "Tuần này" },
  { value: "month", label: "Tháng này" },
];

export const SortOptions = [
  { value: "manual", label: "Thứ tự tùy chỉnh (Kéo thả)" },
  { value: "dueAt", label: "Hạn chót gần nhất" },
  { value: "priority", label: "Độ ưu tiên cao nhất" },
  { value: "newest", label: "Mới tạo nhất" },
];

export const TopNavViews = [
  { value: "all", label: "Tất cả" },
  { value: "today", label: "Hôm nay" },
  { value: "upcoming", label: "Sắp tới" },
  { value: "overdue", label: "Quá hạn" },
];

export const visibleTaskLimit = 8;
