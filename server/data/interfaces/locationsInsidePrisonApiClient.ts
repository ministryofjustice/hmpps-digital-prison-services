import type EstablishmentRollSummary from '../../services/interfaces/establishmentRollService/EstablishmentRollSummary'
import LocationsApiLocation from './prisonHierarchyDto'

export interface PrisonConfiguration {
  prisonId: string
  /** Whether the prison uses the residential locations service, rather than NOMIS, for its locations */
  resiLocationServiceActive: 'ACTIVE' | 'INACTIVE'
}

export interface LocationsInsidePrisonApiClient {
  getTopLevelResidentialLocations(prisonId: string, username: string): Promise<LocationsApiLocation[]>
  /** Resolves to null if the prison has no configuration */
  getPrisonConfiguration(prisonId: string, username: string): Promise<PrisonConfiguration | null>
  getPrisonRollCountSummary(prisonId: string, username: string): Promise<EstablishmentRollSummary>
}
