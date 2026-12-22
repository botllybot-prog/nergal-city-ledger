import { useState } from 'react';
import { Check, PenLine, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { type ERPData, type RecordRow, value } from './model';
import { Paper, PickUnits, splitUnits, today, when } from './paper';
import { stageLabels, stageSteps, repliesOf, internalForwardUnits } from './mail-rules';
import { SignatureCanvas } from './signature';
import { MarginEditor } from './margin-editor';
import { type DemoAction, demoPending, demoSigned, demoDocument, demoCanAct } from './demo-circulation';

export function DemoOfficial({ data, book, onAction, viewingBox }: { data: ERPData; book: RecordRow | null; viewingBox?: string; onAction: (action: DemoAction) => void }) {
  const pending = book ? demoPending(data, book) : [];
  const [chosen, setChosen] = useState('');
  const unit = viewingBox && pending.some(m => m.unit_id === viewingBox) ? viewingBox : pending.some(m => m.unit_id === chosen) ? chosen : pending.find(m => m.unit_id)?.unit_id ?? '';
  const [targets, setTargets] = useState<string[]>([]);
  const [ink, setInk] = useState<'signature' | 'margin' | null>(null);
  const [signer, setSigner] = useState('');
  const [outNumber, setOutNumber] = useState(''); const [outDate, setOutDate] = useState(today());
  function act(action: DemoAction) { try { onAction(action); return true; } catch (error) { toast.error(error instanceof Error ? error.message : 'تعذر الإجراء التجريبي'); return false; } }
  if (!book) return <>
    <DialogTitle>مذكرة رسمية جديدة</DialogTitle><DialogDescription>تجربة مباشرة دون حساب. تبدأ لدى الإدارية الوارد، ثم تمر بالمدير والجهات المعنية والصادر. تُمسح عند تحديث الصفحة.</DialogDescription>
    <form className="mail-form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); const text = (key: string) => String(f.get(key) ?? ''); act({ type: 'create', subject: text('subject'), body: text('body'), number: text('number'), date: text('date'), source: text('source') }); }}>
      <label className="field">عنوان المذكرة<input name="subject" required maxLength={200}/></label>
      <label className="field">نص المذكرة<textarea name="body" required rows={5} maxLength={4000}/></label>
      <label className="field">الجهة المرسلة<input name="source" required defaultValue="الشؤون الإدارية" maxLength={150}/></label>
      <label className="field">رقم الوارد<input name="number" required defaultValue={`2026/${data.records.filter(r => r.kind === 'book' && !value(r, 'parent_id')).length + 1}`} maxLength={30}/></label>
      <label className="field">تاريخ الوارد<input name="date" type="date" required defaultValue={today()}/></label>
      <Button type="submit">حفظ المذكرة وفتح التسلسل</Button>
    </form>
  </>;
  const canAct = !viewingBox || demoCanAct(data, book, viewingBox);
  const stage = value(book, 'stage'); const signed = demoSigned(data, book, unit); const document = demoDocument(data, book, unit);
  const answers = repliesOf(book, data.records);
  const units = internalForwardUnits(data.records.filter(r => r.kind === 'sector' || r.kind === 'department'));
  const groups = splitUnits(units);
  const label = stage === 'registry_in' ? 'تحويل إلى المدير' : stage === 'director' ? 'تحويل إلى الجهات المعنية' : stage === 'unit' ? 'تحويل الإجابة إلى المدير' : stage === 'director_sign' ? 'تحويل إلى الإدارية الصادر' : 'تحويل إلى الأرشيف';
  return <>
    <DialogTitle>{book.name}</DialogTitle><DialogDescription>مذكرة رسمية تجريبية • دون بريد أو كلمة مرور • التوقيع والملاحظات مؤقتة وليست اعتماداً رسمياً.</DialogDescription>
    <ol className="flex flex-wrap gap-2 text-sm" aria-label="تسلسل المذكرة">{stageSteps.map((step, index) => <li key={step.stage} className={stage === step.stage ? 'font-bold text-primary' : 'text-muted-foreground'} aria-current={stage === step.stage ? 'step' : undefined}>{index + 1}. {step.label}{index < stageSteps.length - 1 ? ' ←' : ''}</li>)}</ol>
    <div className="mail-work">
      <div className="mail-papers"><Paper book={book} reply signatures={data.signatures.filter(s => s.book_id === book.id)} label="المذكرة الرسمية"/>{answers.map(answer => <Paper key={answer.id} book={answer} reply signatures={data.signatures.filter(s => s.book_id === answer.id)} label={`إجابة ${value(answer, 'source')}`}/>)}</div>
      <aside className="mail-side">
        <section className="mail-actions" aria-label="الإجراء المطلوب"><h3>{stageLabels[stage]}</h3>
          {!canAct && stage !== 'archived' ? <p>تم تحويل المذكرة إلى: {value(book, 'department')}. أكمل الإجراء من صفحة الجهة المستلمة.</p> : stage === 'archived' ? <p>اكتمل التسلسل وحُفظت المذكرة والإجابات في أرشيف التجربة. رقم الصادر: {value(book, 'out_number')}</p> : <>
            <p>وقّع على الشاشة قبل التحويل. يمكنك إضافة ملاحظات بخط اليد أو بالطباعة.</p>
            {stage === 'unit' && <><label className="field">الجهة التي تكتب الإجابة<select value={unit} disabled={Boolean(viewingBox)} onChange={e => { setChosen(e.target.value); setInk(null); }}>{pending.map(m => <option key={m.id} value={m.unit_id ?? ''}>{m.department}</option>)}</select></label>
              <form key={unit} className="mail-form" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); act({ type: 'reply', bookId: book.id, unit, body: String(f.get('body') ?? ''), number: String(f.get('number') ?? ''), date: String(f.get('date') ?? '') }); }}>
                <label className="field">نص الإجابة<textarea name="body" rows={4} required maxLength={4000} defaultValue={document ? value(document, 'body') : ''} disabled={signed}/></label>
                <label className="field">رقم الإجابة<input name="number" required maxLength={30} defaultValue={document ? value(document, 'reply_number') : ''} disabled={signed}/></label>
                <label className="field">تاريخ الإجابة<input name="date" type="date" required defaultValue={document ? value(document, 'reply_date') : today()} disabled={signed}/></label>
                <Button type="submit" variant="outline" disabled={signed}>حفظ الإجابة</Button>
              </form><small>تبقى المذكرة لدى الجهات الأخرى حتى تحول كل جهة إجابتها الموقعة.</small></>}
            {stage === 'director_sign' && <p>وصلت إجابات جميع الجهات. راجعها وأضف ملاحظات المدير ثم وقّع لاعتماد الإجابات في التجربة.</p>}
            {stage === 'director' && <PickUnits legend="الجهات المعنية" picked={targets} onChange={setTargets} groups={[{ label: 'الأقسام', items: groups.departments }, { label: 'القطاعات', items: groups.sectors }]}/>}
            {stage === 'registry_out' && <><label className="field">رقم الصادر<input value={outNumber} onChange={e => setOutNumber(e.target.value)} maxLength={30}/></label><label className="field">تاريخ الصادر<input type="date" value={outDate} onChange={e => setOutDate(e.target.value)}/></label></>}
            <div className="mail-buttons"><Button variant="outline" disabled={!document || signed} onClick={() => setInk('signature')}>{signed ? <Check/> : <PenLine/>}{signed ? 'تم التوقيع لهذه المرحلة' : 'التوقيع على الشاشة'}</Button><Button variant="outline" disabled={!document} onClick={() => setInk('margin')}>كتابة الملاحظات</Button></div>
            {ink && <div className="space-y-3"><label className="field">اسم الموقّع وصفته<input value={signer} maxLength={80} onChange={e => setSigner(e.target.value)}/></label>{ink === 'margin' ? <MarginEditor onSave={image => { if (act({ type: 'ink', bookId: book.id, unit, image, signer, kind: 'margin' })) setInk(null); }}/> : <SignatureCanvas onSave={image => { if (act({ type: 'ink', bookId: book.id, unit, image, signer, kind: 'signature' })) setInk(null); }}/>}<Button variant="ghost" onClick={() => setInk(null)}>إلغاء</Button></div>}
            <Button disabled={!signed || (stage === 'director' && !targets.length) || (stage === 'registry_out' && (!outNumber.trim() || !outDate))} onClick={() => { if (act({ type: 'transfer', bookId: book.id, unit, targets, outNumber, outDate })) { setInk(null); setSigner(''); } }}><Send/>{label}</Button>
            {!signed && <small>التحويل غير متاح حتى تحفظ التوقيع لهذه المرحلة.</small>}
          </>}
        </section>
        <section aria-label="حركة المذكرة"><h3>حركة المذكرة</h3><div className="movement-list">{data.movements.filter(m => m.book_id === book.id).map(m => <div key={m.id}><Check size={16}/><strong>{m.department}</strong><small>{when(m.entered_at)} • {m.left_at ? 'تم التحويل' : 'بانتظار الإجراء'}</small></div>)}</div></section>
      </aside>
    </div>
  </>;
}
