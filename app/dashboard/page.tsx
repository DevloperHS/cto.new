import DashboardClient from '@/components/DashboardClient';
import { DB } from '@/lib/db';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

const DAILY_LIMIT = 5;

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/');
  }

  const [tasks, usage] = await Promise.all([
    DB.getTasks(session.user.id),
    DB.getCurationUsage(session.user.id),
  ]);

  const usageData = {
    count: usage.count,
    limit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - usage.count),
  };

  return <DashboardClient initialTasks={tasks} initialUsage={usageData} />;
}
