import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().min(1, 'ID parameter is required'),
});

export const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
});
