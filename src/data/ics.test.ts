import { describe, it, expect } from 'vitest'
import { parseIcs } from './ics'
const wrap = (b: string) => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n' + b + '\r\nEND:VCALENDAR'
describe('ics', () => {
  it('reads a UTC event with escaped text and folded lines', () => {
    const [e] = parseIcs(wrap('BEGIN:VEVENT\r\nUID:a1\r\nSUMMARY:Maths\\, paper 1\r\nDTSTART:20270115T043000Z\r\nDTEND:20270115T063000Z\r\nEND:VEVENT'))
    expect(e.title).toBe('Maths, paper 1'); expect(e.start).toBe(Date.UTC(2027, 0, 15, 4, 30)); expect(e.end - e.start).toBe(2 * 3600000); expect(e.allDay).toBe(false)
  })
  it('reads all-day and zone times', () => {
    const r = parseIcs(wrap('BEGIN:VEVENT\r\nUID:b\r\nSUMMARY:Holiday\r\nDTSTART;VALUE=DATE:20270301\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:c\r\nSUMMARY:Class\r\nDTSTART;TZID=Asia/Kolkata:20270302T100000\r\nDTEND;TZID=Asia/Kolkata:20270302T110000\r\nEND:VEVENT'))
    expect(r[0].allDay).toBe(true); expect(r[1].start).toBe(Date.UTC(2027, 2, 2, 4, 30))
  })
  it('expands a weekly repeat with a count and skips cancelled events', () => {
    const r = parseIcs(wrap('BEGIN:VEVENT\r\nUID:d\r\nSUMMARY:Study group\r\nDTSTART:20270104T100000Z\r\nDTEND:20270104T110000Z\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:e\r\nSTATUS:CANCELLED\r\nSUMMARY:x\r\nDTSTART:20270105T100000Z\r\nEND:VEVENT'), Date.UTC(2027, 0, 1))
    expect(r.length).toBe(4); expect(r[1].start - r[0].start).toBe(7 * 86400000); expect(new Set(r.map(x => x.uid)).size).toBe(4)
  })
})
