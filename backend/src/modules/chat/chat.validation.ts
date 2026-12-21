import { z } from 'zod'
import { usernameParamSchema } from '../users/user.validation.js'

export const chatUsernameSchema = usernameParamSchema
export const sendMessageSchema = z
  .object({
    text: z.string().trim().min(1).max(2000),
  })
  .strict()
