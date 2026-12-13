const { createTask, listTasks } = require('../controllers/taskController');
const { createTaskSchema } = require('../validators/taskSchemas');
const express = require('express');
const {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  updateMemberRole,
  removeMember,
} = require('../controllers/projectController');
const { protect } = require('../middleware/auth');
const projectAccess = require('../middleware/projectAccess');
const validate = require('../middleware/validate');
const {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  updateMemberSchema,
} = require('../validators/projectSchemas');

const router = express.Router();
router.use(protect);

router
  .route('/')
  .post(validate(createProjectSchema), createProject)
  .get(listProjects);

router
  .route('/:id')
  .get(projectAccess(), getProject)
  .put(projectAccess('owner'), validate(updateProjectSchema), updateProject)
  .delete(projectAccess('owner'), deleteProject);

router.post(
  '/:id/members',
  projectAccess('owner'),
  validate(addMemberSchema),
  addMember
);
router.patch(
  '/:id/members/:userId',
  projectAccess('owner'),
  validate(updateMemberSchema),
  updateMemberRole
);
router.delete('/:id/members/:userId', projectAccess('owner'), removeMember);
router
  .route('/:id/tasks')
  .post(projectAccess('owner', 'member'), validate(createTaskSchema), createTask)
  .get(projectAccess(), listTasks);
module.exports = router;