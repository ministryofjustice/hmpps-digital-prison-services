import type CaseLoad from '@ministryofjustice/hmpps-connect-dps-components/dist/types/CaseLoad'

export const mockCaseload = (caseLoadId: string, description: string, currentlyActive = true): CaseLoad => ({
  caseLoadId,
  description,
  type: 'INST',
  caseloadFunction: 'GENERAL',
  currentlyActive,
})

export const caseloadLEI = mockCaseload('LEI', 'Leeds (HMP)')
export const caseloadMDI = mockCaseload('MDI', 'Moorland (HMP & YOI)')
