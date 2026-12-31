import type { LocationsInsidePrisonApiClient } from '../../data/interfaces/locationsInsidePrisonApiClient'

const locationsInsidePrisonApiClientMock: jest.Mocked<LocationsInsidePrisonApiClient> = {
  getTopLevelResidentialLocations: jest.fn(),
  getPrisonConfiguration: jest.fn(),
  getPrisonRollCountSummary: jest.fn(),
}

export default locationsInsidePrisonApiClientMock
