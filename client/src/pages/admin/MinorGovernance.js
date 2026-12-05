import React, { useEffect, useState } from 'react';
import { admin as adminApi } from '../../services/api';
import toast from 'react-hot-toast';
import BackButton from '../../components/BackButton';

/*
 * Minor governance — the DPDP-facing read surface: which accounts are minors,
 * whether their guardian consent is recorded and fresh, what they spent today,
 * and the policy constants the server is enforcing. Read-only by design:
 * protection settings live in authPolicy + route gates, not here — no "toggle
 * a child's rights" button exists in this building.
 */
const bandLabel = { minor: '13–17 · guardian rules', under13: 'under 13 · cannot order' };

export default function MinorGovernance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .governanceMinors()
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e.response?.data?.message || 'Could not load governance'))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div style={{ padding: 80, textAlign: 'center' }}>
        <div className="spinner" />
      </div>
    );
  const p = data?.policy || {};
  const minors = data?.minors || [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      <div className="container page-wrapper" style={{ width: '100%' }}>
        <BackButton />
        <span className="eyebrow">Governance</span>
        <h1 style={{ fontSize: '26px', fontWeight: 700, margin: '6px 0 4px' }}>Minor accounts & consent</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: '0 0 22px', maxWidth: '64ch' }}>
          Accounts under 18 and the protections applied to them, straight from the server's live policy — not a document
          describing intentions.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 14,
            marginBottom: 26,
          }}
        >
          {[
            ['Daily order cap (minors)', p.minorDailySpendLimit ? `₹${p.minorDailySpendLimit}` : '—'],
            ['Consent validity (days)', p.consentValidDays ?? '—'],
            ['Under-13 signups', p.under13SignupAllowed ? 'allowed (⚠)' : 'refused'],
            ['Contact lenses for minors', p.contactLensForMinors ? 'allowed (⚠)' : 'blocked'],
            ['Marketing to minors', p.marketingForMinors ? 'allowed (⚠)' : 'off'],
            ['Face analysis for minors', p.biometricsForMinors ? 'allowed (⚠)' : 'blocked'],
          ].map(([k, v]) => (
            <div key={k} className="card" style={{ padding: 18 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-light)' }}>{k}</div>
              <div className="kpi-num" style={{ fontSize: 16, marginTop: 6, fontWeight: 600 }}>
                {v}
              </div>
            </div>
          ))}
        </div>

        <div className="card" style={{ overflowX: 'auto' }}>
          {minors.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-secondary)' }}>
              No minor accounts on record. The moment one signs up (with guardian consent) it appears here.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr>
                  {['Name', 'Age band', 'Guardian consent', 'Spent today', 'Status'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--border)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {minors.map((m) => (
                  <tr key={m.id}>
                    <td style={{ padding: 12, borderBottom: '1px solid var(--border-light)' }}>
                      <strong>{m.name}</strong>
                      <div className="mono-sub" style={{ color: 'var(--text-light)', fontSize: 11.5 }}>
                        {m.email}
                      </div>
                    </td>
                    <td style={{ padding: 12, borderBottom: '1px solid var(--border-light)' }}>
                      {bandLabel[m.band] || m.band}
                    </td>
                    <td style={{ padding: 12, borderBottom: '1px solid var(--border-light)' }}>
                      {m.consent ? (
                        <span className="badge badge-success">
                          {new Date(m.consent.at).toLocaleDateString()} · {m.consent.channel}
                        </span>
                      ) : (
                        <span className="badge badge-danger">missing</span>
                      )}
                    </td>
                    <td className="kpi-num" style={{ padding: 12, borderBottom: '1px solid var(--border-light)' }}>
                      ₹{m.todaySpend}
                    </td>
                    <td
                      style={{
                        padding: 12,
                        borderBottom: '1px solid var(--border-light)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {m.band === 'under13'
                        ? 'orders blocked'
                        : m.consent
                          ? 'orders allowed (capped)'
                          : 'awaiting consent'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
