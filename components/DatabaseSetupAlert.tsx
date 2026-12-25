import Alert from './ui/Alert';

type DatabaseSetupAlertProps = {
  message?: string | null;
};

export default function DatabaseSetupAlert({ message }: DatabaseSetupAlertProps) {
  if (!message) return null;

  return (
    <Alert variant="warning" title="Database setup required">
      <p>{message}</p>
      <ol className="mt-4 list-decimal space-y-2 pl-5">
        <li>Open your Supabase project → SQL Editor.</li>
        <li>
          Follow the ordered checklist in{' '}
          <code className="rounded bg-amber-100 px-1.5 py-0.5">supabase/PLATFORM_SETUP.md</code> (run the matching SQL
          file for your error).
        </li>
        <li>
          Teachers: open <code className="rounded bg-amber-100 px-1.5 py-0.5">/api/health/platform</code> while logged
          in to see which tables or buckets are missing.
        </li>
        <li>Refresh this page and try again.</li>
      </ol>
    </Alert>
  );
}
