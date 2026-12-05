import type { LocalsExtension } from '@ministryofjustice/hmpps-prison-permissions-lib'
import type { PrisonUser } from '../../interfaces/hmppsUser'

export default {}

declare module 'express-session' {
  // Declare that the session will potentially contain these additional fields
  interface SessionData {
    returnTo: string
    prisonerNumberImagesPermitted: string[]
  }
}

export declare global {
  namespace Express {
    interface User extends Partial<PrisonUser> {
      username: string
      token: string
      authSource: string
    }

    interface Request {
      verified?: boolean
      id: string
      middleware?: Record
      logout(done: (err: unknown) => void): void
      flash(type: string, message: unknown): number
    }

    interface Locals extends LocalsExtension {
      user: PrisonUser
    }
  }
}
