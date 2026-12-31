import { Request, RequestHandler, Response } from 'express'
import { Role } from '../enums/role'
import config from '../config'
import { userHasRoles } from '../utils/utils'
import ContentfulService from '../services/contentfulService'
import EstablishmentRollService from '../services/establishmentRollService'
import ServiceData from './ServiceData'
import HmppsCache from '../middleware/hmppsCache'
import { WhatsNewData } from '../data/interfaces/whatsNewData'
import logger from '../../logger'
import EstablishmentRollSummary from '../services/interfaces/establishmentRollService/EstablishmentRollSummary'

/**
 * Parse requests for homepage routes and orchestrate response
 */
export default class HomepageController {
  constructor(
    private readonly contentfulService: ContentfulService,
    private readonly establishmentRollService: EstablishmentRollService,
    private readonly serviceData: ServiceData,
    private readonly whatsNewCache: HmppsCache<WhatsNewData>,
    private readonly outageBannerCache: HmppsCache<string>,
  ) {}

  public displayHomepage(): RequestHandler {
    return async (req, res) => {
      const { activeCaseLoadId } = res.locals.user
      const userHasPrisonCaseLoad =
        Boolean(activeCaseLoadId) &&
        activeCaseLoadId !== '' &&
        activeCaseLoadId !== 'CADM_I' &&
        activeCaseLoadId !== 'ZZGHI'

      // Search Section
      const errors = req.flash('errors')

      const userHasGlobal = userHasRoles([Role.GlobalSearch], res.locals.user.userRoles)
      const searchViewAllUrl = activeCaseLoadId
        ? `${config.serviceUrls.digitalPrisons}/prisoner-search?keywords=&location=${activeCaseLoadId}`
        : ''

      // Outage Banner - filtered to active caseload if banner has been marked for specific prisons
      // Whats new Section - filtered to active caseload if post has been marked for specific prisons
      const [outageBanner, { showServicesOutage, services }, whatsNewData, todayData] = await Promise.all([
        this.outageBannerCache.wrap('outageBanner', () =>
          this.contentfulService.getOutageBanner(activeCaseLoadId, config.environment),
        ),
        this.serviceData.getServiceData(res),
        this.whatsNewCache.wrap(`whatsNew__${activeCaseLoadId}`, () =>
          this.contentfulService.getWhatsNewPosts(1, 3, 0, activeCaseLoadId),
        ),
        userHasPrisonCaseLoad ? this.getTodayData(req, res) : null,
      ])

      res.render('pages/index', {
        errors,
        userHasGlobal,
        searchViewAllUrl,
        services,
        globalPreset: !!errors?.length && userHasGlobal,
        todayData,
        whatsNewPosts: whatsNewData.whatsNewPosts,
        outageBanner,
        userHasPrisonCaseLoad,
        showServicesOutage,
      })
    }
  }

  /** The rest of the homepage is still useful without these figures, so a failure must not stop it from loading */
  private async getTodayData(req: Request, res: Response): Promise<EstablishmentRollSummary | null> {
    const { activeCaseLoadId, username } = res.locals.user
    try {
      return await this.establishmentRollService.getEstablishmentRollSummary(
        req.middleware.clientToken,
        activeCaseLoadId,
        username,
      )
    } catch (error) {
      logger.error(error, `Failed to retrieve roll figures for: ${activeCaseLoadId}`)
      return null
    }
  }

  public search(): RequestHandler {
    return async (req, res) => {
      const { searchType, name, location } = req.body ?? {}

      if (searchType === undefined || searchType === 'local') {
        return res.redirect(
          `${config.serviceUrls.digitalPrisons}/prisoner-search?keywords=${name}&location=${location}`,
        )
      }
      // Else 'global'
      if (!name?.trim()) {
        req.flash('errors', { text: 'Enter a prisoner’s name, prison number, PNC number or CRO number', href: '#name' })
        return res.redirect('/')
      }
      return res.redirect(`${config.serviceUrls.digitalPrisons}/global-search/results?searchText=${name}`)
    }
  }
}
