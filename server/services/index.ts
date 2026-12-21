import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client'
import { telemetry } from '@ministryofjustice/hmpps-azure-telemetry'
import { PermissionsService } from '@ministryofjustice/hmpps-prison-permissions-lib'
import logger from '../../logger'
import config from '../config'
import { dataAccess as initDataAccess } from '../data'
import UserService from './userService'
import ContentfulService from './contentfulService'
import EstablishmentRollService from './establishmentRollService'
import ServiceData from '../controllers/ServiceData'
import DietReportingService from './dietReportingService'
import PdfRenderingService from './pdfRenderingService'
import GotenbergRestApiClient from '../data/gotenbergApiClient'
import AuditService from './auditService'
import HmppsCache from '../middleware/hmppsCache'
import { WhatsNewData } from '../data/interfaces/whatsNewData'
import GlobalSearchService from './globalSearchService'
import PrisonerSearchService from './prisonerSearchService'
import MetricsService from './metricsService'

export const services = () => {
  const dataAccess = initDataAccess()
  const {
    applicationInfo,
    hmppsAuthClient,
    prisonApiClientBuilder,
    healthAndMedicationApiClientBuilder,
    prisonerSearchApiClientBuilder,
    locationsInsidePrisonApiClientBuilder,
  } = dataAccess

  const userService = new UserService(prisonApiClientBuilder, locationsInsidePrisonApiClientBuilder)
  const establishmentRollService = new EstablishmentRollService(
    prisonApiClientBuilder,
    locationsInsidePrisonApiClientBuilder,
    new HmppsCache<boolean>(config.cache.prisonConfigurationTtl),
  )

  const serviceData = new ServiceData()

  const apolloClient = new ApolloClient({
    cache: new InMemoryCache(),
    link: new HttpLink({
      uri: `${config.contentful.host}/content/v1/spaces/${config.contentful.spaceId}/environments/${config.contentful.environment}`,
      headers: {
        Authorization: `Bearer ${config.contentful.accessToken}`,
      },
    }),
    ssrMode: true,
    defaultOptions: {
      watchQuery: {
        fetchPolicy: 'no-cache',
      },
      query: {
        fetchPolicy: 'no-cache',
      },
    },
  })
  const gotenbergClient = new GotenbergRestApiClient(config.apis.gotenberg)

  const auditService = new AuditService(config.audit.enabled)
  const contentfulService = new ContentfulService(apolloClient)
  const dietReportingService = new DietReportingService(healthAndMedicationApiClientBuilder, prisonApiClientBuilder)
  const pdfRenderingService = new PdfRenderingService(gotenbergClient)
  const permissionsService = PermissionsService.create({
    permissionsConfig: config.apis.permissionsApi,
    prisonerSearchConfig: config.apis.prisonerSearchApi,
    authenticationClient: hmppsAuthClient,
    logger,
    telemetryClient: telemetry,
  })
  const prisonerSearchService = new PrisonerSearchService(prisonerSearchApiClientBuilder)
  const globalSearchService = new GlobalSearchService(prisonerSearchApiClientBuilder)
  const metricsService = new MetricsService()

  // Caches
  const whatsNewCache = new HmppsCache<WhatsNewData>(config.cache.whatsNewTtl)
  const outageBannerCache = new HmppsCache<string>(config.cache.outageBannerTtl)

  return {
    applicationInfo,
    auditService,
    contentfulService,
    dataAccess,
    dietReportingService,
    establishmentRollService,
    pdfRenderingService,
    permissionsService,
    prisonerSearchService,
    globalSearchService,
    serviceData,
    userService,
    whatsNewCache,
    outageBannerCache,
    metricsService,
  }
}

export type Services = ReturnType<typeof services>

export { UserService }
