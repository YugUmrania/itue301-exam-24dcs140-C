import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import ParcelCard from '../components/ParcelCard';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled'
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [reloadKey, setReloadKey] = useState(0);
  const [cancelError, setCancelError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  useEffect(() => {
    let active = true;

    async function loadParcels() {
      setLoading(true);
      setError('');

      try {
        const payload = await apiRequest('/parcels/my', { token });

        if (active) {
          setParcels(payload.parcels || []);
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

        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadParcels();

    return () => {
      active = false;
    };
  }, [token, reloadKey, logout, navigate]);

  const filteredParcels = parcels.filter(
    (parcel) => statusFilter === 'All' || parcel.status === statusFilter
  );

  async function handleCancel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);

    if (!parcel) {
      return;
    }

    const confirmed = window.confirm(
      `Cancel parcel ${parcel.trackingId}? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setCancelError('');
    setCancellingId(trackingId);

    try {
      const payload = await apiRequest(`/parcels/${parcel._id}/cancel`, {
        method: 'PATCH',
        token
      });

      setParcels((current) =>
        current.map((item) =>
          item._id === payload.parcel._id ? payload.parcel : item
        )
      );
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      setCancelError(requestError.message || 'Unable to cancel this parcel.');
    } finally {
      setCancellingId('');
    }
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <span className="eyebrow">Your shipments</span>
          <h1>My parcels</h1>
          <p>Track every parcel, filter by status, and cancel bookings when needed.</p>
        </div>
        <div className="heading-actions">
          <label className="inline-filter">
            <span>Status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status === 'All' ? 'All statuses' : status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {cancelError && <div className="alert alert-error">{cancelError}</div>}

      {loading ? (
        <Spinner label="Loading your parcels…" />
      ) : error ? (
        <div className="alert alert-error">
          {error}
          <button
            type="button"
            className="btn btn-ghost btn-sm alert-action"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="empty-state">
          <span aria-hidden="true">📦</span>
          <h2>No parcels found</h2>
          <p>
            {parcels.length === 0
              ? 'Book your first parcel to see it here.'
              : 'No parcels match the selected status filter.'}
          </p>
        </div>
      ) : (
        <>
          <div className="results-bar">
            <span>
              Showing <strong>{filteredParcels.length}</strong> of{' '}
              <strong>{parcels.length}</strong> parcels
            </span>
            {cancellingId && <span className="muted">Cancelling {cancellingId}…</span>}
          </div>

          <div className="parcel-grid">
            {filteredParcels.map((parcel) => (
              <ParcelCard
                key={parcel._id}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={handleCancel}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
