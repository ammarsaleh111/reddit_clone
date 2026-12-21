import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { requireTrustedOrigin } from '../../middleware/requireTrustedOrigin.js'
import {
  listConversationsController,
  listMessagesController,
  sendMessageController,
} from './chat.controller.js'

const router = Router()
router.use(authenticate)
router.get('/', listConversationsController)
router.get('/:username', listMessagesController)
router.post('/:username', requireTrustedOrigin, sendMessageController)

export default router
