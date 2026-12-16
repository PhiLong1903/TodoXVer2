import React, { useState } from "react";
import TaskCard from "@/components/TaskCard";
import TaskEmptyState from "@/components/TaskEmptyState";

const TaskList = ({
  tasks,
  nowMs,
  loading,
  filter,
  hasActiveFilters,
  onResetFilters,
  onFocusAddTask,
  canReorder,
  activePomodoroTaskId,
  onReorderTasks,
  onMoveRelative,
  onToggleStatus,
  onToggleSubtask,
  onOpenDetail,
  onStartPomodoro,
  onDeleteTask,
  onTagClick,
}) => {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  if (loading) {
    return (
      <div
        className="space-y-2.5"
        aria-busy="true"
        aria-label="Đang tải công việc"
      >
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-20 rounded-xl border border-border bg-card animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!tasks || tasks.length === 0) {
    return (
      <TaskEmptyState
        filter={filter}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={onResetFilters}
        onFocusAddTask={onFocusAddTask}
      />
    );
  }

  const handleDragStart = (e, taskId) => {
    setDraggingId(taskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", taskId);
  };

  const handleDragOver = (e, targetId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    const sourceId = draggingId || e.dataTransfer.getData("text/plain");
    setDraggingId(null);
    setDragOverId(null);
    if (sourceId && targetId && sourceId !== targetId) {
      onReorderTasks(sourceId, targetId);
    }
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverId(null);
  };

  return (
    <div className="space-y-2.5">
      {tasks.map((task, index) => (
        <TaskCard
          key={task._id}
          task={task}
          nowMs={nowMs}
          canReorder={canReorder}
          isFirst={index === 0}
          isLast={index === tasks.length - 1}
          isDragging={draggingId === task._id}
          isDragOver={dragOverId === task._id && draggingId !== task._id}
          isPomodoroActive={activePomodoroTaskId === task._id}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onDragEnd={handleDragEnd}
          onMoveRelative={onMoveRelative}
          onToggleStatus={onToggleStatus}
          onToggleSubtask={onToggleSubtask}
          onOpenDetail={onOpenDetail}
          onStartPomodoro={onStartPomodoro}
          onDeleteTask={onDeleteTask}
          onTagClick={onTagClick}
        />
      ))}
    </div>
  );
};

export default TaskList;