import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import Spinner from './components/Spinner';
import BookParcelPage from './pages/BookParcelPage';
import LoginPage from './pages/LoginPage';
import MyParcelsPage from './pages/MyParcelsPage';
import NotFoundPage from './pages/NotFoundPage';

// Route-based code split: AgentPanel is only downloaded when /agent is opened.
const AgentPanel = lazy(() => import('./pages/AgentPanel'));

export default function App() {
  return (
    <div className="app-shell">
      <NavBar />

      <main className="app-main container">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookParcelPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-parcels"
            element={
              <ProtectedRoute>
                <MyParcelsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agent"
            element={
              <ProtectedRoute requiredRole="agent">
                <Suspense
                  fallback={
                    <div className="panel">
                      <Spinner label="Loading agent tools…" />
                    </div>
                  }
                >
                  <AgentPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="app-footer container">
        <span>SwiftParcel · ITUE301 Advanced Web Development Frameworks</span>
        <span>React + Express + MongoDB</span>
      </footer>
    </div>
  );
}
