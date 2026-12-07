import type { PermissionsServiceInterface } from '@ministryofjustice/hmpps-prison-permissions-lib'

// eslint-disable-next-line import/prefer-default-export
export const permissionsServiceMock = (): jest.Mocked<PermissionsServiceInterface> => ({
  checkHighProfilePrisonerStatus: jest.fn().mockImplementation(() => {
    throw new Error('Expect unused')
  }),
  checkHighProfilePrisonerStatuses: jest.fn().mockResolvedValue(new Set()),
  getPrisonerDetails: jest.fn().mockImplementation(() => {
    throw new Error('Expect unused')
  }),
  getPrisonerPermissions: jest.fn().mockImplementation(() => {
    throw new Error('Expect unused')
  }),
})
