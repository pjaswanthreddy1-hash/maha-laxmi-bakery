import { CustomerMenu } from '@/components/CustomerMenu';
import { readMenuData } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const menuData = await readMenuData();
  return <CustomerMenu initialData={menuData} />;
}
