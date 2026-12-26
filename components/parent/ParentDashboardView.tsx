import type { ParentDashboardData } from '../../lib/loadParentDashboard';
import { parentDashboardShowsFullView } from '../../lib/parentDashboardMode';
import ParentDashboardFull from './ParentDashboardFull';
import ParentTodayHome from './ParentTodayHome';

type ParentDashboardViewProps = ParentDashboardData & {
  view?: string;
};

export default function ParentDashboardView({ view, ...data }: ParentDashboardViewProps) {
  if (parentDashboardShowsFullView(view)) {
    return <ParentDashboardFull {...data} />;
  }

  return <ParentTodayHome {...data} />;
}