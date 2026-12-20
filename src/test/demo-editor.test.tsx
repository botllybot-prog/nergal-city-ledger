import { fireEvent, render, screen, cleanup, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RecordEditor } from '@/features/erp/editor';
import { DEMO } from '@/features/erp/model';

const { from } = vi.hoisted(()=>({from:vi.fn()}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from}}));
afterEach(()=>{cleanup();vi.clearAllMocks();});

describe('Direct demo editing',()=>{
  it('adds a sample record without contacting Cloud or requiring an account',async()=>{
    const save=vi.fn();const done=vi.fn();
    render(<RecordEditor kind="sector" record={null} sectors={[]} onDemoSave={save} onSaved={done}/>);
    fireEvent.change(screen.getByLabelText('الاسم'),{target:{value:'قطاع تجريبي جديد'}});
    fireEvent.click(screen.getByRole('button',{name:'حفظ التغييرات'}));
    await waitFor(()=>expect(save).toHaveBeenCalledWith(expect.objectContaining({kind:'sector',name:'قطاع تجريبي جديد',id:expect.any(String)})));
    expect(from).not.toHaveBeenCalled();expect(done).toHaveBeenCalledOnce();
  });
  it('updates the same demo record and leaves the original sample unchanged',async()=>{
    const record=DEMO.records.find(item=>item.id==='s1')!;const original=record.name;const save=vi.fn();
    render(<RecordEditor kind="sector" record={record} sectors={[]} onDemoSave={save} onSaved={()=>{}}/>);
    fireEvent.change(screen.getByLabelText('الاسم'),{target:{value:'قطاع معدل للتجربة'}});
    fireEvent.click(screen.getByRole('button',{name:'حفظ التغييرات'}));
    await waitFor(()=>expect(save).toHaveBeenCalledWith(expect.objectContaining({id:record.id,name:'قطاع معدل للتجربة'})));
    expect(record.name).toBe(original);expect(from).not.toHaveBeenCalled();
  });
});