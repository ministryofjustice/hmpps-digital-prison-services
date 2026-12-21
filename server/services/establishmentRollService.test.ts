import EstablishmentRollService from './establishmentRollService'
import HmppsCache from '../middleware/hmppsCache'
import prisonApiClientMock from '../test/mocks/prisonApiClientMock'
import locationsInsidePrisonApiClientMock from '../test/mocks/locationsInsidePrisonApiClientMock'
import { prisonEstablishmentRollSummaryMock } from '../mocks/prisonRollCountSummaryMock'

describe('establishmentRollService', () => {
  const locationsFigures = { ...prisonEstablishmentRollSummaryMock, numCurrentPopulation: 51 }
  const prisonApiFigures = { ...prisonEstablishmentRollSummaryMock, numCurrentPopulation: 52 }

  let establishmentRollService: EstablishmentRollService

  beforeEach(() => {
    jest.resetAllMocks()
    locationsInsidePrisonApiClientMock.getPrisonRollCountSummary.mockResolvedValue(locationsFigures)
    prisonApiClientMock.getPrisonRollCountSummary.mockResolvedValue(prisonApiFigures)

    establishmentRollService = new EstablishmentRollService(
      () => prisonApiClientMock,
      () => locationsInsidePrisonApiClientMock,
      new HmppsCache<boolean>(5),
    )
  })

  const givenResiLocationServiceIs = (resiLocationServiceActive: 'ACTIVE' | 'INACTIVE') =>
    locationsInsidePrisonApiClientMock.getPrisonConfiguration.mockResolvedValue({
      prisonId: 'LEI',
      resiLocationServiceActive,
    })

  describe('getEstablishmentRollSummary', () => {
    it('should use the locations API if the prison uses the residential locations service', async () => {
      givenResiLocationServiceIs('ACTIVE')

      const summary = await establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER1')

      expect(summary).toEqual(locationsFigures)
      expect(locationsInsidePrisonApiClientMock.getPrisonConfiguration).toHaveBeenCalledWith('LEI', 'USER1')
      expect(locationsInsidePrisonApiClientMock.getPrisonRollCountSummary).toHaveBeenCalledWith('LEI', 'USER1')
      expect(prisonApiClientMock.getPrisonRollCountSummary).not.toHaveBeenCalled()
    })

    it('should use Prison API if the prison does not use the residential locations service', async () => {
      givenResiLocationServiceIs('INACTIVE')

      const summary = await establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER1')

      expect(summary).toEqual(prisonApiFigures)
      expect(prisonApiClientMock.getPrisonRollCountSummary).toHaveBeenCalledWith('LEI')
      expect(locationsInsidePrisonApiClientMock.getPrisonRollCountSummary).not.toHaveBeenCalled()
    })

    it('should use Prison API if the prison has no configuration', async () => {
      locationsInsidePrisonApiClientMock.getPrisonConfiguration.mockResolvedValue(null)

      const summary = await establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER1')

      expect(summary).toEqual(prisonApiFigures)
    })

    it('should look up the configuration once for each prison', async () => {
      givenResiLocationServiceIs('ACTIVE')

      await establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER1')
      await establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER2')
      await establishmentRollService.getEstablishmentRollSummary('token', 'MDI', 'USER2')

      expect(locationsInsidePrisonApiClientMock.getPrisonConfiguration.mock.calls).toEqual([
        ['LEI', 'USER1'],
        ['MDI', 'USER2'],
      ])
      expect(locationsInsidePrisonApiClientMock.getPrisonRollCountSummary).toHaveBeenCalledTimes(3)
    })

    it('should not guess the source of the figures if the configuration cannot be loaded, but should try again next time', async () => {
      locationsInsidePrisonApiClientMock.getPrisonConfiguration.mockRejectedValueOnce(new Error('some error'))
      await expect(establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER1')).rejects.toThrow(
        'some error',
      )
      expect(prisonApiClientMock.getPrisonRollCountSummary).not.toHaveBeenCalled()

      givenResiLocationServiceIs('ACTIVE')
      await expect(establishmentRollService.getEstablishmentRollSummary('token', 'LEI', 'USER1')).resolves.toEqual(
        locationsFigures,
      )
    })
  })
})
