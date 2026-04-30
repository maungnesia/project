import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Login';
import Layout from './components/Layout';
import LineBalancing from './components/LineBalancing';
import DSSResourcePlanning from './components/DSSResourcePlanning';
import OEEDashboard from './components/OEEDashboard';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('line-balancing');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>
    );
  }

  // Jika user belum terdeteksi (belum login), tampilkan komponen Login
/* if (!user) {
  return <Login />;
}
*/

  const renderPage = () => {
    switch (currentPage) {
      case 'line-balancing':
        return <LineBalancing />;
      case 'dss':
        return <DSSResourcePlanning />;
      case 'oee':
        return <OEEDashboard />;
      default:
        return <LineBalancing />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}