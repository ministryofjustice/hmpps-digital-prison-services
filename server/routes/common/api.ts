import { Request, RequestHandler, Response } from 'express'
import { PrisonApiClient } from '../../data/interfaces/prisonApiClient'
import { RestClientBuilder } from '../../data'
import AuditService, { AuditOutcome } from '../../services/auditService'

const placeHolderImage = '/assets/images/prisoner-profile-image.png'

export default class CommonApiRoutes {
  public constructor(
    private readonly prisonApiClientBuilder: RestClientBuilder<PrisonApiClient>,
    private readonly auditService: AuditService,
  ) {}

  public prisonerImage: RequestHandler = async (req: Request, res: Response) => {
    const { prisonerNumber } = req.params
    const { clientToken } = req.middleware
    const { prisonerNumberImagesPermitted } = req.session

    const fullSizeImage = req.query.fullSizeImage ? req.query.fullSizeImage === 'true' : false

    const auditBase = {
      username: res.locals.user.username,
      requestId: req.id,
      prisonerNumber: prisonerNumber as string,
    }
    await this.auditService.auditPrisonerImageView({ ...auditBase, outcome: AuditOutcome.ATTEMPT })

    if (!prisonerNumberImagesPermitted?.includes(prisonerNumber as string)) {
      await this.auditService.auditPrisonerImageView({ ...auditBase, outcome: AuditOutcome.FAILURE })
      return res.redirect(placeHolderImage)
    }

    try {
      const prisonApiClient = this.prisonApiClientBuilder(clientToken)
      const data = await prisonApiClient.getPrisonerImage(prisonerNumber as string, fullSizeImage)

      await this.auditService.auditPrisonerImageView({ ...auditBase, outcome: AuditOutcome.SUCCESS })

      res.set('Cache-control', 'private, max-age=86400')
      res.removeHeader('pragma')
      res.type('image/jpeg')
      return data.pipe(res)
    } catch {
      await this.auditService.auditPrisonerImageView({ ...auditBase, outcome: AuditOutcome.FAILURE })
      return res.redirect(placeHolderImage)
    }
  }
}
