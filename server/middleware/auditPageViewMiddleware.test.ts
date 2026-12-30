import { EventEmitter } from 'events'
import type { Request, Response } from 'express'
import auditPageView from './auditPageViewMiddleware'
import AuditService, { AuditOutcome } from '../services/auditService'

describe('auditPageViewMiddleware', () => {
  let auditService: AuditService
  let req: Request
  let res: Response & EventEmitter
  let next: jest.Mock

  beforeEach(() => {
    auditService = { auditPageView: jest.fn().mockResolvedValue(undefined) } as unknown as AuditService
    req = { id: 'request-id' } as unknown as Request
    res = Object.assign(new EventEmitter(), {
      locals: { user: { username: 'USER1' } },
      statusCode: 200,
    }) as unknown as Response & EventEmitter
    next = jest.fn()
  })

  it('sends ATTEMPT and calls next', async () => {
    await auditPageView(auditService, 'HOMEPAGE')(req, res, next)

    expect(auditService.auditPageView).toHaveBeenCalledWith({
      page: 'HOMEPAGE',
      username: 'USER1',
      requestId: 'request-id',
      outcome: AuditOutcome.ATTEMPT,
    })
    expect(next).toHaveBeenCalledWith()
  })

  it('sends SUCCESS when the response finishes with a 2xx/3xx status', async () => {
    await auditPageView(auditService, 'HOMEPAGE')(req, res, next)
    res.emit('finish')

    expect(auditService.auditPageView).toHaveBeenCalledWith(expect.objectContaining({ outcome: AuditOutcome.SUCCESS }))
  })

  it('sends FAILURE when the response finishes with an error status', async () => {
    res.statusCode = 500
    await auditPageView(auditService, 'HOMEPAGE')(req, res, next)
    res.emit('finish')

    expect(auditService.auditPageView).toHaveBeenCalledWith(expect.objectContaining({ outcome: AuditOutcome.FAILURE }))
  })

  it('passes the error to next if the ATTEMPT audit fails', async () => {
    const error = new Error('audit down')
    auditService.auditPageView = jest.fn().mockRejectedValue(error)
    await auditPageView(auditService, 'HOMEPAGE')(req, res, next)

    expect(next).toHaveBeenCalledWith(error)
  })
})
