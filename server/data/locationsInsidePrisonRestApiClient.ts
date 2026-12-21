import { RestClient, asSystem, AuthenticationClient } from '@ministryofjustice/hmpps-rest-client'
import type EstablishmentRollSummary from '../services/interfaces/establishmentRollService/EstablishmentRollSummary'
import { LocationsInsidePrisonApiClient, PrisonConfiguration } from './interfaces/locationsInsidePrisonApiClient'
import LocationsApiLocation from './interfaces/prisonHierarchyDto'
import config from '../config'
import logger, { warnLevelLogger } from '../../logger'

export default class LocationsInsidePrisonRestApiClient extends RestClient implements LocationsInsidePrisonApiClient {
  constructor(authenticationClient: AuthenticationClient) {
    super(
      'Locations Inside Prison API',
      config.apis.locationsInsidePrisonApi,
      config.production ? warnLevelLogger : logger,
      authenticationClient,
    )
  }

  getTopLevelResidentialLocations(prisonId: string, username: string): Promise<LocationsApiLocation[]> {
    return this.get<LocationsApiLocation[]>(
      { path: `/locations/prison/${prisonId}/residential-first-level` },
      asSystem(username),
    )
  }

  // The homepage waits for the calls below and can do without them, so they are not retried

  getPrisonConfiguration(prisonId: string, username: string): Promise<PrisonConfiguration | null> {
    return this.get<PrisonConfiguration | null>(
      {
        path: `/prison-configuration/${prisonId}`,
        retries: 0,
        errorHandler: (path, method, error) => {
          if (error.responseStatus === 404) return null
          return this.handleError(path, method, error)
        },
      },
      asSystem(username),
    )
  }

  getPrisonRollCountSummary(prisonId: string, username: string): Promise<EstablishmentRollSummary> {
    return this.get<EstablishmentRollSummary>(
      { path: `/prison/roll-count/${prisonId}/summary`, retries: 0 },
      asSystem(username),
    )
  }
}
