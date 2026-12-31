import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { api, ApiError } from '../api';

export default function RegisterForm({ onSwitch }: { onSwitch: () => void }) {
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        if (password !== confirm) {
            setError('Passwords do not match.');
            return;
        }
        setLoading(true);
        try {
            await api('/users/register', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            });
            await login(email, password);
        } catch (err) {
            setError(err instanceof ApiError && err.status === 409
                ? 'Email already exists.'
                : 'Could not create account.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="container auth">
            <form className="panel" onSubmit={handleSubmit}>
                <div className="panel-heading">Register</div>
                <div className="panel-body">
                    {error && <p className="alert alert-danger" role="alert">{error}</p>}
                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <input id="email" className="form-control" type="email" autoComplete="email"
                            value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="password">Password (8+ characters)</label>
                        <input id="password" className="form-control" type="password" autoComplete="new-password"
                            value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="confirm">Confirm password</label>
                        <input id="confirm" className="form-control" type="password" autoComplete="new-password"
                            value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                            {loading ? 'Creating...' : 'Create account'}
                        </button>
                    </div>
                    <p>Already have an account? <button type="button" className="btn btn-link" onClick={onSwitch}>Log in</button></p>
                </div>
            </form>
        </div>
    );
}
