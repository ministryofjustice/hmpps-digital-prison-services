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

  // The homepage waits for the calls below, so they are only retried once

  async getPrisonConfiguration(prisonId: string, username: string): Promise<PrisonConfiguration | null> {
    try {
      return await this.get<PrisonConfiguration>(
        { path: `/prison-configuration/${prisonId}`, retries: 1 },
        asSystem(username),
      )
    } catch (error) {
      if (error.responseStatus === 404) return null
      throw error
    }
  }

  getPrisonRollCountSummary(prisonId: string, username: string): Promise<EstablishmentRollSummary> {
    return this.get<EstablishmentRollSummary>(
      { path: `/prison/roll-count/${prisonId}/summary`, retries: 1 },
      asSystem(username),
    )
  }
}
