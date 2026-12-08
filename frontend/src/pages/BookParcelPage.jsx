import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

function calculateCharge(weightKg, serviceType) {
  const weight = Number(weightKg);

  if (!Number.isFinite(weight) || weight < 0.1) {
    return 0;
  }

  const base = 50 + 20 * weight;
  return Math.round(base * (serviceType === 'express' ? 1.5 : 1));
}

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [hubError, setHubError] = useState('');
  const [form, setForm] = useState({
    originHubId: '',
    destinationCity: '',
    weightKg: '2',
    serviceType: 'standard'
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [booking, setBooking] = useState(null);

  const estimatedCharge = calculateCharge(form.weightKg, form.serviceType);
  const selectedHub = hubs.find((hub) => hub._id === form.originHubId);

  useEffect(() => {
    let active = true;

    async function loadHubs() {
      setLoadingHubs(true);
      setHubError('');

      try {
        const payload = await apiRequest('/hubs', { token });

        if (!active) {
          return;
        }

        const nextHubs = payload.hubs || [];
        setHubs(nextHubs);
        setForm((previous) => ({
          ...previous,
          originHubId:
            previous.originHubId ||
            nextHubs.find((hub) => hub.isOperational)?._id ||
            ''
        }));
      } catch (requestError) {
        if (!active) {
          return;
        }

        if (requestError.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        setHubError('Unable to load hubs. Please try again.');
      } finally {
        if (active) {
          setLoadingHubs(false);
        }
      }
    }

    loadHubs();

    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  function handleChange(event) {
    const { name, value } = event.target;
    setBooking(null);
    setFormError('');
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setFormError('');
    setBooking(null);

    try {
      const payload = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: JSON.stringify({
          originHubId: form.originHubId,
          destinationCity: form.destinationCity.trim(),
          weightKg: Number(form.weightKg),
          serviceType: form.serviceType
        })
      });

      setBooking(payload.parcel);
      setForm((previous) => ({
        ...previous,
        destinationCity: '',
        weightKg: '2',
        serviceType: 'standard'
      }));
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const detail = requestError.payload?.errors?.join(' ');
      setFormError(detail || requestError.message || 'Parcel booking failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <span className="eyebrow">New shipment</span>
          <h1>Book a parcel</h1>
          <p>Choose a hub, enter the destination and we will calculate the charge.</p>
        </div>
        <Link to="/my-parcels" className="btn btn-ghost">View my parcels</Link>
      </section>

      {booking && (
        <div className="alert alert-success booking-success">
          <div>
            <strong>Parcel booked successfully.</strong>
            <p>
              Tracking ID <code>{booking.trackingId}</code> · Charge{' '}
              <strong>{currency.format(booking.charge)}</strong>
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn-primary btn-sm">
            Track parcel
          </Link>
        </div>
      )}

      {formError && <div className="alert alert-error">{formError}</div>}

      {loadingHubs ? (
        <Spinner label="Loading hubs…" />
      ) : hubError ? (
        <div className="alert alert-error">
          {hubError}
          <button
            type="button"
            className="btn btn-ghost btn-sm alert-action"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="booking-grid">
          <form className="panel form-stack" onSubmit={handleSubmit}>
            <div>
              <span className="eyebrow">Shipment details</span>
              <h2>Where is it going?</h2>
            </div>

            <label className="field">
              <span>Origin hub</span>
              <select
                name="originHubId"
                value={form.originHubId}
                onChange={handleChange}
                required
              >
                <option value="" disabled>Select an origin hub</option>
                {hubs.map((hub) => (
                  <option
                    key={hub._id}
                    value={hub._id}
                    disabled={!hub.isOperational}
                  >
                    {hub.name} · {hub.city}
                    {!hub.isOperational ? ' (not operational)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Destination city</span>
              <input
                type="text"
                name="destinationCity"
                value={form.destinationCity}
                onChange={handleChange}
                placeholder="e.g. Mumbai"
                maxLength={80}
                required
              />
            </label>

            <div className="form-row">
              <label className="field">
                <span>Weight (kg)</span>
                <input
                  type="number"
                  name="weightKg"
                  value={form.weightKg}
                  onChange={handleChange}
                  min="0.1"
                  max="30"
                  step="0.1"
                  required
                />
              </label>

              <label className="field">
                <span>Service type</span>
                <select
                  name="serviceType"
                  value={form.serviceType}
                  onChange={handleChange}
                  required
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express (1.5×)</option>
                </select>
              </label>
            </div>

            <div className="charge-preview">
              <div>
                <span className="eyebrow">Estimated charge</span>
                <strong>{currency.format(estimatedCharge)}</strong>
              </div>
              <p>
                ₹50 base + ₹20/kg
                {form.serviceType === 'express' ? ' × 1.5 express multiplier' : ''}
              </p>
            </div>

            <button className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Booking parcel…' : 'Book parcel'}
            </button>
          </form>

          <aside className="panel summary-panel">
            <span className="eyebrow">Live summary</span>
            <h2>Shipment overview</h2>

            <dl className="summary-list">
              <div>
                <dt>Origin</dt>
                <dd>{selectedHub ? `${selectedHub.name}, ${selectedHub.city}` : '—'}</dd>
              </div>
              <div>
                <dt>Destination</dt>
                <dd>{form.destinationCity || '—'}</dd>
              </div>
              <div>
                <dt>Weight</dt>
                <dd>{form.weightKg ? `${form.weightKg} kg` : '—'}</dd>
              </div>
              <div>
                <dt>Service</dt>
                <dd className="service-value">
                  {form.serviceType}
                  {form.serviceType === 'express' && (
                    <span className="express-tag">EXPRESS</span>
                  )}
                </dd>
              </div>
              <div className="summary-total">
                <dt>Payable now</dt>
                <dd>{currency.format(estimatedCharge)}</dd>
              </div>
            </dl>

            <p className="muted small">
              The server recalculates this charge before saving the parcel, so
              the amount shown here is an estimate only.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
