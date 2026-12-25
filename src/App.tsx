import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import LoginPage from './features/auth/LoginPage';
import HomePage from './features/home/HomePage';

// Route-level code splitting: each feature becomes its own chunk.
const InterviewPage = lazy(() => import('./features/interview/InterviewPage'));
const LiveMapPage = lazy(() => import('./features/livemap/LiveMapPage'));
const DevicesPage = lazy(() => import('./features/devices/DevicesPage'));
const OnboardingPage = lazy(() => import('./features/onboarding/OnboardingPage'));
const PortfolioPage = lazy(() => import('./features/portfolio/PortfolioPage'));
const AuctionPage = lazy(() => import('./features/auction/AuctionPage'));
const ConceptsPage = lazy(() => import('./features/concepts/ConceptsPage'));
const CodingPage = lazy(() => import('./features/coding/CodingPage'));

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<HomePage />} />
        <Route path="interview" element={<InterviewPage />} />
        <Route path="live-map" element={<LiveMapPage />} />
        <Route path="devices" element={<DevicesPage />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="portfolio" element={<PortfolioPage />} />
        <Route path="auction" element={<AuctionPage />} />
        <Route path="concepts" element={<ConceptsPage />} />
        <Route path="coding" element={<CodingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
