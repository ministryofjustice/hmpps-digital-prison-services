import type { RequestHandler } from 'express'
import type CaseLoad from '@ministryofjustice/hmpps-connect-dps-components/dist/types/CaseLoad'
import logger from '../../logger'
import type { HmppsUser } from '../interfaces/hmppsUser'
import type UserService from '../services/userService'

export function ensureActiveCaseLoadSet(userService: UserService): RequestHandler {
  return async (_req, res, next) => {
    try {
      if (res.locals.user && res.locals.user.activeCaseLoad && res.locals.user.activeCaseLoadId) return next()

      if (res.locals.user && res.locals.user.caseLoads?.length) {
        const activeCaseLoad = await getActiveCaseload(res.locals.user.caseLoads, userService, res.locals.user)
        res.locals.user.activeCaseLoad = activeCaseLoad
        res.locals.user.activeCaseLoadId = activeCaseLoad?.caseLoadId
        return next()
      }

      return next(
        new Error(`User ${res.locals.user.username} has no caseloads. User is likely to have default access.`),
      )
    } catch (error) {
      logger.error(error, `Failed to initialise active case load for: ${res.locals.user && res.locals.user.username}`)
      return next(error)
    }
  }
}

async function getActiveCaseload(
  caseloads: CaseLoad[],
  userService: UserService,
  user: HmppsUser,
): Promise<CaseLoad | null> {
  const activeCaseload = caseloads.find(caseload => caseload.currentlyActive)
  if (activeCaseload) {
    return activeCaseload
  }
  const potentialCaseLoad = caseloads.find(cl => cl.caseLoadId !== '___')
  if (potentialCaseLoad) {
    logger.warn(`No active caseload set for user: ${user.username}: setting to ${potentialCaseLoad.caseLoadId}`)
    await userService.setActiveCaseload(user.token, { caseLoadId: potentialCaseLoad.caseLoadId })

    return potentialCaseLoad
  }

  return null
}

export default { ensureActiveCaseLoadSet }
