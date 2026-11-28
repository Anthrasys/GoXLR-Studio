import { Check, Minus, Headphones, Radio } from 'lucide-react';
import { INPUT_DEVICES, OUTPUT_DEVICES, type MixerStatus, type OutputDevice } from '../types/goxlr';

interface RoutingPageProps {
  mixer: MixerStatus;
  send: (command: Record<string, unknown>) => Promise<unknown>;
}

export function RoutingPage({ mixer, send }: RoutingPageProps) {
  const { router, levels } = mixer;

  return (
    <div className="stack-md">
      <div className="page-header">
        <div>
          <h1 className="page-title">Matrice de Routing Audio</h1>
          <p className="page-subtitle">
            Décide précisément quelles sources (Entrées) sont envoyées vers chaque bus (Sorties).
          </p>
        </div>

        <div className="row">
          <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Headphones size={14} color="var(--accent-cyan)" />
            Écoute Casque (Monitor) :
          </span>
          <select
            className="studio-select"
            aria-label="Bus écouté au casque"
            value={levels.output_monitor}
            onChange={(e) => send({ SetMonitorMix: e.target.value as OutputDevice })}
          >
            {OUTPUT_DEVICES.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="card" style={{ overflowX: 'auto' }}>
        <div className="card-header">
          <h2 className="card-title">
            <Radio size={16} color="var(--accent-cyan)" aria-hidden="true" />
            Entrées → Sorties
          </h2>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Astuce SM7B : garde <strong>Micro SM7B → Chat Mic</strong> et <strong>Broadcast Mix</strong> actifs ; active <strong>Casque</strong> seulement si tu veux le retour vocal direct.
          </span>
        </div>

        <table className="routing-table">
          <thead>
            <tr>
              <th>Entrée \ Sortie</th>
              {OUTPUT_DEVICES.map((out) => (
                <th key={out.key}>{out.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {INPUT_DEVICES.map((inp) => (
              <tr key={inp.key}>
                <td style={{ fontWeight: 600, padding: '0 8px', whiteSpace: 'nowrap' }}>
                  {inp.label}
                </td>
                {OUTPUT_DEVICES.map((out) => {
                  const active = Boolean(router[inp.key]?.[out.key]);
                  return (
                    <td key={out.key}>
                      <button
                        type="button"
                        className={`routing-cell-btn ${active ? 'routed' : ''}`}
                        aria-pressed={active}
                        aria-label={`Router ${inp.label} vers ${out.label}`}
                        onClick={() => send({ SetRouter: [inp.key, out.key, !active] })}
                      >
                        {active ? (
                          <>
                            <Check size={15} aria-hidden="true" />
                            <span>ON</span>
                          </>
                        ) : (
                          <Minus size={14} aria-hidden="true" />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
