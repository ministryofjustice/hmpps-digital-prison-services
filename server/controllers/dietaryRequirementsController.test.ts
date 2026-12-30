import type { Request, Response } from 'express'
import AuditService, { AuditOutcome } from '../services/auditService'
import DietReportingService from '../services/dietReportingService'
import PdfRenderingService from '../services/pdfRenderingService'
import auditServiceMock from '../test/mocks/auditServiceMock'
import DietaryRequirementsController from './dietaryRequirementsController'
import {
  mockHealthAndMedicationFiltersResponse,
  mockHealthAndMedicationResponse,
} from '../test/mocks/healthAndMedicationApiClientMock'
import { Role } from '../enums/role'
import { DietaryRequirementsQueryParams } from '../utils/generateListMetadata'
import config from '../config'

jest.mock('../config')

const mockConfig = jest.mocked(config)
mockConfig.features = {
  ...mockConfig.features,
}

describe('DietaryRequirementsController', () => {
  let controller: DietaryRequirementsController
  let dietReportingService: DietReportingService
  let pdfRenderingService: PdfRenderingService
  let auditService: AuditService

  beforeEach(() => {
    dietReportingService = {
      getDietaryRequirementsForPrison: jest.fn(async () => ({
        content: mockHealthAndMedicationResponse.content.map(v => ({ ...v, arrivalDate: new Date() })),
        metadata: mockHealthAndMedicationResponse.metadata,
      })),
      getDietaryFiltersForPrison: jest.fn(async () => mockHealthAndMedicationFiltersResponse),
    } as unknown as DietReportingService

    pdfRenderingService = {
      renderDietReport: jest.fn(),
    } as unknown as PdfRenderingService
    auditService = auditServiceMock()

    controller = new DietaryRequirementsController(dietReportingService, pdfRenderingService, auditService)
  })

  describe('get', () => {
    it('Audits that the report was viewed', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {},
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        render: jest.fn(),
      } as unknown as Response
      const handler = controller.get()
      await handler(req, res, jest.fn())

      expect(auditService.auditDietReportView).toHaveBeenNthCalledWith(1, {
        prisonId: 'LEI',
        requestId: 'abc-123',
        username: 'USER_NAME',
        outcome: AuditOutcome.ATTEMPT,
      })
      expect(auditService.auditDietReportView).toHaveBeenNthCalledWith(2, {
        prisonId: 'LEI',
        requestId: 'abc-123',
        username: 'USER_NAME',
        outcome: AuditOutcome.SUCCESS,
      })
    })

    it('Reads filter options from query parameters', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {
          personalDiet: 'KOSHER',
          foodAllergies: ['PEANUTS', 'MUSTARD'],
          location: 'DESC',
        },
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        render: jest.fn(),
      } as unknown as Response

      const expectedQuery: DietaryRequirementsQueryParams = {
        size: 25,
        personalDiet: ['KOSHER'],
        foodAllergies: ['PEANUTS', 'MUSTARD'],
        location: 'DESC',
      }

      const handler = controller.get()
      await handler(req, res, jest.fn())

      expect(dietReportingService.getDietaryRequirementsForPrison).toHaveBeenCalledWith(
        'clientToken',
        'LEI',
        expectedQuery,
      )

      expect(res.render).toHaveBeenCalledWith(
        'pages/dietaryRequirements/index',
        expect.objectContaining({
          filters: {
            foodAllergies: [
              { checked: true, count: 4, name: 'Mustard', value: 'MUSTARD' },
              { checked: true, count: 3, name: 'Peanuts', value: 'PEANUTS' },
            ],
            medicalDietaryRequirements: [{ count: 1, name: 'Coeliac (cannot eat gluten)', value: 'COELIAC' }],
            personalisedDietaryRequirements: [{ checked: true, count: 7, name: 'Kosher', value: 'KOSHER' }],
            topLocationLevel: [
              { checked: undefined, count: 1, name: 'B', value: 'B' },
              { checked: undefined, count: 1, name: 'C', value: 'C' },
              { checked: undefined, count: 1, name: 'F', value: 'F' },
            ],
            recentArrival: [
              { checked: undefined, count: 2, name: 'Arrived in the last 3 days', value: 'ARRIVED_LAST_3_DAYS' },
            ],
          },
          printQuery: 'personalDiet=KOSHER&foodAllergies=PEANUTS&foodAllergies=MUSTARD&location=DESC',
          clearAllQuery: 'location=DESC',
        }),
      )
    })

    it('Renders filters and no results message inline when filters are applied but return no results', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {
          personalDiet: 'KOSHER',
        },
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        render: jest.fn(),
      } as unknown as Response

      jest.mocked(dietReportingService.getDietaryRequirementsForPrison).mockResolvedValueOnce({
        content: [],
        metadata: {
          pageNumber: 0,
          size: 25,
          totalElements: 0,
          totalPages: 0,
          numberOfElements: 0,
          offset: 0,
          first: true,
          last: true,
        },
      })

      const handler = controller.get()
      await handler(req, res, jest.fn())

      const renderCall = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderCall.content).toEqual([])
      expect(renderCall.hasAppliedFilters).toBeTruthy()
      expect(renderCall.listMetadata.pagination.totalElements).toEqual(0)
    })

    it.each([
      {
        description: 'dietary only',
        query: { personalDiet: 'KOSHER', foodAllergies: ['PEANUTS', 'MUSTARD'] },
        expectedConstraints: [
          undefined,
          {},
          { personalisedDietaryRequirements: ['KOSHER'], foodAllergies: ['PEANUTS', 'MUSTARD'] },
          { personalisedDietaryRequirements: ['KOSHER'], foodAllergies: ['PEANUTS', 'MUSTARD'] },
        ],
      },
      {
        description: 'location only',
        query: { topLocationLevel: ['B', 'C'], recentArrival: 'true' },
        expectedConstraints: [
          undefined,
          { topLocationLevel: ['B', 'C'], recentArrival: ['true'] },
          { recentArrival: ['true'] },
          { topLocationLevel: ['B', 'C'] },
        ],
      },
      {
        description: 'both dietary and location',
        query: {
          personalDiet: 'KOSHER',
          medicalDiet: 'COELIAC',
          foodAllergies: ['PEANUTS'],
          topLocationLevel: 'B',
          recentArrival: 'true',
        },
        expectedConstraints: [
          undefined,
          { topLocationLevel: ['B'], recentArrival: ['true'] },
          {
            personalisedDietaryRequirements: ['KOSHER'],
            medicalDietaryRequirements: ['COELIAC'],
            foodAllergies: ['PEANUTS'],
            recentArrival: ['true'],
          },
          {
            personalisedDietaryRequirements: ['KOSHER'],
            medicalDietaryRequirements: ['COELIAC'],
            foodAllergies: ['PEANUTS'],
            topLocationLevel: ['B'],
          },
        ],
      },
    ])('Fetches faceted filters correctly for $description', async ({ query, expectedConstraints }) => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query,
      } as unknown as Request

      const res = {
        locals: {
          user: { username: 'USER_NAME', activeCaseLoadId: 'LEI', userRoles: [Role.DietAndAllergiesReport] },
        },
        render: jest.fn(),
      } as unknown as Response

      await controller.get()(req, res, jest.fn())

      expect(dietReportingService.getDietaryFiltersForPrison).toHaveBeenCalledTimes(4)
      expectedConstraints.forEach((constraints, index) => {
        if (constraints === undefined) {
          expect(dietReportingService.getDietaryFiltersForPrison).toHaveBeenNthCalledWith(
            index + 1,
            'clientToken',
            'LEI',
          )
        } else {
          expect(dietReportingService.getDietaryFiltersForPrison).toHaveBeenNthCalledWith(
            index + 1,
            'clientToken',
            'LEI',
            constraints,
          )
        }
      })
    })
  })

  describe('post', () => {
    it('Redirects to the diet report', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {},
        body: {
          key: 'value',
        },
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        redirect: jest.fn(),
      } as unknown as Response

      const handler = controller.post()
      await handler(req, res, jest.fn())

      expect(res.redirect).toHaveBeenCalledWith('/dietary-requirements?')
    })

    it('Correctly maintains showAll and sorting query parameters and ignores page and size', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {
          page: 2,
          size: 12,
          location: 'DESC',
          showAll: true,
        },
        body: {
          key: 'value',
        },
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        redirect: jest.fn(),
      } as unknown as Response

      const handler = controller.post()
      await handler(req, res, jest.fn())

      expect(res.redirect).toHaveBeenCalledWith('/dietary-requirements?location=DESC&showAll=true')
    })

    it('Adds filter values to query parameters', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {
          page: 2,
          size: 12,
          location: 'DESC',
          showAll: true,
        },
        body: {
          personalDiet: ['A'],
          medicalDiet: ['B'],
          foodAllergies: ['C', 'D'],
        },
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        redirect: jest.fn(),
      } as unknown as Response

      const handler = controller.post()
      await handler(req, res, jest.fn())

      expect(res.redirect).toHaveBeenCalledWith(
        '/dietary-requirements?personalDiet=A&medicalDiet=B&foodAllergies=C&foodAllergies=D&location=DESC&showAll=true',
      )
    })
  })

  describe('getFilterCounts', () => {
    const filterCountsReq = (query: Record<string, unknown> = {}) =>
      ({ middleware: { clientToken: 'clientToken' }, query }) as unknown as Request

    const filterCountsRes = () =>
      ({
        locals: { user: { username: 'USER_NAME', activeCaseLoadId: 'LEI', userRoles: [Role.DietAndAllergiesReport] } },
        json: jest.fn(),
        status: jest.fn().mockReturnThis(),
      }) as unknown as Response

    it('Returns error status on failure', async () => {
      jest.mocked(dietReportingService.getDietaryFiltersForPrison).mockRejectedValueOnce({
        status: 500,
        message: 'Internal error',
      })

      const res = filterCountsRes()
      await controller.getFilterCounts()(filterCountsReq(), res, jest.fn())

      expect(res.status).toHaveBeenCalledWith(500)
      expect(res.json).toHaveBeenCalledWith({ status: 500, error: 'Internal error' })
    })

    it.each([
      {
        description: 'no filters selected',
        query: {},
        expectedConstraints: [undefined, {}, {}, {}],
      },
      {
        description: 'dietary only',
        query: { personalDiet: ['VEGAN', 'VEGETARIAN'], foodAllergies: ['PEANUTS'] },
        expectedConstraints: [
          undefined,
          {},
          { personalisedDietaryRequirements: ['VEGAN', 'VEGETARIAN'], foodAllergies: ['PEANUTS'] },
          { personalisedDietaryRequirements: ['VEGAN', 'VEGETARIAN'], foodAllergies: ['PEANUTS'] },
        ],
      },
      {
        description: 'location + recent arrival',
        query: { topLocationLevel: 'B', recentArrival: 'true' },
        expectedConstraints: [
          undefined,
          { topLocationLevel: ['B'], recentArrival: ['true'] },
          { recentArrival: ['true'] },
          { topLocationLevel: ['B'] },
        ],
      },
      {
        description: 'all filter types combined',
        query: {
          topLocationLevel: ['A', 'B'],
          recentArrival: ['true'],
          personalDiet: ['VEGAN'],
          medicalDiet: ['COELIAC'],
          foodAllergies: ['PEANUTS'],
        },
        expectedConstraints: [
          undefined,
          { topLocationLevel: ['A', 'B'], recentArrival: ['true'] },
          {
            personalisedDietaryRequirements: ['VEGAN'],
            medicalDietaryRequirements: ['COELIAC'],
            foodAllergies: ['PEANUTS'],
            recentArrival: ['true'],
          },
          {
            personalisedDietaryRequirements: ['VEGAN'],
            medicalDietaryRequirements: ['COELIAC'],
            foodAllergies: ['PEANUTS'],
            topLocationLevel: ['A', 'B'],
          },
        ],
      },
    ])('Splits facets correctly for $description', async ({ query, expectedConstraints }) => {
      const res = filterCountsRes()
      await controller.getFilterCounts()(filterCountsReq(query), res, jest.fn())

      expect(dietReportingService.getDietaryFiltersForPrison).toHaveBeenCalledTimes(4)
      expectedConstraints.forEach((constraints, index) => {
        if (constraints === undefined) {
          expect(dietReportingService.getDietaryFiltersForPrison).toHaveBeenNthCalledWith(
            index + 1,
            'clientToken',
            'LEI',
          )
        } else {
          expect(dietReportingService.getDietaryFiltersForPrison).toHaveBeenNthCalledWith(
            index + 1,
            'clientToken',
            'LEI',
            constraints,
          )
        }
      })

      expect(res.json).toHaveBeenCalledWith({
        personalisedDietaryRequirements: mockHealthAndMedicationFiltersResponse.personalisedDietaryRequirements,
        medicalDietaryRequirements: mockHealthAndMedicationFiltersResponse.medicalDietaryRequirements,
        foodAllergies: mockHealthAndMedicationFiltersResponse.foodAllergies,
        topLocationLevel: mockHealthAndMedicationFiltersResponse.topLocationLevel,
        recentArrival: mockHealthAndMedicationFiltersResponse.recentArrival,
      })
    })
  })

  describe('printAll', () => {
    it('Audits that the print all page for the report was viewed', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {},
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        render: jest.fn(),
      } as unknown as Response
      const handler = controller.printAll()
      await handler(req, res, jest.fn())

      expect(auditService.auditDietReportPrint).toHaveBeenNthCalledWith(1, {
        prisonId: 'LEI',
        requestId: 'abc-123',
        username: 'USER_NAME',
        outcome: AuditOutcome.ATTEMPT,
      })
      expect(auditService.auditDietReportPrint).toHaveBeenNthCalledWith(2, {
        prisonId: 'LEI',
        requestId: 'abc-123',
        username: 'USER_NAME',
        outcome: AuditOutcome.SUCCESS,
      })
    })

    it('Passes active filters to the PDF rendering request', async () => {
      const req = {
        middleware: { clientToken: 'clientToken' },
        id: 'abc-123',
        query: {
          personalDiet: ['KOSHER'],
          medicalDiet: ['COELIAC'],
          foodAllergies: ['PEANUTS', 'MUSTARD'],
          topLocationLevel: ['B', 'C'],
          recentArrival: 'true',
        },
      } as unknown as Request

      const res = {
        locals: {
          user: {
            username: 'USER_NAME',
            activeCaseLoadId: 'LEI',
            userRoles: [Role.DietAndAllergiesReport],
          },
        },
        render: jest.fn(),
      } as unknown as Response
      const handler = controller.printAll()
      await handler(req, res, jest.fn())

      expect(pdfRenderingService.renderDietReport).toHaveBeenCalledWith(res, {
        footer: expect.anything(),
        content: expect.objectContaining({
          recentArrivalFilters: ['Arrived in the last 3 days'],
          locationFilters: ['B', 'C'],
          personalisedDietFilters: ['Kosher'],
          medicalDietFilters: ['Coeliac (cannot eat gluten)'],
          foodAllergiesFilters: ['Peanuts', 'Mustard'],
        }),
      })
    })
  })
})
