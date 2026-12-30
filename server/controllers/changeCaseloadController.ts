import { Request, RequestHandler, Response } from 'express'
import logger from '../../logger'
import config from '../config'
import { UserService } from '../services'
import { isSafeForRedirect } from '../utils/isSafeForRedirect'
import AuditService, { AuditOutcome } from '../services/auditService'

export default class ChangeCaseloadController {
  constructor(
    private readonly userService: UserService,
    private readonly auditService: AuditService,
  ) {}

  public get(): RequestHandler {
    return async (req: Request, res: Response) => {
      const {
        user: { caseLoads },
      } = res.locals

      const backUrl: string | undefined = [req.query?.backUrl, req.get('referrer')]
        .filter(isSafeForRedirect)
        .find(url => !new URL(url).pathname.match(/\/change-caseload\/?/))

      const switchNotice = req.query?.caseloadChanged === 'true'

      if (caseLoads.length <= 1) {
        return res.redirect(backUrl || '/')
      }

      const options = caseLoads.map(caseload => ({
        value: caseload.caseLoadId,
        text: caseload.description,
      }))

      return res.render('pages/changeCaseload/changeCaseload', {
        options,
        backUrl,
        switchNotice,
      })
    }
  }

  public post(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { caseLoadId, backUrl: unsafeBackUrl, caseloadChanged }: Partial<Body> = req.body
      const backUrl = isSafeForRedirect(unsafeBackUrl) ? unsafeBackUrl : '/'
      const {
        user: { token, caseLoads },
      } = res.locals
      const previousCaseLoadId: string | undefined = res.locals.user.activeCaseLoad?.caseLoadId

      const auditBase = {
        username: res.locals.user.username,
        requestId: req.id,
        caseloadId: caseLoadId,
        previousCaseLoadId,
      }
      await this.auditService.auditCaseloadChange({ ...auditBase, outcome: AuditOutcome.ATTEMPT })

      const caseloadToSet = caseLoads.find(caseload => caseload.caseLoadId === caseLoadId)

      if (!req.body.caseLoadId || !caseloadToSet) {
        await this.auditService.auditCaseloadChange({ ...auditBase, outcome: AuditOutcome.FAILURE })

        res.status(400)
        logger.error(req.originalUrl, 'Caseload ID is missing, not assigned to user, or does not exist')
        return res.render('pages/changeCaseload/error.njk', {
          url: '/change-caseload',
        })
      }

      try {
        await this.userService.setActiveCaseload(token, { caseLoadId: caseloadToSet.caseLoadId })
      } catch (error) {
        await this.auditService.auditCaseloadChange({ ...auditBase, outcome: AuditOutcome.FAILURE })
        throw error
      }

      await this.auditService.auditCaseloadChange({ ...auditBase, outcome: AuditOutcome.SUCCESS })

      if (caseloadChanged === 'true' && previousCaseLoadId && previousCaseLoadId !== caseloadToSet.caseLoadId) {
        const redirectUrl = new URL(backUrl, config.domain)
        redirectUrl.searchParams.set('caseload-switched-from', previousCaseLoadId)
        redirectUrl.searchParams.set('caseload-switched-to', caseloadToSet.caseLoadId)
        return res.redirect(redirectUrl.toString())
      }

      return res.redirect(backUrl)
    }
  }
}

interface Body {
  caseLoadId: string
  backUrl: string
  caseloadChanged: string
}
