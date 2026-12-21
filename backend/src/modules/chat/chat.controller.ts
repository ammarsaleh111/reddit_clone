import type { RequestHandler } from 'express'
import { asyncHandler, requireAuthContext } from '../../lib/http.js'
import { listConversations, listMessages, sendMessage } from './chat.service.js'
import { chatUsernameSchema, sendMessageSchema } from './chat.validation.js'

export const listConversationsController: RequestHandler = asyncHandler(
  async (req, res) => {
    const { userId } = requireAuthContext(req)
    res.json({ data: await listConversations(userId) })
  },
)

export const listMessagesController: RequestHandler = asyncHandler(
  async (req, res) => {
    const { userId } = requireAuthContext(req)
    const { username } = chatUsernameSchema.parse(req.params)
    res.json({ data: await listMessages(userId, username) })
  },
)

export const sendMessageController: RequestHandler = asyncHandler(
  async (req, res) => {
    const { userId } = requireAuthContext(req)
    const { username } = chatUsernameSchema.parse(req.params)
    const { text } = sendMessageSchema.parse(req.body)
    res.status(201).json({ data: await sendMessage(userId, username, text) })
  },
)
