const Project = require('../models/Project');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const Task = require('../models/Task');

const createProject = async (req, res) => {
  const { name, description } = req.body;
  const project = await Project.create({
    name,
    description,
    owner: req.user._id,
    members: [{ user: req.user._id, role: 'owner' }],
  });
  res.status(201).json({ project });
};

const listProjects = async (req, res) => {
  const projects = await Project.find({ 'members.user': req.user._id }).sort({
    createdAt: -1,
  });
  res.json({
    projects: projects.map((p) => ({
      ...p.toObject(),
      myRole: p.members.find((m) => m.user.equals(req.user._id)).role,
    })),
  });
};

const getProject = async (req, res) => {
  await req.project.populate('members.user', 'name email');
  res.json({ project: req.project, myRole: req.memberRole });
};

const updateProject = async (req, res) => {
  const { name, description } = req.body;
  if (name !== undefined) req.project.name = name;
  if (description !== undefined) req.project.description = description;
  await req.project.save();
  res.json({ project: req.project });
};

const deleteProject = async (req, res) => {
  await Task.deleteMany({ project: req.project._id });
  await req.project.deleteOne();
  res.status(204).send();
};

const addMember = async (req, res) => {
  const { email, role } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw new AppError('No user with that email', 404);

  if (req.project.members.some((m) => m.user.equals(user._id))) {
    throw new AppError('User is already a member', 409);
  }

  req.project.members.push({ user: user._id, role });
  await req.project.save();
  await req.project.populate('members.user', 'name email');
  res.status(201).json({ project: req.project });
};

const updateMemberRole = async (req, res) => {
  const member = req.project.members.find(
    (m) => m.user.toString() === req.params.userId
  );
  if (!member) throw new AppError('Member not found', 404);
  if (member.role === 'owner') {
    throw new AppError("The owner's role cannot be changed", 400);
  }

  member.role = req.body.role;
  await req.project.save();
  await req.project.populate('members.user', 'name email');
  res.json({ project: req.project });
};

const removeMember = async (req, res) => {
  const member = req.project.members.find(
    (m) => m.user.toString() === req.params.userId
  );
  if (!member) throw new AppError('Member not found', 404);
  if (member.role === 'owner') {
    throw new AppError('The owner cannot be removed', 400);
  }

  req.project.members = req.project.members.filter(
    (m) => m.user.toString() !== req.params.userId
  );
  await req.project.save();
  await req.project.populate('members.user', 'name email');
  res.json({ project: req.project });
};

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  updateMemberRole,
  removeMember,
};