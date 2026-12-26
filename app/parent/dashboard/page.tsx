import { formatDatabaseError } from '../../../lib/supabaseErrors';
import { loadParentDashboardData } from '../../../lib/loadParentDashboard';
import ParentDashboardView from '../../../components/parent/ParentDashboardView';

function rethrowIfNextNavigation(error: unknown) {
  if (typeof error === 'object' && error !== null && 'digest' in error) {
    const digest = String((error as { digest?: unknown }).digest);
    if (digest.includes('NEXT_REDIRECT') || digest.includes('NEXT_NOT_FOUND')) {
      throw error;
    }
  }
}

type ParentDashboardPageProps = {
  searchParams: Promise<{ view?: string }>;
};

export default async function ParentDashboardPage({ searchParams }: ParentDashboardPageProps) {
  const { view } = await searchParams;
  let data: Awaited<ReturnType<typeof loadParentDashboardData>> | null = null;
  let errorMessage: string | null = null;

  try {
    data = await loadParentDashboardData(view);
  } catch (error) {
    rethrowIfNextNavigation(error);
    errorMessage = formatDatabaseError(error instanceof Error ? error.message : null);
  }

  if (errorMessage) {
    return (
      <section className="rounded-[2rem] border border-red-200 bg-red-50 p-8 text-red-900 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
        <h1 className="text-2xl font-semibold">Could not load parent dashboard</h1>
        <p className="mt-2 text-sm">{errorMessage}</p>
      </section>
    );
  }

  return <ParentDashboardView {...data!} view={view} />;
}