import { describe, it, expect } from 'vitest';
import { dwellMinutes, DEMO } from '@/features/erp/model';
describe('branch workflow',()=>{
 it('measures exactly one hour spent in the incoming administrative department',()=>{expect(dwellMinutes('2026-11-26T04:00:00Z','2026-11-26T05:00:00Z')).toBe(60);});
 it('keeps counting the current department until it is forwarded',()=>{expect(dwellMinutes('2026-11-26T07:00:00Z',null,new Date('2026-11-26T09:00:00Z').getTime())).toBe(120);});
 it('defines the four independent branch departments',()=>{const departments=DEMO.records.filter(r=>r.kind==='department');expect(departments.map(r=>r.name)).toEqual(['قسم التجارية','قسم السيطرة والاتصالات','قسم المشاريع','قسم التخطيط والدراسات']);expect(departments.every(r=>r.sector_id===null)).toBe(true);});
 it('defines the eight sectors separately from departments',()=>{const sectors=DEMO.records.filter(r=>r.kind==='sector');expect(sectors.map(r=>r.name)).toEqual(['قطاع شمال نينوى','قطاع جنوب نينوى','قطاع غرب نينوى','قطاع سنجار','قطاع شرق نينوى','قطاع برطلة','قطاع بعشيقة','قطاع بادوش']);expect(sectors.every(r=>r.sector_id===null)).toBe(true);});
 it('keeps employee assignments linked to existing demo sectors',()=>{const sectors=new Set(DEMO.records.filter(r=>r.kind==='sector').map(r=>r.id));const employees=DEMO.records.filter(r=>r.kind==='employee');expect(employees.length).toBeGreaterThan(0);for(const employee of employees){expect(sectors.has(employee.sector_id ?? '')).toBe(true);}});
 it('keeps the example movement destination linked to an existing sector',()=>{const destination=DEMO.movements.find(m=>m.left_at===null);expect(destination).toBeDefined();expect(DEMO.records.some(r=>r.kind==='sector'&&r.name===destination?.department)).toBe(true);expect(DEMO.movements.every(m=>DEMO.records.some(r=>r.kind==='book'&&r.id===m.book_id))).toBe(true);});
});
