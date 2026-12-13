const Task = require('../models/Task');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');

const taskAccess =
  (...allowedRoles) =>
  async (req, res, next) => {
    const task = await Task.findById(req.params.taskId);
    if (!task) throw new AppError('Task not found', 404);

    const project = await Project.findById(task.project);
    const membership =
      project && project.members.find((m) => m.user.equals(req.user._id));
    if (!membership) throw new AppError('Task not found', 404);

    if (allowedRoles.length && !allowedRoles.includes(membership.role)) {
      throw new AppError('You do not have permission to do this', 403);
    }

    req.task = task;
    req.project = project;
    req.memberRole = membership.role;
    next();
  };

module.exports = taskAccess;