const Project = require('../models/Project');
const AppError = require('../utils/AppError');

const projectAccess =
  (...allowedRoles) =>
  async (req, res, next) => {
    const project = await Project.findById(req.params.id);
    if (!project) throw new AppError('Project not found', 404);

    const membership = project.members.find((m) => m.user.equals(req.user._id));
    if (!membership) throw new AppError('Project not found', 404);

    if (allowedRoles.length && !allowedRoles.includes(membership.role)) {
      throw new AppError('You do not have permission to do this', 403);
    }

    req.project = project;
    req.memberRole = membership.role;
    next();
  };

module.exports = projectAccess;