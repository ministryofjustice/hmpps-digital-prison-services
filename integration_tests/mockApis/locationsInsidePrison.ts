import type { SuperAgentRequest } from 'superagent'
import { stubFor, stubPing } from './wiremock'
import locationMock from '../../server/mocks/locationMock'
import PrisonHierarchyDto from '../../server/data/interfaces/prisonHierarchyDto'
import { prisonEstablishmentRollSummaryMock } from '../../server/mocks/prisonRollCountSummaryMock'

export default {
  stubLocationsInsidePrisonPing: (httpStatus = 200): SuperAgentRequest => stubPing('/locations-api', httpStatus),

  stubUserLocations: (locations: PrisonHierarchyDto[] = locationMock, prisonPattern: string = '[^/]+') => {
    return stubFor({
      request: {
        method: 'GET',
        urlPattern: `/locations-api/locations/prison/${prisonPattern}/residential-first-level`,
      },
      response: {
        status: 200,
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
        },
        jsonBody: locations.length > 0 ? locations : [],
      },
    })
  },

  stubPrisonConfiguration: ({ prisonCode = 'LEI', resiLocationServiceActive = 'ACTIVE' } = {}) => {
    return stubFor({
      request: {
        method: 'GET',
        url: `/locations-api/prison-configuration/${prisonCode}`,
      },
      response: {
        status: 200,
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
        },
        jsonBody: { prisonId: prisonCode, resiLocationServiceActive },
      },
    })
  },

  stubLocationsRollCountSummary: ({ prisonCode = 'LEI', status = 200, summary = {} } = {}) => {
    return stubFor({
      request: {
        method: 'GET',
        url: `/locations-api/prison/roll-count/${prisonCode}/summary`,
      },
      response: {
        status,
        headers: {
          'Content-Type': 'application/json;charset=UTF-8',
        },
        jsonBody: { ...prisonEstablishmentRollSummaryMock, prisonId: prisonCode, ...summary },
      },
    })
  },
}
