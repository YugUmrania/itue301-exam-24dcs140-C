import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [togglingId, setTogglingId] = useState('');

  useEffect(() => {
    let active = true;

    async function loadHubs() {
      setLoading(true);
      setError('');

      try {
        const payload = await apiRequest('/hubs', { token });

        if (active) {
          setHubs(payload.hubs || []);
        }
      } catch (requestError) {
        if (!active) {
          return;
        }

        if (requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        setError('Unable to load hub operations.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHubs();

    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  async function toggleHub(hubId) {
    setTogglingId(hubId);
    setError('');
    setMessage('');

    try {
      const payload = await apiRequest(`/hubs/${hubId}`, {
        method: 'PATCH',
        token
      });

      setHubs((current) =>
        current.map((hub) => (hub._id === payload.hub._id ? payload.hub : hub))
      );
      setMessage(
        `${payload.hub.name} is now ${
          payload.hub.isOperational ? 'operational' : 'not operational'
        }.`
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      setError(requestError.message || 'Unable to update hub availability.');
    } finally {
      setTogglingId('');
    }
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <span className="eyebrow">Agent workspace</span>
          <h1>Agent panel</h1>
          <p>Manage hub availability and prepare parcel status updates.</p>
        </div>
        <span className="role-badge">Agent access</span>
      </section>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Network operations</span>
            <h2>Hub availability</h2>
          </div>
          <span className="muted small">
            Changes clear the cached hub list immediately.
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading hub operations…" />
        ) : (
          <div className="hub-grid">
            {hubs.map((hub) => (
              <article key={hub._id} className="hub-card">
                <div>
                  <h3>{hub.name}</h3>
                  <p>{hub.city} · {hub.pincode}</p>
                </div>
                <span
                  className={`status-pill ${
                    hub.isOperational ? 'status-delivered' : 'status-cancelled'
                  }`}
                >
                  {hub.isOperational ? 'Operational' : 'Closed'}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={togglingId === hub._id}
                  onClick={() => toggleHub(hub._id)}
                >
                  {togglingId === hub._id
                    ? 'Updating…'
                    : hub.isOperational
                      ? 'Mark closed'
                      : 'Mark operational'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <span className="eyebrow">Status workflow</span>
        <h2>Parcel movement</h2>
        <p>
          The agent status API moves parcels forward through the following
          sequence. Backward or skipped moves are rejected.
        </p>
        <div className="flow-track">
          {FLOW.map((status, index) => (
            <div key={status} className="flow-step">
              <span>{index + 1}</span>
              <strong>{status}</strong>
            </div>
          ))}
        </div>
        <p className="muted small">
          Placeholder for the next iteration: scan a tracking ID and update
          status from this panel. The backend endpoint is already implemented.
        </p>
      </section>
    </div>
  );
}
