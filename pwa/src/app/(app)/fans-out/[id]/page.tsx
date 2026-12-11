import FansOutTrendClient from './PageClient';
import { capStaticParams } from '@/lib/staticExportParams';

export const dynamicParams = true;
export function generateStaticParams() {
  return capStaticParams('id');
}

/** One Fans-Out trend: why it is trending and every post in it. */
export default function FansOutTrendPage() {
  return <FansOutTrendClient />;
}
