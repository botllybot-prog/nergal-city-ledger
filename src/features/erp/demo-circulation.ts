import { type ERPData, type RecordRow, type Movement, value } from './model';
import { stageLabels, internalForwardUnits, repliesOf, boxesOfBook } from './mail-rules';

/** Session-only simulation. No Cloud client, credentials, or real-record writes. */
export function startDemoCirculation(data: ERPData): ERPData {
  const records = data.records.map(book => book.kind === 'book' ? patch(book, { stage: 'registry_in', type: 'مذكرة', department: stageLabels['registry_in'] ?? '', status: 'قيد الإجراء', reply_number: value(book, 'number'), reply_date: value(book, 'date') }) : book);
  return { ...data, records, signatures: [], movements: records.filter(r => r.kind === 'book').map(book => movement(book.id, 'registry_in', null, 'sample-' + book.id, book.created_at, records)) };
}
function patch(book: RecordRow, fields: Record<string, string>): RecordRow {
  const payload = book.payload && typeof book.payload === 'object' && !Array.isArray(book.payload) ? book.payload : {};
  return { ...book, payload: { ...payload, ...fields } };
}
function movement(bookId: string, stage: string, unit: string | null, id: string, at: string, records: RecordRow[]): Movement {
  return { id, book_id: bookId, station: stage, unit_id: unit, actor_id: null, entered_at: at, left_at: null, seen_at: null, department: unit ? records.find(r => r.id === unit)?.name ?? unit : stageLabels[stage] ?? stage };
}
export function demoPending(data: ERPData, book: RecordRow) {
  return data.movements.filter(m => m.book_id === book.id && m.station === value(book, 'stage') && !m.left_at);
}
export function demoCanAct(data: ERPData, book: RecordRow, box: string) {
  return boxesOfBook(book, data.movements).includes(box);
}
export function demoSigningKey(data: ERPData, book: RecordRow, unit: string) {
  return `demo:${demoPending(data, book).find(m => value(book, 'stage') !== 'unit' || m.unit_id === unit)?.id ?? 'closed'}`;
}
export function demoDocument(data: ERPData, book: RecordRow, unit: string) {
  return value(book, 'stage') === 'unit' ? repliesOf(book, data.records).find(r => value(r, 'unit_id') === unit) : book;
}
export function demoSigned(data: ERPData, book: RecordRow, unit: string) {
  const doc = demoDocument(data, book, unit);
  return Boolean(doc && data.signatures.some(s => s.book_id === doc.id && s.kind === 'signature' && s.user_id === demoSigningKey(data, book, unit)));
}
export type DemoAction =
  | { type: 'create'; subject: string; body: string; number: string; date: string; source: string }
  | { type: 'reply'; bookId: string; unit: string; body: string; number: string; date: string }
  | { type: 'ink'; bookId: string; unit: string; image: string; signer: string; kind: 'signature' | 'margin' }
  | { type: 'transfer'; bookId: string; unit: string; targets: string[]; outNumber: string; outDate: string };
export function applyDemoAction(data: ERPData, action: DemoAction): ERPData {
  const at = new Date().toISOString(); const id = () => crypto.randomUUID();
  if (action.type === 'create') {
    if (![action.subject, action.body, action.number, action.date, action.source].every(v => v.trim())) throw new Error('أكمل بيانات المذكرة.');
    const book: RecordRow = { id: id(), kind: 'book', name: action.subject.trim(), sector_id: null, created_at: at, payload: { stage: 'registry_in', type: 'مذكرة', body: action.body, number: action.number, reply_number: action.number, date: action.date, reply_date: action.date, source: action.source, department: stageLabels['registry_in'] ?? '', status: 'قيد الإجراء' } };
    return { ...data, records: [...data.records, book], movements: [...data.movements, movement(book.id, 'registry_in', null, id(), at, data.records)] };
  }
  const book = data.records.find(r => r.id === action.bookId && r.kind === 'book');
  if (!book) throw new Error('المذكرة غير موجودة في التجربة.');
  const stage = value(book, 'stage'); const pending = demoPending(data, book);
  if (!pending.length || (stage === 'unit' && !pending.some(m => m.unit_id === action.unit))) throw new Error('انتهى إجراء هذه الجهة.');
  if (action.type === 'reply') {
    if (stage !== 'unit' || !action.body.trim() || !action.number.trim() || !action.date) throw new Error('أكمل نص الإجابة ورقمها وتاريخها.');
    if (demoSigned(data, book, action.unit)) throw new Error('الإجابة الموقعة ثابتة ولا يمكن تعديلها.');
    const existing = demoDocument(data, book, action.unit);
    const unit = data.records.find(r => r.id === action.unit);
    const answer: RecordRow = { id: existing?.id ?? id(), kind: 'book', name: `جواب: ${book.name}`, sector_id: null, created_at: existing?.created_at ?? at, payload: { parent_id: book.id, unit_id: action.unit, stage: 'reply', type: 'مذكرة', body: action.body, reply_number: action.number, reply_date: action.date, source: unit?.name ?? '', from_box: action.unit } };
    return { ...data, records: existing ? data.records.map(r => r.id === existing.id ? answer : r) : [...data.records, answer] };
  }
  if (action.type === 'ink') {
    if (!action.signer.trim() || !action.image.startsWith('data:image/png')) throw new Error('أدخل اسم الموقّع وارسم على الشاشة.');
    const doc = demoDocument(data, book, action.unit);
    if (!doc) throw new Error('احفظ الإجابة قبل التوقيع أو الملاحظات.');
    if (action.kind === 'signature' && demoSigned(data, book, action.unit)) throw new Error('تم اعتماد التوقيع لهذه الخطوة.');
    const documents = stage === 'director_sign' ? [doc, ...repliesOf(book, data.records)] : [doc];
    return { ...data, signatures: [...data.signatures, ...documents.map(d => ({ id: id(), book_id: d.id, user_id: demoSigningKey(data, book, action.unit), signer_name: action.signer.trim(), image: action.image, kind: action.kind, created_at: at }))] };
  }
  if (!demoSigned(data, book, action.unit)) throw new Error('وقّع على الشاشة قبل التحويل.');
  let next = ''; let targets: string[] = [];
  if (stage === 'registry_in') next = 'director';
  else if (stage === 'director') {
    const allowed = new Set(internalForwardUnits(data.records.filter(r => r.kind === 'sector' || r.kind === 'department')).map(r => r.id));
    targets = [...new Set(action.targets)];
    if (!targets.length || targets.some(t => !allowed.has(t))) throw new Error('اختر قسماً أو قطاعاً معنيّاً واحداً على الأقل.');
    next = 'unit';
  } else if (stage === 'unit') next = pending.length === 1 ? 'director_sign' : 'unit';
  else if (stage === 'director_sign') next = 'registry_out';
  else if (stage === 'registry_out') {
    if (!action.outNumber.trim() || !action.outDate) throw new Error('أدخل رقم وتاريخ الصادر قبل الأرشفة.');
    next = 'archived';
  } else throw new Error('لا يمكن تحويل المذكرة من هذه المرحلة.');
  const movements = data.movements.map(m => pending.some(p => p.id === m.id) && (stage !== 'unit' || m.unit_id === action.unit) ? { ...m, left_at: at } : m);
  if (next === 'unit' && stage === 'director') movements.push(...targets.map(t => movement(book.id, next, t, id(), at, data.records)));
  else if (next !== 'unit' && next !== 'archived') movements.push(movement(book.id, next, null, id(), at, data.records));
  const department = next === 'unit' ? movements.filter(m => m.book_id === book.id && m.station === 'unit' && !m.left_at).map(m => m.department).join('، ') : stageLabels[next] ?? '';
  return { ...data, movements, records: data.records.map(r => r.id === book.id ? patch(r, { stage: next, department, status: next === 'archived' ? 'مكتمل' : 'قيد الإجراء', ...(next === 'archived' ? { out_number: action.outNumber.trim(), out_date: action.outDate } : {}) }) : next === 'archived' && value(r, 'parent_id') === book.id ? patch(r, { out_number: action.outNumber.trim(), out_date: action.outDate }) : r) };
}
