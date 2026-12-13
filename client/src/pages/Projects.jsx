import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import Navbar from '../components/Navbar';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data.projects);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/projects', { name });
      setName('');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <Navbar />
      <main className="page">
        <h2>Your projects</h2>
        <form onSubmit={create} className="row">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New project name" required />
          <button>Create</button>
        </form>
        {error && <p className="error">{error}</p>}
        {loading ? (
          <p>Loading…</p>
        ) : projects.length === 0 ? (
          <p>No projects yet. Create one above.</p>
        ) : (
          <ul className="list">
            {projects.map((p) => (
              <li key={p._id}>
                <Link to={`/projects/${p._id}`}>{p.name}</Link>
                <span className="badge">{p.myRole}</span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}