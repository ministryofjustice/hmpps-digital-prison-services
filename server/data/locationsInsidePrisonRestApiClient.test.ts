import nock from 'nock'
import { AuthenticationClient } from '@ministryofjustice/hmpps-rest-client'
import config from '../config'
import LocationsInsidePrisonRestApiClient from './locationsInsidePrisonRestApiClient'
import LocationsApiLocation from './interfaces/prisonHierarchyDto'
import { prisonEstablishmentRollSummaryMock } from '../mocks/prisonRollCountSummaryMock'

describe('LocationsInsidePrisonRestApiClient', () => {
  let fakeApi: nock.Scope
  let client: LocationsInsidePrisonRestApiClient
  let authenticationClient: jest.Mocked<AuthenticationClient>

  const username = 'test-user'
  const token = 'system-token'

  beforeEach(() => {
    fakeApi = nock(config.apis.locationsInsidePrisonApi.url)

    authenticationClient = {
      getToken: jest.fn().mockResolvedValue(token),
    } as unknown as jest.Mocked<AuthenticationClient>

    client = new LocationsInsidePrisonRestApiClient(authenticationClient)
  })

  afterEach(() => {
    jest.resetAllMocks()
    nock.cleanAll()
  })

  afterAll(() => {
    nock.restore()
  })

  const mockSuccessfulGet = <T>(url: string, response: T) => {
    fakeApi.get(url).matchHeader('authorization', `Bearer ${token}`).reply(200, response)
  }

  describe('getTopLevelResidentialLocations', () => {
    it('should return data from API', async () => {
      const prisonId = 'MDI'

      const mockResponse: LocationsApiLocation[] = [
        {
          locationType: 'type',
          locationId: '123',
          locationCode: 'A',
          localName: 'Wing A',
          level: 1,
          status: 'ACTIVE',
          fullLocationPath: 'A',
          subLocations: [],
        } as LocationsApiLocation,
      ]

      mockSuccessfulGet(`/locations/prison/${prisonId}/residential-first-level`, mockResponse)

      const result = await client.getTopLevelResidentialLocations(prisonId, username)

      expect(result).toEqual(mockResponse)
      expect(authenticationClient.getToken).toHaveBeenCalled()
    })
  })

  describe('getPrisonConfiguration', () => {
    it('should return data from API', async () => {
      const configuration = { prisonId: 'LEI', resiLocationServiceActive: 'ACTIVE' }
      mockSuccessfulGet('/prison-configuration/LEI', configuration)

      await expect(client.getPrisonConfiguration('LEI', username)).resolves.toEqual(configuration)
      expect(authenticationClient.getToken).toHaveBeenCalledWith(username)
    })

    it('should return null if the prison has no configuration', async () => {
      fakeApi.get('/prison-configuration/LEI').reply(404)

      await expect(client.getPrisonConfiguration('LEI', username)).resolves.toBeNull()
    })

    it('should throw other errors', async () => {
      fakeApi.get('/prison-configuration/LEI').reply(403)

      await expect(client.getPrisonConfiguration('LEI', username)).rejects.toMatchObject({ responseStatus: 403 })
    })
  })

  describe('getPrisonRollCountSummary', () => {
    it('should return data from API', async () => {
      mockSuccessfulGet('/prison/roll-count/LEI/summary', prisonEstablishmentRollSummaryMock)

      await expect(client.getPrisonRollCountSummary('LEI', username)).resolves.toEqual(
        prisonEstablishmentRollSummaryMock,
      )
      expect(authenticationClient.getToken).toHaveBeenCalledWith(username)
    })

    it('should not retry', async () => {
      fakeApi.get('/prison/roll-count/LEI/summary').reply(504)
      mockSuccessfulGet('/prison/roll-count/LEI/summary', prisonEstablishmentRollSummaryMock)

      await expect(client.getPrisonRollCountSummary('LEI', username)).rejects.toMatchObject({ responseStatus: 504 })
    })
  })
})
