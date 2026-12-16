import React, { useState } from "react";
import {
  CheckSquare,
  FileText,
  Flame,
  ListChecks,
  Play,
  Plus,
  Repeat,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  MAX_NOTES_LENGTH,
  MAX_SUBTASK_LENGTH,
  MAX_SUBTASKS_COUNT,
  MAX_TAG_LENGTH,
  MAX_TAGS_COUNT,
  MAX_TITLE_LENGTH,
  PriorityConfig,
  RecurrenceConfig,
} from "@/lib/data";
import { cn } from "@/lib/utils";

function toDatetimeLocalValue(dateVal) {
  if (!dateVal) return "";
  const d = dateVal instanceof Date ? dateVal : new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  const offsetMs = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

const TaskDetailForm = ({
  task,
  onOpenChange,
  onSaveDetails,
  onStartPomodoro,
  onMoveToTrash,
}) => {
  const [title, setTitle] = useState(task.title || "");
  const [notes, setNotes] = useState(task.notes || "");
  const [priority, setPriority] = useState(task.priority || "medium");
  const [recurrence, setRecurrence] = useState(task.recurrence || "none");
  const [dueAt, setDueAt] = useState(() => toDatetimeLocalValue(task.dueAt));
  const [tags, setTags] = useState(() => task.tags || []);
  const [tagDraft, setTagDraft] = useState("");
  const [subtasks, setSubtasks] = useState(() => task.subtasks || []);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const doneCount = subtasks.filter((s) => s.done).length;

  const handleAddTag = () => {
    const clean = tagDraft
      .replace(/^#/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH);
    if (!clean) return;
    if (tags.includes(clean)) {
      setTagDraft("");
      return;
    }
    if (tags.length >= MAX_TAGS_COUNT) {
      toast.error(`Tối đa ${MAX_TAGS_COUNT} thẻ cho mỗi công việc.`);
      return;
    }
    setTags((prev) => [...prev, clean]);
    setTagDraft("");
  };

  const handleAddSubtask = () => {
    const clean = subtaskDraft.trim().slice(0, MAX_SUBTASK_LENGTH);
    if (!clean) return;
    if (subtasks.length >= MAX_SUBTASKS_COUNT) {
      toast.error(`Tối đa ${MAX_SUBTASKS_COUNT} công việc con.`);
      return;
    }
    setSubtasks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), title: clean, done: false },
    ]);
    setSubtaskDraft("");
  };

  const handleToggleSubtask = (id) => {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s))
    );
  };

  const handleRemoveSubtask = (id) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Tiêu đề công việc không được để trống.");
      return;
    }

    const finalTags = [...tags];
    const pendingTag = tagDraft
      .replace(/^#/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH);
    if (
      pendingTag &&
      !finalTags.includes(pendingTag) &&
      finalTags.length < MAX_TAGS_COUNT
    ) {
      finalTags.push(pendingTag);
    }

    const finalSubtasks = [...subtasks];
    const pendingSub = subtaskDraft.trim().slice(0, MAX_SUBTASK_LENGTH);
    if (pendingSub && finalSubtasks.length < MAX_SUBTASKS_COUNT) {
      finalSubtasks.push({
        id: crypto.randomUUID(),
        title: pendingSub,
        done: false,
      });
    }

    setSaving(true);
    try {
      await onSaveDetails(task._id, {
        title: trimmed.slice(0, MAX_TITLE_LENGTH),
        notes: notes.slice(0, MAX_NOTES_LENGTH),
        priority,
        recurrence,
        dueAt: dueAt || null,
        tags: finalTags,
        subtasks: finalSubtasks,
      });
      onOpenChange(false);
    } catch (error) {
      console.error("Save task detail failed:", error);
      toast.error("Không thể lưu thay đổi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Tiêu đề công việc
            </label>
            <Input
              type="text"
              maxLength={MAX_TITLE_LENGTH}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nội dung công việc..."
              className="h-10 text-sm bg-background"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-muted-foreground block">Độ ưu tiên</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
              >
                {Object.entries(PriorityConfig).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-muted-foreground inline-flex items-center gap-1">
                <Repeat className="size-3" />
                Lặp lại
              </span>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
              >
                {Object.entries(RecurrenceConfig).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-muted-foreground block">Hạn chót</span>
              <input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground font-mono tabular-nums"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                <FileText className="size-3.5" />
                Ghi chú chi tiết
              </span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {notes.length}/{MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={MAX_NOTES_LENGTH}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Thêm mô tả, liên kết tài liệu hoặc tiêu chí hoàn thành..."
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs sm:text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                <ListChecks className="size-3.5" />
                Công việc con ({doneCount}/{subtasks.length} · tối đa{" "}
                {MAX_SUBTASKS_COUNT})
              </span>
            </div>

            {subtasks.length > 0 && (
              <div className="space-y-1.5 rounded-lg border border-border bg-background/60 p-2.5">
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-2 text-xs group"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(sub.id)}
                      className={cn(
                        "shrink-0 cursor-pointer",
                        sub.done ? "text-success" : "text-muted-foreground"
                      )}
                      aria-label={`Đánh dấu ${sub.title}`}
                    >
                      {sub.done ? (
                        <CheckSquare className="size-4" />
                      ) : (
                        <Square className="size-4" />
                      )}
                    </button>
                    <input
                      type="text"
                      maxLength={MAX_SUBTASK_LENGTH}
                      value={sub.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubtasks((prev) =>
                          prev.map((s) =>
                            s.id === sub.id ? { ...s, title: val } : s
                          )
                        );
                      }}
                      className={cn(
                        "flex-1 bg-transparent text-xs focus:outline-none focus:underline",
                        sub.done
                          ? "line-through text-muted-foreground"
                          : "text-foreground"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(sub.id)}
                      className="text-muted-foreground hover:text-destructive cursor-pointer"
                      aria-label={`Xóa bước ${sub.title}`}
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Input
                type="text"
                maxLength={MAX_SUBTASK_LENGTH}
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Thêm bước con rồi nhấn Enter..."
                className="h-8 text-xs bg-background"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddSubtask}
                disabled={!subtaskDraft.trim()}
                className="h-8 px-3 gap-1 text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="size-3.5" />
                <span>Thêm bước</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-muted-foreground block">
              Thẻ phân loại (tối đa {MAX_TAGS_COUNT})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-2 py-0.5 text-xs text-secondary-foreground"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setTags((prev) => prev.filter((t) => t !== tag))
                    }
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={`Xóa thẻ ${tag}`}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={MAX_TAG_LENGTH}
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Thêm thẻ..."
                  className="h-8 w-32 rounded-md border border-border bg-background px-2 text-xs text-foreground"
                />
                {tagDraft.trim() && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={handleAddTag}
                    className="h-8 px-2 text-xs cursor-pointer"
                  >
                    Gắn
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-xs">
            <div className="flex items-center gap-3 text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Flame className="size-3.5 text-primary" />
                <span>
                  {task.focusMinutes || 0} phút ({task.pomodoroCount || 0} phiên)
                </span>
              </span>
              {task.status === "active" && !task.deletedAt && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onStartPomodoro(task._id);
                    onOpenChange(false);
                  }}
                  className="h-7 px-2.5 gap-1 text-xs cursor-pointer"
                >
                  <Play className="size-3" />
                  <span>Tập trung ngay</span>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!task.deletedAt && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onMoveToTrash(task._id);
                    onOpenChange(false);
                  }}
                  className="gap-1 text-xs text-destructive hover:text-destructive cursor-pointer"
                >
                  <Trash2 className="size-3.5" />
                  <span>Bỏ vào thùng rác</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="text-xs cursor-pointer"
              >
                Đóng
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving || !title.trim()}
                className="text-xs cursor-pointer"
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </div>
        </form>
  );
};

const TaskDetailDialog = ({
  task,
  open,
  onOpenChange,
  onSaveDetails,
  onStartPomodoro,
  onMoveToTrash,
}) => {
  if (!task) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto bg-card text-card-foreground border-border">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">
            Chi tiết công việc
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Chỉnh sửa ghi chú, chia nhỏ công việc con, đặt chu kỳ lặp lại và
            theo dõi phiên tập trung Pomodoro.
          </DialogDescription>
        </DialogHeader>

        <TaskDetailForm
          key={`${task._id}-${open}`}
          task={task}
          onOpenChange={onOpenChange}
          onSaveDetails={onSaveDetails}
          onStartPomodoro={onStartPomodoro}
          onMoveToTrash={onMoveToTrash}
        />
      </DialogContent>
    </Dialog>
  );
};

export default TaskDetailDialog;
