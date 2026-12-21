import { RestClientBuilder, SystemTokenRestClientBuilder } from '../data'
import { LocationsInsidePrisonApiClient } from '../data/interfaces/locationsInsidePrisonApiClient'
import { PrisonApiClient } from '../data/interfaces/prisonApiClient'
import HmppsCache from '../middleware/hmppsCache'
import EstablishmentRollSummary from './interfaces/establishmentRollService/EstablishmentRollSummary'

export default class EstablishmentRollService {
  constructor(
    private readonly prisonApiClientBuilder: RestClientBuilder<PrisonApiClient>,
    private readonly locationsInsidePrisonApiClientBuilder: SystemTokenRestClientBuilder<LocationsInsidePrisonApiClient>,
    private readonly resiLocationServiceActiveCache: HmppsCache<boolean>,
  ) {}

  /**
   * Prisons using the residential locations service get their figures from it, and the others from NOMIS.
   * The Establishment roll page chooses in the same way, so that both show the same figures.
   */
  async getEstablishmentRollSummary(
    clientToken: string,
    caseLoadId: string,
    username: string,
  ): Promise<EstablishmentRollSummary> {
    return (await this.isResiLocationServiceActive(caseLoadId, username))
      ? this.locationsInsidePrisonApiClientBuilder().getPrisonRollCountSummary(caseLoadId, username)
      : this.prisonApiClientBuilder(clientToken).getPrisonRollCountSummary(caseLoadId)
  }

  private isResiLocationServiceActive(prisonId: string, username: string): Promise<boolean> {
    return this.resiLocationServiceActiveCache.wrap(prisonId, async () => {
      const configuration = await this.locationsInsidePrisonApiClientBuilder().getPrisonConfiguration(
        prisonId,
        username,
      )
      return configuration?.resiLocationServiceActive === 'ACTIVE'
    })
  }
}
