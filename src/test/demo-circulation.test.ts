import { describe, it, expect } from 'vitest';
import { DEMO, value, type ERPData } from '@/features/erp/model';
import { applyDemoAction, startDemoCirculation, demoSigned, demoCanAct } from '@/features/erp/demo-circulation';
const book = (data: ERPData) => data.records.find(r => r.id === 'b1')!;
const transfer = (data: ERPData, unit = '', targets: string[] = [], outNumber = '', outDate = '') => applyDemoAction(data, { type: 'transfer', bookId: 'b1', unit, targets, outNumber, outDate });
const sign = (data: ERPData, unit = '') => applyDemoAction(data, { type: 'ink', bookId: 'b1', unit, signer: 'مسؤول تجريبي', image: 'data:image/png;base64,test', kind: 'signature' });
const reply = (data: ERPData, unit: string) => applyDemoAction(data, { type: 'reply', bookId: 'b1', unit, body: 'أُنجزت الصيانة', number: '42', date: '2026-12-21' });
function atUnits() { let data = startDemoCirculation(DEMO); data = transfer(sign(data)); return transfer(sign(data), '', ['d1', 's1']); }
describe('Official demo circulation without accounts', () => {
  it('keeps each step on its receiving page and removes a unit after its signed answer is returned', () => {
    const incoming = startDemoCirculation(DEMO);
    expect(demoCanAct(incoming, book(incoming), 'registry')).toBe(true);
    expect(demoCanAct(incoming, book(incoming), 'director')).toBe(false);
    const director = transfer(sign(incoming));
    expect(demoCanAct(director, book(director), 'registry')).toBe(false);
    expect(demoCanAct(director, book(director), 'director')).toBe(true);
    const units = transfer(sign(director), '', ['d1', 's1']);
    expect(demoCanAct(units, book(units), 'd1')).toBe(true);
    expect(demoCanAct(units, book(units), 's1')).toBe(true);
    expect(demoCanAct(units, book(units), 's2')).toBe(false);
    expect(demoCanAct(units, book(units), 'director')).toBe(false);
    const returned = transfer(sign(reply(units, 'd1'), 'd1'), 'd1');
    expect(demoCanAct(returned, book(returned), 'd1')).toBe(false);
    expect(demoCanAct(returned, book(returned), 's1')).toBe(true);
    const completed = transfer(sign(reply(returned, 's1'), 's1'), 's1');
    expect(demoCanAct(completed, book(completed), 'director')).toBe(true);
    expect(demoCanAct(completed, book(completed), 's1')).toBe(false);
  });
  it('requires a new screen signature before every transfer and never mutates the input', () => {
    const data = startDemoCirculation(DEMO);
    expect(() => transfer(data)).toThrow('وقّع');
    const next = transfer(sign(data));
    expect(value(book(next), 'stage')).toBe('director');
    expect(demoSigned(next, book(next), '')).toBe(false);
    expect(() => transfer(next, '', ['s1'])).toThrow('وقّع');
    expect(value(book(data), 'stage')).toBe('registry_in');
    expect(DEMO.signatures).toHaveLength(0); expect(DEMO.userId).toBe('');
  });
  it('accepts only the selected departments and sectors after director signature', () => {
    const director = sign(transfer(sign(startDemoCirculation(DEMO))));
    expect(() => transfer(director)).toThrow('اختر');
    expect(() => transfer(director, '', ['registry'])).toThrow('اختر');
    expect(value(book(transfer(director, '', ['d1', 's1'])), 'stage')).toBe('unit');
  });
  it('waits for signed answers from all recipients before the director answer step', () => {
    let data = atUnits();
    expect(() => sign(data, 'd1')).toThrow('احفظ الإجابة');
    data = reply(data, 'd1'); data = sign(data, 'd1');
    expect(() => reply(data, 'd1')).toThrow('ثابتة');
    data = transfer(data, 'd1'); expect(value(book(data), 'stage')).toBe('unit');
    expect(() => transfer(data, 'd1')).toThrow('انتهى');
    data = transfer(sign(reply(data, 's1'), 's1'), 's1');
    expect(value(book(data), 'stage')).toBe('director_sign');
    expect(() => transfer(data)).toThrow('وقّع');
  });
  it('requires final director and outgoing signatures and an outgoing number/date before archive', () => {
    let data = atUnits(); for (const unit of ['d1', 's1']) data = transfer(sign(reply(data, unit), unit), unit);
    data = transfer(sign(data)); expect(value(book(data), 'stage')).toBe('registry_out');
    expect(() => transfer(data, '', [], '100', '2026-12-21')).toThrow('وقّع');
    data = sign(data); expect(() => transfer(data)).toThrow('الصادر');
    data = transfer(data, '', [], '100', '2026-12-21');
    expect(value(book(data), 'stage')).toBe('archived'); expect(value(book(data), 'out_number')).toBe('100');
    expect(data.movements.filter(m => m.book_id === 'b1' && !m.left_at)).toHaveLength(0);
    expect(() => transfer(data)).toThrow('انتهى');
  });
  it('adds immutable notes without treating notes as a signature', () => {
    const data = startDemoCirculation(DEMO);
    const next = applyDemoAction(data, { type: 'ink', bookId: 'b1', unit: '', signer: 'المدير', image: 'data:image/png;base64,note', kind: 'margin' });
    expect(next.signatures[0]?.kind).toBe('margin'); expect(data.signatures).toHaveLength(0);
    expect(() => transfer(next)).toThrow('وقّع');
  });
});
