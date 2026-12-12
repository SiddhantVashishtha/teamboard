const { z } = require('zod');

const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(100),
  description: z.string().trim().max(500).optional(),
});

const updateProjectSchema = createProjectSchema.partial();

const addMemberSchema = z.object({
  email: z.email('Invalid email address'),
  role: z.enum(['member', 'viewer']).default('member'),
});

const updateMemberSchema = z.object({
  role: z.enum(['member', 'viewer']),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  updateMemberSchema,
};