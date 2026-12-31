import { useState } from 'react';
import { api } from '../api';

type UploadResponse = {
    id: number;
    filename: string;
    url: string;
    createdAt: string;
};

export default function UploadForm({ onUploaded }: { onUploaded: (id: number) => void }) {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [uploaded, setUploaded] = useState('');

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setError('');
        setUploaded('');
        const form = e.currentTarget;
        const formData = new FormData(form);
        const file = formData.get('file');
        if (!(file instanceof File) || file.size === 0) {
            setError('Choose an image file first.');
            return;
        }
        setLoading(true);
        try {
            const data = await api<UploadResponse>('/images/upload', { method: 'POST', body: formData });
            setUploaded(data.filename);
            onUploaded(data.id);
            form.reset();
        } catch {
            setError('Upload failed. Try again.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <form className="panel" onSubmit={handleSubmit}>
            <div className="panel-heading">New image</div>
            <div className="panel-body">
                {error && <p className="alert alert-danger" role="alert">{error}</p>}
                {uploaded && <p className="alert alert-success" role="status">Uploaded {uploaded}</p>}
                <div className="form-group">
                    <label htmlFor="file">Image file</label>
                    <input id="file" className="form-control" type="file" name="file" accept="image/*" />
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Uploading...' : 'Upload'}
                </button>
            </div>
        </form>
    );
}
