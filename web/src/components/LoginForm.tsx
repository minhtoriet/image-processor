import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api';

export default function LoginForm({ onSwitch }: { onSwitch: () => void }) {
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(email, password);
        } catch (err) {
            setError(err instanceof ApiError && err.status === 401
                ? 'Wrong email or password.'
                : 'Could not log in. Try again.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="container auth">
            <form className="panel" onSubmit={handleSubmit}>
                <div className="panel-heading">Log in</div>
                <div className="panel-body">
                    {error && <p className="alert alert-danger" role="alert">{error}</p>}
                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <input id="email" className="form-control" type="email" autoComplete="email"
                            value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input id="password" className="form-control" type="password" autoComplete="current-password"
                            value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                            {loading ? 'Logging in...' : 'Log in'}
                        </button>
                    </div>
                    <p>No account yet? <button type="button" className="btn btn-link" onClick={onSwitch}>Register</button></p>
                </div>
            </form>
        </div>
    );
}
