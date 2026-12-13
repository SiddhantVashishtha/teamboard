const { z } = require('zod');

const STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(150),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  assignee: objectId.nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
});

const updateTaskSchema = createTaskSchema.partial();
const statusSchema = z.object({ status: z.enum(STATUSES) });

module.exports = { createTaskSchema, updateTaskSchema, statusSchema };