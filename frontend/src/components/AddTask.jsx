import React, { useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Flag,
  Lock,
  Plus,
  Repeat,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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

const AddTask = ({
  onCreateTask,
  inputRef,
  availableTags = [],
  isVip = false,
  onRequireVip,
  taskQuotaReached = false,
}) => {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [recurrence, setRecurrence] = useState("none");
  const [dueAt, setDueAt] = useState("");
  const [tags, setTags] = useState([]);
  const [tagDraft, setTagDraft] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [notes, setNotes] = useState("");
  const [subtasks, setSubtasks] = useState([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleAddTag = (rawValue) => {
    const clean = String(rawValue ?? tagDraft)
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
    if (!isVip) {
      onRequireVip?.("Danh sách công việc con (subtasks)");
      return;
    }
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

  const handleRemoveTag = (tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isVip && taskQuotaReached) {
      onRequireVip?.("Không giới hạn số lượng công việc đang làm");
      return;
    }
    const trimmed = title.trim();
    if (!trimmed) {
      toast.error("Vui lòng nhập nội dung công việc.");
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

    const finalSubtasks = isVip ? [...subtasks] : [];
    const pendingSub = subtaskDraft.trim().slice(0, MAX_SUBTASK_LENGTH);
    if (isVip && pendingSub && finalSubtasks.length < MAX_SUBTASKS_COUNT) {
      finalSubtasks.push({
        id: crypto.randomUUID(),
        title: pendingSub,
        done: false,
      });
    }

    setSubmitting(true);
    try {
      const created = await onCreateTask({
        title: trimmed.slice(0, MAX_TITLE_LENGTH),
        notes: notes.slice(0, MAX_NOTES_LENGTH),
        priority,
        recurrence: isVip ? recurrence : "none",
        dueAt: dueAt || null,
        tags: finalTags,
        subtasks: finalSubtasks,
      });
      if (created === false) return;
      setTitle("");
      setPriority("medium");
      setRecurrence("none");
      setDueAt("");
      setTags([]);
      setTagDraft("");
      setNotes("");
      setSubtasks([]);
      setSubtaskDraft("");
      setShowMore(false);
    } catch (error) {
      console.error("Create task failed:", error);
      toast.error("Không thể thêm công việc. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  const suggestedTags = availableTags
    .filter((t) => !tags.includes(t))
    .slice(0, 4);

  return (
    <Card className="p-4 sm:p-5 border border-border bg-card shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex flex-col sm:flex-row gap-3">
          <Input
            ref={inputRef}
            type="text"
            maxLength={MAX_TITLE_LENGTH}
            placeholder="Thêm công việc mới... (Nhấn phím N để nhập nhanh)"
            className="h-11 text-sm sm:flex-1 bg-background border-border"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button
            type="submit"
            size="lg"
            disabled={!title.trim() || submitting}
            className="h-11 px-5 gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>{submitting ? "Đang lưu..." : "Thêm việc"}</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
          <label className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Flag className="size-3.5 shrink-0" />
            <span>Ưu tiên:</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
            >
              {Object.entries(PriorityConfig).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </label>

          {isVip ? (
            <label className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Repeat className="size-3.5 shrink-0" />
              <span>Lặp:</span>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value)}
                className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
              >
                {Object.entries(RecurrenceConfig).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <button
              type="button"
              onClick={() => onRequireVip?.("Công việc lặp lại định kỳ")}
              className="inline-flex items-center gap-1.5 h-8 rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Repeat className="size-3.5 shrink-0" />
              <span>Lặp lại</span>
              <Lock className="size-3 text-[hsl(var(--warning))] shrink-0" />
            </button>
          )}

          <label className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="size-3.5 shrink-0" />
            <span>Hạn chót:</span>
            <input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </label>

          <div className="inline-flex items-center gap-1.5 text-muted-foreground flex-1 min-w-[160px]">
            <Tag className="size-3.5 shrink-0" />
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
              placeholder="Gắn thẻ rồi Enter..."
              className="h-8 w-full max-w-[160px] rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {tagDraft.trim() && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => handleAddTag()}
                className="h-8 px-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                Gắn
              </Button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showMore ? (
              <>
                <ChevronUp className="size-3.5" />
                <span>Ẩn ghi chú &amp; việc con</span>
              </>
            ) : (
              <>
                <ChevronDown className="size-3.5" />
                <span>Ghi chú &amp; việc con</span>
              </>
            )}
          </button>
        </div>

        {showMore && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border text-xs">
            <div className="space-y-1">
              <span className="text-muted-foreground block">
                Ghi chú chi tiết
              </span>
              <textarea
                rows={3}
                maxLength={MAX_NOTES_LENGTH}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mô tả chi tiết hoặc tài liệu tham khảo..."
                className="w-full rounded-md border border-border bg-background px-2.5 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-muted-foreground inline-flex items-center gap-1.5">
                <span>
                  Công việc con ({subtasks.length}/{MAX_SUBTASKS_COUNT})
                </span>
                {!isVip && (
                  <Lock className="size-3 text-[hsl(var(--warning))] shrink-0" />
                )}
              </span>
              {isVip ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <input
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
                      placeholder="Nhập bước con rồi Enter..."
                      className="h-8 flex-1 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={handleAddSubtask}
                      disabled={!subtaskDraft.trim()}
                      className="h-8 px-2.5 text-xs cursor-pointer"
                    >
                      Thêm
                    </Button>
                  </div>
                  {subtasks.length > 0 && (
                    <ul className="space-y-1 max-h-24 overflow-y-auto pt-1">
                      {subtasks.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-center justify-between gap-2 rounded border border-border bg-background px-2 py-1"
                        >
                          <span className="truncate text-foreground">
                            {s.title}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSubtasks((prev) =>
                                prev.filter((item) => item.id !== s.id)
                              )
                            }
                            className="text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label={`Xóa bước ${s.title}`}
                          >
                            <X className="size-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <div className="rounded-md border border-border bg-background p-3 flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">
                    Chia nhỏ việc thành checklist là tính năng VIP.
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onRequireVip?.("Danh sách công việc con (subtasks)")
                    }
                    className="h-7 px-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Mở khóa
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {(tags.length > 0 || suggestedTags.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 text-secondary-foreground"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={`Xóa thẻ ${tag}`}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}

            {suggestedTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <span>Gợi ý:</span>
                {suggestedTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleAddTag(tag)}
                    className="text-muted-foreground hover:text-primary underline-offset-2 hover:underline cursor-pointer"
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </form>
    </Card>
  );
};

export default AddTask;
