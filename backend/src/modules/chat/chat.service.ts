import { User } from '../../models/User.js'
import { Message } from '../../models/Message.js'
import { AppError } from '../../lib/AppError.js'

async function findRecipient(username: string, userId: string) {
  const recipient = await User.findOne({
    username: username.toLowerCase(),
    status: 'active',
  }).select('_id username')

  if (!recipient) throw new AppError(404, 'User not found.')
  if (String(recipient._id) === userId)
    throw new AppError(400, 'Choose another user.')
  return recipient
}

export async function listConversations(userId: string) {
  const [sent, received] = await Promise.all([
    Message.distinct('recipient', { sender: userId }),
    Message.distinct('sender', { recipient: userId }),
  ])
  const users = await User.find({ _id: { $in: [...sent, ...received] } })
    .select('username')
    .sort('username')
  return users.map((user) => ({ username: user.username }))
}

export async function listMessages(userId: string, username: string) {
  const recipient = await findRecipient(username, userId)
  const messages = await Message.find({
    $or: [
      { sender: userId, recipient: recipient._id },
      { sender: recipient._id, recipient: userId },
    ],
  })
    .sort({ createdAt: -1, _id: -1 })
    .limit(100)
    .lean()

  return messages.reverse().map((message) => ({
    id: String(message._id),
    text: message.text,
    mine: String(message.sender) === userId,
    createdAt: message.createdAt,
  }))
}

export async function sendMessage(
  userId: string,
  username: string,
  text: string,
) {
  const recipient = await findRecipient(username, userId)
  const message = await Message.create({
    sender: userId,
    recipient: recipient._id,
    text,
  })
  return {
    id: message.id,
    text: message.text,
    mine: true,
    createdAt: message.createdAt,
  }
}
