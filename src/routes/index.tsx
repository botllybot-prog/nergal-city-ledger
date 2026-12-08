import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from '@/features/erp/dashboard';
import { DEMO } from '@/features/erp/model';
export const Route = createFileRoute("/")({
  head: () => ({meta:[{title:'فرع توزيع كهرباء أطراف نينوى | نظام الإدارة المتكامل'},{name:'description',content:'لوحة إدارة فرع توزيع كهرباء أطراف نينوى للكتب الرسمية والقطاعات والموظفين والآليات والتوقيع الإلكتروني.'},{property:'og:title',content:'فرع توزيع كهرباء أطراف نينوى | نظام الإدارة المتكامل'},{property:'og:description',content:'متابعة عمل الفرع والكتب الرسمية والقطاعات من لوحة موحدة.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),
  component: () => <Dashboard data={DEMO} demo />,
});
