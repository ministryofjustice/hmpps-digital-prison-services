import { NextFunction, Request, RequestHandler, Response } from 'express'
import AuditService, { AuditOutcome } from '../services/auditService'
import logger from '../../logger'

export default function auditPageView(auditService: AuditService, page: string): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const auditBase = { page, username: res.locals.user.username, requestId: req.id }

    try {
      await auditService.auditPageView({ ...auditBase, outcome: AuditOutcome.ATTEMPT })
    } catch (error) {
      return next(error)
    }

    res.on('finish', () => {
      const outcome = res.statusCode < 400 ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE
      auditService
        .auditPageView({ ...auditBase, outcome })
        .catch(error => logger.error(`Failed to send ${page} page view audit`, error))
    })

    return next()
  }
}
