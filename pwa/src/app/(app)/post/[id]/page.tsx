import PageClient from './PageClient';
import { capStaticParams } from '@/lib/staticExportParams';

// Old links and notifications point at /feed/<id>; the Feed opens one post with ?post=<id> (2026-12-02).
export const dynamicParams = true;
export function generateStaticParams() {
  return capStaticParams('id');
}

export default function Page() {
  return <PageClient />;
}
