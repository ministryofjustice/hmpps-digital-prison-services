import { auditService } from '@ministryofjustice/hmpps-audit-client'

const SERVICE_NAME = 'hmpps-digital-prison-services'

export enum SubjectType {
  PRISONER_ID = 'PRISONER_ID',
  SEARCH_TERM = 'SEARCH_TERM',
  USER_ID = 'USER_ID',
  REPORT_ID = 'REPORT_ID',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
}

export enum AuditOutcome {
  ATTEMPT = 'ATTEMPT',
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
}

export interface AuditEvent {
  what: string
  who: string
  correlationId: string
  subjectType: SubjectType
  subjectId?: string
  details?: object
}

export interface PrisonerSearchDetails {
  query: {
    term?: string
    alerts?: string[]
    location?: string
    view?: string
    sort?: string
    page?: number
    size?: number
    showAll?: boolean
  }
  results?: {
    prisonerNumbers: string[]
    prisonerInformationDisplayed: string[]
  }
}

export interface GlobalSearchDetails {
  query: {
    page: number
    searchText: string
    location: string
    gender: string
    referrer: string
    dateOfBirth: {
      day: string
      month: string
      year: string
    }
  }
  results?: {
    prisonerNumbers: string[]
    profileLinkedPrisonerNumbers: string[]
    profilePictureDisplayedPrisonerNumbers: string[]
    licenceLinkedPrisonerNumbers: string[]
    prisonerInformationDisplayed: string[]
  }
}

export default class AuditService {
  constructor(private readonly enabled: boolean) {}

  public async sendAuditEvent({
    what,
    who,
    correlationId,
    subjectType,
    subjectId,
    details,
  }: AuditEvent): Promise<void> {
    if (!this.enabled) return

    await auditService.sendAuditMessage({
      action: what,
      who,
      correlationId,
      subjectType,
      subjectId,
      details: JSON.stringify(details ?? {}),
      service: SERVICE_NAME,
    })
  }

  public async auditPageView({
    page,
    outcome,
    username,
    requestId,
  }: {
    page: string
    outcome: AuditOutcome
    username: string
    requestId: string
  }): Promise<void> {
    await this.sendAuditEvent({
      what: `VIEW_${page}_${outcome}`,
      who: username,
      correlationId: requestId,
      subjectType: SubjectType.NOT_APPLICABLE,
      subjectId: 'NONE',
    })
  }

  public async auditDietReportView({
    username,
    prisonId,
    requestId,
    outcome = AuditOutcome.SUCCESS,
  }: {
    username: string
    prisonId: string
    requestId: string
    outcome?: AuditOutcome
  }) {
    await this.sendAuditEvent({
      what: `VIEW_DIET_REPORT_${outcome}`,
      who: username,
      subjectId: prisonId,
      subjectType: SubjectType.REPORT_ID,
      correlationId: requestId,
    })
  }

  public async auditDietReportPrint({
    username,
    prisonId,
    requestId,
    outcome = AuditOutcome.SUCCESS,
  }: {
    username: string
    prisonId: string
    requestId: string
    outcome?: AuditOutcome
  }) {
    await this.sendAuditEvent({
      what: `PRINT_DIET_REPORT_${outcome}`,
      who: username,
      subjectId: prisonId,
      subjectType: SubjectType.REPORT_ID,
      correlationId: requestId,
    })
  }

  public async auditPrisonerSearch({
    username,
    requestId,
    searchDetails,
    outcome = AuditOutcome.SUCCESS,
  }: {
    username: string
    requestId: string
    searchDetails: PrisonerSearchDetails
    outcome?: AuditOutcome
  }) {
    await this.sendAuditEvent({
      what: `SEARCH_PRISONER_${outcome}`,
      who: username,
      correlationId: requestId,
      subjectId: searchDetails.query.term,
      subjectType: SubjectType.SEARCH_TERM,
      details: searchDetails,
    })
  }

  public async auditGlobalSearch({
    username,
    requestId,
    searchDetails,
    outcome = AuditOutcome.SUCCESS,
  }: {
    username: string
    requestId: string
    searchDetails: GlobalSearchDetails
    outcome?: AuditOutcome
  }) {
    await this.sendAuditEvent({
      what: `SEARCH_GLOBAL_PRISONER_${outcome}`,
      who: username,
      correlationId: requestId,
      subjectType: SubjectType.SEARCH_TERM,
      subjectId: searchDetails.query.searchText,
      details: searchDetails,
    })
  }

  public async auditCaseloadChange({
    username,
    requestId,
    caseloadId,
    outcome = AuditOutcome.SUCCESS,
  }: {
    username: string
    requestId: string
    caseloadId: string
    outcome?: AuditOutcome
  }) {
    await this.sendAuditEvent({
      what: `EDIT_ACTIVE_CASELOAD_${outcome}`,
      who: username,
      correlationId: requestId,
      subjectType: SubjectType.USER_ID,
      details: { caseloadId },
    })
  }

  public async auditPrisonerImageView({
    username,
    requestId,
    prisonerNumber,
    outcome = AuditOutcome.SUCCESS,
  }: {
    username: string
    requestId: string
    prisonerNumber: string
    outcome?: AuditOutcome
  }) {
    await this.sendAuditEvent({
      what: `VIEW_PRISONER_IMAGE_${outcome}`,
      who: username,
      correlationId: requestId,
      subjectType: SubjectType.PRISONER_ID,
      subjectId: prisonerNumber,
    })
  }
}
