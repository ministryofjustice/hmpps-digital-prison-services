import express, { Express } from 'express'
import cookieSession from 'cookie-session'
import { NotFound } from 'http-errors'

import routes from '../index'
import nunjucksSetup from '../../utils/nunjucksSetup'
import errorHandler from '../../errorHandler'
import type { Services } from '../../services'
import type { ApplicationInfo } from '../../applicationInfo'
import type { CaseLoad } from '../../data/interfaces/caseLoad'
import { Role } from '../../enums/role'
import type { PrisonUser } from '../../interfaces/hmppsUser'

jest.mock('../../applicationInfo.ts', () => {
  return {
    __esModule: true,
    default: jest.fn(() => {
      return {
        applicationName: 'test',
        buildNumber: '1',
        gitRef: 'long ref',
        gitShortHash: 'short ref',
      } as ApplicationInfo
    }),
  }
})

const caseLoad: CaseLoad = {
  caseLoadId: 'MDI',
  description: 'Moorland (HMP & YOI)',
  type: 'INST',
  caseloadFunction: 'GENERAL',
  currentlyActive: true,
}
export const user: PrisonUser = {
  userId: 'id',
  userUuid: '11111111-1111-1111-1111-111111111111',
  staffId: 487023,
  token: 'token',
  username: 'user1',
  displayName: 'First Last',
  name: 'First Last',
  activeCaseLoadId: caseLoad.caseLoadId,
  activeCaseLoad: caseLoad,
  caseLoads: [caseLoad],
  locations: [],
  showFeedbackBanner: false,
  userRoles: [`ROLE_${Role.PrisonUser}`],
  authSource: 'nomis',
}

export const flashProvider = jest.fn()

function appSetup(services: Services, production: boolean, userSupplier: () => Express.User): Express {
  const app = express()

  app.set('view engine', 'njk')

  nunjucksSetup(app)
  app.use(cookieSession({ keys: [''] }))
  app.use((req, res, next) => {
    req.user = userSupplier()
    req.flash = flashProvider
    res.locals = { user: { ...req.user } as PrisonUser }
    next()
  })
  app.use(express.json())
  app.use(express.urlencoded({ extended: true }))
  app.use(routes(services))
  app.use((_req, _res, next) => next(new NotFound()))
  app.use(errorHandler(production))

  return app
}

export function appWithAllRoutes({
  production = false,
  services = {},
  userSupplier = () => user,
}: {
  production?: boolean
  services?: Partial<Services>
  userSupplier?: () => Express.User
}): Express {
  return appSetup(services as Services, production, userSupplier)
}
