import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="empty-state not-found">
      <span aria-hidden="true">404</span>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist in SwiftParcel.</p>
      <Link to="/" className="btn btn-primary">Return to login</Link>
    </div>
  );
}
