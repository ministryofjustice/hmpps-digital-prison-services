import { endOfToday, startOfToday, subDays } from 'date-fns'
import { formatDate, formatDateISO, isRealDate, isWithinLast3Days } from './dateHelpers'

describe('formatDateISO', () => {
  it('should return an ISO-8601 date string given a valid date', () => {
    const dateStr = formatDateISO(new Date(2023, 0, 1)) // 1 Jan 2023
    expect(dateStr).toEqual('2023-01-01')
  })

  it.each([undefined, null, ''])('should return undefined given an invalid date %j', date => {
    const dateStr = formatDateISO(date as never)
    expect(dateStr).toBeUndefined()
  })
})

describe('isRealDate', () => {
  it.each([
    '1/1/2001',
    '1/01/2001',
    '01/01/2001',
    '30/11/2001',
    '30-11-2001',
    '30.11.2001',
    '30,11,2001',
    '30 11 2001',
  ])('For input %s expect real date', date => {
    expect(isRealDate(date)).toBeTruthy()
  })

  it.each([undefined, null, '', '33/11/2001', '30/14/2001', '30/11/01', 'Tuesday'])(
    'For input %j expect not real date',
    date => {
      expect(isRealDate(date)).toBeFalsy()
    },
  )
})

describe('format date', () => {
  it.each([
    ['null', null, undefined, ''],
    ['[default]', '2023-01-20', undefined, '20 January 2023'],
    ['long', '2023-01-20', 'long', '20 January 2023'],
    ['short', '2023-01-20', 'short', '20/01/2023'],
    ['full', '2023-01-20', 'full', 'Friday 20 January 2023'],
    ['medium', '2023-01-20', 'medium', '20 Jan 2023'],
  ])('%s: formatDate(%s, %s)', (_, isoDate, style: undefined | 'short' | 'full' | 'long' | 'medium', expected) => {
    expect(formatDate(isoDate, style)).toEqual(expected)
  })
})

describe('isWithinLast3Days', () => {
  it.each([
    [Date.now(), true],
    [startOfToday(), true],
    [subDays(startOfToday(), 1), true],
    [subDays(startOfToday(), 2), true],
  ])('isWithinLast3Days(%s) - true', date => {
    expect(isWithinLast3Days(date)).toBe(true)
  })

  it.each([subDays(endOfToday(), 3), new Date(2026, 1, 5)])('isWithinLast3Days(%s) - false', date => {
    expect(isWithinLast3Days(date)).toBe(false)
  })
})
