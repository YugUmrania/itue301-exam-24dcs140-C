const STATUS_MAP = {
  booked: { label: 'Booked', className: 'status-booked' },
  'in-transit': { label: 'In transit', className: 'status-transit' },
  'out-for-delivery': {
    label: 'Out for delivery',
    className: 'status-out-for-delivery'
  },
  delivered: { label: 'Delivered', className: 'status-delivered' },
  cancelled: { label: 'Cancelled', className: 'status-cancelled' }
};

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
});

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel
}) {
  const statusStyle = STATUS_MAP[status] || {
    label: status,
    className: 'status-cancelled'
  };

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <p className="eyebrow">Tracking ID</p>
          <h3>{trackingId}</h3>
        </div>
        <span className={`status-pill ${statusStyle.className}`}>
          {statusStyle.label}
        </span>
      </div>

      <div className="parcel-destination">
        <span className="route-icon" aria-hidden="true">→</span>
        <div>
          <p className="eyebrow">Destination</p>
          <strong>{destinationCity}</strong>
        </div>
      </div>

      <dl className="parcel-meta">
        <div>
          <dt>Weight</dt>
          <dd>{Number(weightKg).toFixed(1)} kg</dd>
        </div>
        <div>
          <dt>Service</dt>
          <dd className="service-value">
            {serviceType}
            {serviceType === 'express' && (
              <span className="express-tag">EXPRESS</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{statusStyle.label}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd className="charge-value">{currency.format(charge || 0)}</dd>
        </div>
      </dl>

      <div className="parcel-card-footer">
        <span className="muted">SwiftParcel courier network</span>
        {status === 'booked' && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
