import mongoose from "mongoose";
import crypto from "crypto";
import Task from "../models/Task.js";

const mockTasks = [];

const isDbConnected = () => mongoose.connection.readyState === 1;

const getStartDateForFilter = (filter) => {
  const now = new Date();
  switch (filter) {
    case "today":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week": {
      const mondayDate =
        now.getDate() - (now.getDay() - 1) - (now.getDay() === 0 ? 7 : 0);
      return new Date(now.getFullYear(), now.getMonth(), mondayDate);
    }
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "all":
    default:
      return null;
  }
};

export const getAllTasks = async (req, res) => {
  const { filter = "today" } = req.query;
  const startDate = getStartDateForFilter(filter);

  if (!isDbConnected()) {
    const filtered = startDate
      ? mockTasks.filter((t) => new Date(t.createdAt) >= startDate)
      : [...mockTasks];
    const tasks = filtered.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const activeCount = tasks.filter((t) => t.status === "active").length;
    const completeCount = tasks.filter((t) => t.status === "completed").length;
    return res.status(200).json({ tasks, activeCount, completeCount });
  }

  const query = startDate ? { createdAt: { $gte: startDate } } : {};

  try {
    const result = await Task.aggregate([
      { $match: query },
      {
        $facet: {
          tasks: [{ $sort: { createdAt: -1 } }],
          activeCount: [{ $match: { status: "active" } }, { $count: "count" }],
          completeCount: [
            { $match: { status: "completed" } },
            { $count: "count" },
          ],
        },
      },
    ]);

    const tasks = result[0].tasks;
    const activeCount = result[0].activeCount[0]?.count || 0;
    const completeCount = result[0].completeCount[0]?.count || 0;

    res.status(200).json({ tasks, activeCount, completeCount });
  } catch (error) {
    console.log("Lỗi getAllTasks", error);
    res.status(500).json({ message: "ERROR!!!" });
  }
};

export const createTask = async (req, res) => {
  try {
    const { title } = req.body;
    if (!isDbConnected()) {
      const now = new Date().toISOString();
      const newTask = {
        _id: crypto.randomUUID(),
        title: String(title || "").trim(),
        status: "active",
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      mockTasks.unshift(newTask);
      return res.status(200).json(newTask);
    }

    const task = new Task({ title });
    const newTask = await task.save();
    res.status(200).json(newTask);
  } catch (error) {
    console.log("Lỗi createTask!", error);
    res.status(500).json({ message: "ERROR!" });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { title, status, completedAt } = req.body;
    if (!isDbConnected()) {
      const index = mockTasks.findIndex((t) => t._id === req.params.id);
      if (index === -1) {
        return res.status(404).json({ message: "The task does not exist~" });
      }
      const existing = mockTasks[index];
      const updated = {
        ...existing,
        ...(title !== undefined ? { title } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(completedAt !== undefined ? { completedAt } : {}),
        updatedAt: new Date().toISOString(),
      };
      mockTasks[index] = updated;
      return res.status(200).json(updated);
    }

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      {
        title,
        status,
        completedAt,
      },
      { new: true }
    );
    if (!updatedTask) {
      return res.status(404).json({ message: "The task does not exist~" });
    }
    res.status(200).json(updatedTask);
  } catch (error) {
    console.log("Lỗi updateTask", error);
    res.status(500).json({ message: "ERROR!!!" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    if (!isDbConnected()) {
      const index = mockTasks.findIndex((t) => t._id === req.params.id);
      if (index === -1) {
        return res.status(404).json({ message: "The task does not exist!" });
      }
      const [removed] = mockTasks.splice(index, 1);
      return res.status(200).json(removed);
    }

    const deletedTask = await Task.findByIdAndDelete(req.params.id);

    if (!deletedTask) {
      return res.status(404).json({ message: "The task does not exist!" });
    }

    res.status(200).json(deletedTask);
  } catch (error) {
    console.log("Lỗi deleteTask", error);
    res.status(500).json({ message: "ERROR" });
  }
};

