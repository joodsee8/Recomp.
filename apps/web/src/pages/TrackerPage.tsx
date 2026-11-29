import { useState } from 'react';
import { SelectorDia } from '../components/workout/SelectorDia';
import { SesionTracker } from '../components/workout/SesionTracker';
import { AgregarAlimentoPropioForm } from '../components/dashboard/AgregarAlimentoPropioForm';
import type { DiaDeRutinaResuelto } from '../types/api';

export function TrackerPage() {
  const [dia, setDia] = useState<DiaDeRutinaResuelto | null>(null);

  return (
    <div className="tracker-pagina" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {!dia ? (
        <>
          <h1>Tracker</h1>
          <h2 style={{ marginTop: 'var(--space-2)', marginBottom: 'var(--space-5)' }}>Elige el día de hoy</h2>
          <SelectorDia onDiaListo={setDia} />
        </>
      ) : (
        <SesionTracker dia={dia} onSesionGuardada={() => {}} onCambiarDia={() => setDia(null)} />
      )}

      {/* El buscador de alimentos (AgregarAlimentoForm) consulta GET /alimentos
          en cada búsqueda, así que un alimento propio recién creado aparece
          ahí sin más: no hay lista local que refrescar. */}
      <AgregarAlimentoPropioForm />
    </div>
  );
}
