import { useState } from 'react';
import { useAuth } from './auth/AuthContext';
import AuthPage from './components/AuthPage';
import UploadForm from './components/UploadForm';
import JobCard from './components/JobCard';

export default function App() {
  const { user, loading, logout } = useAuth();

  if (loading) return <p className="container">Loading...</p>;
  if (!user) return <AuthPage />;

  return <Dashboard key={user.email} email={user.email} onLogout={logout} />;
}

// Separate component: its state is discarded on logout.
function Dashboard({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [jobIds, setJobIds] = useState<number[]>([]);

  return (
    <>
      <nav className="navbar">
        <div className="container">
          <span className="brand">ASCII Art Generator</span>
          <span>Signed in as {email}</span>
          <button type="button" className="btn" onClick={onLogout}>Log out</button>
        </div>
      </nav>
      <main className="container">
        <div className="page-header"><h1>Upload your image</h1></div>
        <UploadForm onUploaded={(id) => setJobIds((prev) => [id, ...prev])} />
        {jobIds.map((id) => <JobCard key={id} id={id} />)}
      </main>
    </>
  );
}
