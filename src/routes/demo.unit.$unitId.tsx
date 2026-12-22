import { createFileRoute, Link } from '@tanstack/react-router';
import { Mailbox } from '@/features/erp/mailbox';
import { useDemoERP } from '@/features/erp/demo-context';
import { applyDemoAction, demoCanAct } from '@/features/erp/demo-circulation';
import { REGISTRY } from '@/features/erp/mail-rules';

export const Route = createFileRoute('/demo/unit/$unitId')({
  head: () => ({ meta: [
    { title: 'بريد الجهة التجريبي | فرع توزيع كهرباء أطراف نينوى' },
    { name: 'description', content: 'صفحة مستقلة لكل قسم وقطاع لتجربة الوارد والإحالة والإجابة والتوقيع دون حساب.' },
    { property: 'og:title', content: 'بريد الأقسام والقطاعات | كهرباء أطراف نينوى' },
    { property: 'og:description', content: 'تجربة إجراءات الكتب الرسمية بصفحات منفصلة للجهات.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }),
  component: Page,
});
function Page() {
  const { unitId } = Route.useParams();
  const sample = useDemoERP();
  if (!sample) return <Link to="/">العودة إلى لوحة الفرع</Link>;
  return <Mailbox data={sample.data} box={unitId} demo={{ onAction: action => {
    if (action.type === 'create') {
      if (unitId !== REGISTRY) throw new Error('تبدأ دورة الكتاب الرسمي في الإدارية الوارد.');
    } else {
      const book = sample.data.records.find(r => r.id === action.bookId);
      if (!book || !demoCanAct(sample.data, book, unitId)) throw new Error('هذه المذكرة ليست الآن في بريد هذه الجهة.');
      if (unitId !== REGISTRY && unitId !== 'director' && action.unit !== unitId) throw new Error('كل جهة تكتب إجابتها وتوقعها من صفحتها.');
    }
    const updated = applyDemoAction(sample.data, action);
    sample.setData(updated);
    return action.type === 'create' ? updated.records[updated.records.length - 1]?.id ?? '' : action.bookId;
  } }}/>;
}
