import { MacroDashboard } from '../components/dashboard/MacroDashboard';
import { AguaWidget } from '../components/dashboard/AguaWidget';
import './DashboardPage.css';

export function DashboardPage() {
  return (
    <div className="dashboard-pagina">
      <MacroDashboard />
      <AguaWidget />
    </div>
  );
}
