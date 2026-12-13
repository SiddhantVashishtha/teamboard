const Task = require('../models/Task');
const AppError = require('../utils/AppError');

const ensureAssigneeIsMember = (project, assignee) => {
  if (assignee && !project.members.some((m) => m.user.toString() === assignee)) {
    throw new AppError('Assignee must be a project member', 400);
  }
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createTask = async (req, res) => {
  const { title, description, status, priority, assignee, dueDate } = req.body;
  ensureAssigneeIsMember(req.project, assignee);
  const task = await Task.create({
    project: req.project._id,
    title, description, status, priority, assignee, dueDate,
    createdBy: req.user._id,
  });
  res.status(201).json({ task });
};

const listTasks = async (req, res) => {
  const { status, priority, assignee, q } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = 50;

  const filter = { project: req.project._id };
  if (status) filter.status = String(status);
  if (priority) filter.priority = String(priority);
  if (assignee) filter.assignee = String(assignee);
  if (q) filter.title = { $regex: escapeRegex(String(q)), $options: 'i' };

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate('assignee', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  res.json({ tasks, total, page, pages: Math.ceil(total / limit) });
};

const getTask = async (req, res) => {
  await req.task.populate([
    { path: 'assignee', select: 'name email' },
    { path: 'createdBy', select: 'name email' },
  ]);
  res.json({ task: req.task, myRole: req.memberRole });
};

const updateTask = async (req, res) => {
  const fields = ['title', 'description', 'status', 'priority', 'assignee', 'dueDate'];
  ensureAssigneeIsMember(req.project, req.body.assignee);
  fields.forEach((f) => {
    if (req.body[f] !== undefined) req.task[f] = req.body[f];
  });
  await req.task.save();
  res.json({ task: req.task });
};

const updateStatus = async (req, res) => {
  req.task.status = req.body.status;
  await req.task.save();
  res.json({ task: req.task });
};

const deleteTask = async (req, res) => {
  const isOwner = req.memberRole === 'owner';
  if (!isOwner && !req.task.createdBy.equals(req.user._id)) {
    throw new AppError('Members can only delete tasks they created', 403);
  }
  await req.task.deleteOne();
  res.status(204).send();
};

module.exports = { createTask, listTasks, getTask, updateTask, updateStatus, deleteTask };