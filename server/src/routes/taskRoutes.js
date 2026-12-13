const express = require('express');
const { getTask, updateTask, updateStatus, deleteTask } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const taskAccess = require('../middleware/taskAccess');
const validate = require('../middleware/validate');
const { updateTaskSchema, statusSchema } = require('../validators/taskSchemas');

const router = express.Router();
router.use(protect);

router
  .route('/:taskId')
  .get(taskAccess(), getTask)
  .put(taskAccess('owner', 'member'), validate(updateTaskSchema), updateTask)
  .delete(taskAccess('owner', 'member'), deleteTask);

router.patch('/:taskId/status', taskAccess('owner', 'member'), validate(statusSchema), updateStatus);

module.exports = router;