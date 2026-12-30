import { Router } from 'express'
import { Services } from '../services'
import DietaryRequirementsController from '../controllers/dietaryRequirementsController'
import auditPageView from '../middleware/auditPageViewMiddleware'

export default function dietaryRequirementsRouter(services: Services): Router {
  const router = Router()

  const dietaryRequirementsController = new DietaryRequirementsController(
    services.dietReportingService,
    services.pdfRenderingService,
    services.auditService,
  )

  router.get('/', dietaryRequirementsController.get())
  router.post('/', dietaryRequirementsController.post())
  router.get(
    '/filters',
    auditPageView(services.auditService, 'DIET_REPORT_FILTER_COUNTS'),
    dietaryRequirementsController.getFilterCounts(),
  )
  router.get('/print-all', dietaryRequirementsController.printAll())

  return router
}
