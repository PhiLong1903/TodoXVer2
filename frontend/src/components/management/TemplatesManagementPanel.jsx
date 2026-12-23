import React, { useEffect, useMemo, useState } from "react";
import {
  Crown,
  Edit3,
  Eye,
  EyeOff,
  LayoutTemplate,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PriorityConfig } from "@/lib/data";
import {
  createTemplateRecord,
  deleteTemplateRecord,
  MAX_TEMPLATE_DESC_LENGTH,
  MAX_TEMPLATE_TASK_NOTES_LENGTH,
  MAX_TEMPLATE_TASK_TITLE_LENGTH,
  MAX_TEMPLATE_TASKS_COUNT,
  MAX_TEMPLATE_TITLE_LENGTH,
  subscribeAllTemplates,
  TEMPLATE_CATEGORIES,
  updateTemplateRecord,
} from "@/lib/templateService";
import { cn } from "@/lib/utils";

function makeBlankTask() {
  return { title: "", priority: "medium", tags: "", notes: "" };
}

const TemplatesManagementPanel = ({
  currentUserId,
  isEmailVerified,
  canDelete = false,
}) => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Công việc");
  const [accessLevel, setAccessLevel] = useState("free");
  const [isPublished, setIsPublished] = useState(true);
  const [tasks, setTasks] = useState([makeBlankTask()]);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (!currentUserId || !isEmailVerified) return;
    const unsubscribe = subscribeAllTemplates(
      (list) => {
        setTemplates(list);
        setLoading(false);
      },
      (err) => {
        console.error("Subscribe templates failed:", err);
        setLoading(false);
        toast.error("Không thể tải kho mẫu công việc.");
      }
    );
    return () => unsubscribe();
  }, [currentUserId, isEmailVerified]);

  const metrics = useMemo(() => {
    return {
      total: templates.length,
      published: templates.filter((t) => t.isPublished).length,
      freeCount: templates.filter((t) => t.accessLevel === "free").length,
      vipCount: templates.filter((t) => t.accessLevel === "vip").length,
    };
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      if (tierFilter !== "all" && t.accessLevel !== tierFilter) return false;
      if (q) {
        const hitTitle = t.title.toLowerCase().includes(q);
        const hitCat = t.category.toLowerCase().includes(q);
        if (!hitTitle && !hitCat) return false;
      }
      return true;
    });
  }, [templates, searchQuery, tierFilter]);

  const openCreate = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setCategory("Công việc");
    setAccessLevel("free");
    setIsPublished(true);
    setTasks([makeBlankTask()]);
    setDialogOpen(true);
  };

  const openEdit = (tpl) => {
    setEditingId(tpl.id);
    setTitle(tpl.title);
    setDescription(tpl.description || "");
    setCategory(tpl.category || "Công việc");
    setAccessLevel(tpl.accessLevel || "free");
    setIsPublished(Boolean(tpl.isPublished));
    setTasks(
      tpl.tasks.length > 0
        ? tpl.tasks.map((item) => ({
            title: item.title || "",
            priority: item.priority || "medium",
            tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
            notes: item.notes || "",
          }))
        : [makeBlankTask()]
    );
    setDialogOpen(true);
  };

  const updateTaskRow = (index, field, value) => {
    setTasks((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addTaskRow = () => {
    if (tasks.length >= MAX_TEMPLATE_TASKS_COUNT) {
      toast.error(`Mỗi bộ mẫu tối đa ${MAX_TEMPLATE_TASKS_COUNT} công việc.`);
      return;
    }
    setTasks((prev) => [...prev, makeBlankTask()]);
  };

  const removeTaskRow = (index) => {
    setTasks((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validTasks = tasks.filter((t) => t.title.trim());
    if (!title.trim()) {
      toast.error("Vui lòng nhập tên bộ mẫu công việc.");
      return;
    }
    if (validTasks.length === 0) {
      toast.error("Cần ít nhất 1 công việc mẫu có tiêu đề.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        description,
        category,
        accessLevel,
        isPublished,
        tasks: validTasks,
      };
      if (editingId) {
        await updateTemplateRecord(editingId, payload);
        toast.success(`Đã cập nhật mẫu "${title.trim()}".`);
      } else {
        await createTemplateRecord(currentUserId, payload);
        toast.success(`Đã tạo mẫu công việc "${title.trim()}".`);
      }
      setDialogOpen(false);
    } catch (err) {
      console.error("Save template failed:", err);
      toast.error(err?.message || "Không thể lưu bộ mẫu công việc.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl) => {
    if (!canDelete) return;
    setDeletingId(tpl.id);
    try {
      await deleteTemplateRecord(tpl.id);
      toast.success(`Đã xóa mẫu "${tpl.title}".`);
    } catch (err) {
      console.error("Delete template failed:", err);
      toast.error("Không thể xóa mẫu công việc.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Tổng bộ mẫu</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Đang hiển thị</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-success">
            {metrics.published}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground">Mẫu Miễn phí</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-primary">
            {metrics.freeCount}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-1">
          <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <Crown className="size-3.5 text-[hsl(var(--warning))]" />
            <span>Mẫu VIP</span>
          </span>
          <p className="text-2xl font-bold font-mono tabular-nums text-[hsl(var(--warning))]">
            {metrics.vipCount}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bộ mẫu hoặc danh mục..."
              className="pl-9 h-9 text-xs bg-background"
            />
          </div>
          <select
            aria-label="Lọc cấp độ mẫu"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer w-fit"
          >
            <option value="all">Mọi cấp độ</option>
            <option value="free">Miễn phí</option>
            <option value="vip">Chỉ VIP</option>
          </select>
        </div>

        <Button
          type="button"
          size="sm"
          disabled={!isEmailVerified}
          onClick={openCreate}
          className="h-9 gap-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="size-3.5" />
          <span>Thêm bộ mẫu</span>
        </Button>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {loading && isEmailVerified ? (
          <div className="p-4 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded bg-secondary animate-pulse"
              />
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <LayoutTemplate className="size-8 text-muted-foreground/60 mx-auto" />
            <p className="text-xs text-muted-foreground">
              Chưa có bộ mẫu công việc nào. Hãy tạo bộ mẫu đầu tiên để người
              dùng có thể áp dụng ngay.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={openCreate}
              className="gap-1.5 text-xs cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Tạo bộ mẫu mới</span>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/40 text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-3 px-4 font-medium">Bộ mẫu</th>
                  <th className="py-3 px-4 font-medium">Danh mục</th>
                  <th className="py-3 px-4 font-medium">Cấp độ</th>
                  <th className="py-3 px-4 font-medium text-right">Số việc</th>
                  <th className="py-3 px-4 font-medium">Hiển thị</th>
                  <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTemplates.map((tpl) => (
                  <tr
                    key={tpl.id}
                    className="hover:bg-secondary/30 transition-colors"
                  >
                    <td className="py-3 px-4 min-w-[220px]">
                      <p className="font-medium text-foreground">{tpl.title}</p>
                      {tpl.description && (
                        <p className="text-[11px] text-muted-foreground truncate max-w-xs">
                          {tpl.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-muted-foreground">
                      {tpl.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-medium",
                          tpl.accessLevel === "vip"
                            ? "text-[hsl(var(--warning))]"
                            : "text-primary"
                        )}
                      >
                        {tpl.accessLevel === "vip" && (
                          <Crown className="size-3.5 shrink-0" />
                        )}
                        <span>
                          {tpl.accessLevel === "vip" ? "VIP" : "Miễn phí"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-foreground">
                      {tpl.tasks.length}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-medium",
                          tpl.isPublished
                            ? "text-success"
                            : "text-muted-foreground"
                        )}
                      >
                        {tpl.isPublished ? (
                          <Eye className="size-3.5 shrink-0" />
                        ) : (
                          <EyeOff className="size-3.5 shrink-0" />
                        )}
                        <span>
                          {tpl.isPublished ? "Đang mở" : "Bản nháp"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(tpl)}
                          className="h-8 px-2 text-xs gap-1 cursor-pointer"
                        >
                          <Edit3 className="size-3.5" />
                          <span>Sửa</span>
                        </Button>
                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={deletingId === tpl.id}
                            onClick={() => handleDelete(tpl)}
                            aria-label={`Xóa mẫu ${tpl.title}`}
                            className="size-8 text-muted-foreground hover:text-destructive cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">
              {editingId ? "Chỉnh sửa bộ mẫu công việc" : "Tạo bộ mẫu công việc"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Thiết lập tối đa {MAX_TEMPLATE_TASKS_COUNT} công việc gợi ý để
              người dùng có thể sao chép vào TodoX chỉ với 1 lần nhấn.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-muted-foreground font-medium block">
                  Tên bộ mẫu
                </span>
                <Input
                  type="text"
                  maxLength={MAX_TEMPLATE_TITLE_LENGTH}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Kế hoạch ôn thi cuối kỳ 7 ngày"
                  className="h-9 text-sm bg-background"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-muted-foreground font-medium block">
                  Mô tả ngắn
                </span>
                <textarea
                  rows={2}
                  maxLength={MAX_TEMPLATE_DESC_LENGTH}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tóm tắt đối tượng phù hợp và lợi ích của bộ mẫu..."
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground resize-y"
                />
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground font-medium block">
                  Danh mục
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
                >
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-muted-foreground font-medium block">
                  Quyền áp dụng
                </span>
                <select
                  value={accessLevel}
                  onChange={(e) => setAccessLevel(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground cursor-pointer"
                >
                  <option value="free">Miễn phí (Mọi tài khoản)</option>
                  <option value="vip">Chỉ Khách VIP</option>
                </select>
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded border-border"
              />
              <span>Hiển thị công khai trên trang Mẫu công việc (/templates)</span>
            </label>

            <div className="space-y-2.5 pt-2 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Danh sách công việc trong mẫu ({tasks.length}/
                  {MAX_TEMPLATE_TASKS_COUNT})
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTaskRow}
                  disabled={tasks.length >= MAX_TEMPLATE_TASKS_COUNT}
                  className="h-7 gap-1 text-xs cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Thêm dòng</span>
                </Button>
              </div>

              <div className="space-y-2.5">
                {tasks.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-background p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        type="text"
                        maxLength={MAX_TEMPLATE_TASK_TITLE_LENGTH}
                        value={row.title}
                        onChange={(e) =>
                          updateTaskRow(idx, "title", e.target.value)
                        }
                        placeholder={`Công việc #${idx + 1}...`}
                        className="h-8 text-xs flex-1"
                      />
                      <select
                        value={row.priority}
                        onChange={(e) =>
                          updateTaskRow(idx, "priority", e.target.value)
                        }
                        className="h-8 rounded-md border border-border bg-card px-2 text-xs cursor-pointer"
                      >
                        {Object.entries(PriorityConfig).map(([key, cfg]) => (
                          <option key={key} value={key}>
                            {cfg.label}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={tasks.length <= 1}
                        onClick={() => removeTaskRow(idx)}
                        aria-label={`Xóa dòng ${idx + 1}`}
                        className="size-8 text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Input
                        type="text"
                        value={row.tags}
                        onChange={(e) =>
                          updateTaskRow(idx, "tags", e.target.value)
                        }
                        placeholder="Thẻ cách nhau bởi dấu phẩy (vd: hoctap, uutien)"
                        className="h-8 text-xs"
                      />
                      <Input
                        type="text"
                        maxLength={MAX_TEMPLATE_TASK_NOTES_LENGTH}
                        value={row.notes}
                        onChange={(e) =>
                          updateTaskRow(idx, "notes", e.target.value)
                        }
                        placeholder="Ghi chú ngắn (tùy chọn)"
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                className="text-xs cursor-pointer"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="text-xs cursor-pointer"
              >
                {saving
                  ? "Đang lưu..."
                  : editingId
                    ? "Cập nhật mẫu"
                    : "Tạo bộ mẫu"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TemplatesManagementPanel;
