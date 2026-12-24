import { Router } from 'express'
import { Services } from '../services'
import WhatsNewController from '../controllers/whatsNewController'
import auditPageView from '../middleware/auditPageViewMiddleware'

export default function whatsNewRouter(services: Services): Router {
  const router = Router()

  const whatsNewController = new WhatsNewController(services.contentfulService)

  router.get('/', auditPageView(services.auditService, 'WHATS_NEW_LIST'), whatsNewController.displayWhatsNewList())
  router.get('/:slug', auditPageView(services.auditService, 'WHATS_NEW_POST'), whatsNewController.displayWhatsNewPost())

  return router
}
