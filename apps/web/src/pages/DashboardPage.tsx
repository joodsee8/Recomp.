import { MacroDashboard } from '../components/dashboard/MacroDashboard';
import { AguaWidget } from '../components/dashboard/AguaWidget';
import { JuegoPanel } from '../components/juego/JuegoPanel';
import './DashboardPage.css';

export function DashboardPage() {
  return (
    <div className="dashboard-pagina">
      <JuegoPanel />
      <MacroDashboard />
      <AguaWidget />
    </div>
  );
}
