// polls one job, shows PNG + text
import { useJob } from '../hooks/useJob';

export default function JobCard({ id }: { id: number }) {
    const { job, error } = useJob(id);

    if (error) return <p className="alert alert-danger">Job #{id}: {error}</p>;
    if (!job) return <p className="alert alert-info">Loading job #{id}...</p>;

    return (
        <div className="panel">
            <div className="panel-heading">
                <span>Job #{job.id}</span>
                <span className={`label label-${job.status.toLowerCase()}`}>{job.status}</span>
            </div>
            <div className="panel-body">
                {job.status === 'QUEUED' && <p>Waiting in queue...</p>}
                {job.status === 'PROCESSING' && <p>Processing...</p>}
                {job.status === 'FAILED' && <p>Processing failed. Try uploading again.</p>}
                {job.status === 'COMPLETED' && (
                    <>
                        {job.imageUrl && <img className="ascii" src={job.imageUrl} alt={`ASCII art for job ${job.id}`} />}
                        <div className="actions">
                            {job.imageUrl && <a className="btn" href={job.imageUrl} target="_blank" rel="noreferrer">Open PNG</a>}
                            {job.textUrl && <a className="btn" href={job.textUrl} target="_blank" rel="noreferrer">Open text</a>}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
