import { Router } from 'express'
import { Schema, model } from 'mongoose'
import { z } from 'zod'
import { User } from '../../models/User.js'
import { asyncHandler, requireAuthContext } from '../../lib/http.js'
import { AppError } from '../../lib/AppError.js'
import { authenticate } from '../../middleware/authenticate.js'
import { requireTrustedOrigin } from '../../middleware/requireTrustedOrigin.js'

const messageSchema = new Schema(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 2000 },
  },
  { timestamps: true },
)
messageSchema.index({ sender: 1, recipient: 1, createdAt: -1 })
messageSchema.index({ recipient: 1, sender: 1, createdAt: -1 })
const Message = model('Message', messageSchema)

const router = Router()
router.use(authenticate)

async function findRecipient(username: string, userId: string) {
  const recipient = await User.findOne({
    username: username.toLowerCase(),
    status: 'active',
  }).select('_id username')
  if (!recipient) throw new AppError(404, 'User not found.')
  if (recipient.id === userId) throw new AppError(400, 'Choose another user.')
  return recipient
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { userId } = requireAuthContext(req)
    const [sent, received] = await Promise.all([
      Message.distinct('recipient', { sender: userId }),
      Message.distinct('sender', { recipient: userId }),
    ])
    const users = await User.find({ _id: { $in: [...sent, ...received] } })
      .select('username')
      .sort('username')
    res.json({ data: users.map((user) => ({ username: user.username })) })
  }),
)

router.get(
  '/:username',
  asyncHandler(async (req, res) => {
    const { userId } = requireAuthContext(req)
    const recipient = await findRecipient(String(req.params.username), userId)
    const data = await Message.find({
      $or: [
        { sender: userId, recipient: recipient._id },
        { sender: recipient._id, recipient: userId },
      ],
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .lean()
    res.json({
      data: data.reverse().map((message) => ({
        id: String(message._id),
        text: message.text,
        mine: String(message.sender) === userId,
        createdAt: message.createdAt,
      })),
    })
  }),
)

router.post(
  '/:username',
  requireTrustedOrigin,
  asyncHandler(async (req, res) => {
    const { userId } = requireAuthContext(req)
    const recipient = await findRecipient(String(req.params.username), userId)
    const { text } = z
      .object({ text: z.string().trim().min(1).max(2000) })
      .strict()
      .parse(req.body)
    const message = await Message.create({
      sender: userId,
      recipient: recipient._id,
      text,
    })
    res
      .status(201)
      .json({
        data: {
          id: message.id,
          text: message.text,
          mine: true,
          createdAt: message.createdAt,
        },
      })
  }),
)

export default router
