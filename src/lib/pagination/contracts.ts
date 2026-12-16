// Defines the shared timestamp/UUID cursor used for stable keyset pagination.
import { z } from "zod";

export const cursorSchema = z
  .object({
    created_at: z.string().datetime({ offset: true }),
    id: z.string().uuid(),
  })
  .strict();

export type Cursor = z.infer<typeof cursorSchema>;
