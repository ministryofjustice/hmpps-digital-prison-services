import { Router } from 'express'
import { Services } from '../services'
import ManagedPageController from '../controllers/managedPageController'
import auditPageView from '../middleware/auditPageViewMiddleware'

export default function whatsNewRouter(services: Services): Router {
  const router = Router()

  const managedPageController = new ManagedPageController(services.contentfulService)

  router.get(
    '/accessibility-statement',
    auditPageView(services.auditService, 'ACCESSIBILITY_STATEMENT'),
    managedPageController.displayManagedPage('accessibility-statement'),
  )
  router.get(
    '/privacy-policy',
    auditPageView(services.auditService, 'PRIVACY_POLICY'),
    managedPageController.displayManagedPage('privacy-policy'),
  )
  router.get(
    '/terms-and-conditions',
    auditPageView(services.auditService, 'TERMS_AND_CONDITIONS'),
    managedPageController.displayManagedPage('terms-and-conditions'),
  )
  router.get(
    '/cookies-policy',
    auditPageView(services.auditService, 'COOKIES_POLICY'),
    managedPageController.displayManagedPage('cookies-policy'),
  )

  router.use(
    '/learn-more-about-dps',
    auditPageView(services.auditService, 'LEARN_MORE_ABOUT_DPS'),
    managedPageController.displayManagedPage('learn-more-about-dps'),
  )

  return router
}
