export default function LoginLoading() {
  return (
    <section className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-4 py-12">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-brand-900" aria-hidden />
      <p className="sr-only">Loading sign-in page</p>
    </section>
  );
}