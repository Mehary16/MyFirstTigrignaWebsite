/** Parents default to a lighter “This week” home; full detail via `?view=full`. */
export function parentDashboardShowsFullView(viewParam: string | undefined) {
  return viewParam === 'full';
}

export function parentDashboardHrefFull(fragment?: string) {
  const hash = fragment ? `#${fragment}` : '';
  return `/parent/dashboard?view=full${hash}`;
}