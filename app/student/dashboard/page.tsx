import { formatDatabaseError } from '../../../lib/supabaseErrors';
import { loadStudentDashboardData } from '../../../lib/loadStudentDashboard';
import StudentDashboardView from '../../../components/StudentDashboardView';

function rethrowIfNextNavigation(error: unknown) {
  if (typeof error === 'object' && error !== null && 'digest' in error) {
    const digest = String((error as { digest?: unknown }).digest);
    if (digest.includes('NEXT_REDIRECT') || digest.includes('NEXT_NOT_FOUND')) {
      throw error;
    }
  }
}

type StudentDashboardPageProps = {
  searchParams: Promise<{ view?: string }>;
};

export default async function StudentDashboardPage({ searchParams }: StudentDashboardPageProps) {
  const { view } = await searchParams;
  let data: Awaited<ReturnType<typeof loadStudentDashboardData>> | null = null;
  let errorMessage: string | null = null;

  try {
    data = await loadStudentDashboardData(view);
  } catch (error) {
    rethrowIfNextNavigation(error);
    errorMessage = formatDatabaseError(error instanceof Error ? error.message : null);
  }

  if (errorMessage) {
    return (
      <section className="rounded-[2rem] border border-red-200 bg-red-50 p-8 text-red-900 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
        <h1 className="text-2xl font-semibold">Could not load student dashboard</h1>
        <p className="mt-2 text-sm">{errorMessage}</p>
      </section>
    );
  }

  return <StudentDashboardView {...data!} view={view} />;
}