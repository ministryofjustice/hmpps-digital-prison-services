import type { Readable } from 'node:stream'
import type EstablishmentRollSummary from '../../services/interfaces/establishmentRollService/EstablishmentRollSummary'
import type { LatestArrivalDateInfo } from './latestArrivalDateInfo'

export interface PrisonApiClient {
  setActiveCaseload(caseLoad: { caseLoadId: string }): Promise<void>
  getPrisonRollCountSummary(prisonId: string): Promise<EstablishmentRollSummary>
  getLatestArrivalDates(prisonerNumbers: string[]): Promise<LatestArrivalDateInfo[]>
  getPrisonerImage(offenderNumber: string, fullSizeImage: boolean): Promise<Readable>
}
