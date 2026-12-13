import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import useAuth from '../hooks/useAuth';
import Navbar from '../components/Navbar';

const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'in_review', label: 'In review' },
  { value: 'done', label: 'Done' },
];

const EMPTY_TASK = { title: '', priority: 'medium', assignee: '', dueDate: '' };

export default function ProjectBoard() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [myRole, setMyRole] = useState('');
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState({ q: '', priority: '' });
  const [newTask, setNewTask] = useState(EMPTY_TASK);
  const [memberForm, setMemberForm] = useState({ email: '', role: 'member' });
  const [error, setError] = useState('');

  const loadProject = useCallback(async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data.project);
      setMyRole(res.data.myRole);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id]);

  const loadTasks = useCallback(async () => {
    try {
      const params = {};
      if (filters.q) params.q = filters.q;
      if (filters.priority) params.priority = filters.priority;
      const res = await api.get(`/projects/${id}/tasks`, { params });
      setTasks(res.data.tasks);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id, filters]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const run = async (fn) => {
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const addTask = (e) => {
    e.preventDefault();
    run(async () => {
      const body = { title: newTask.title, priority: newTask.priority };
      if (newTask.assignee) body.assignee = newTask.assignee;
      if (newTask.dueDate) body.dueDate = newTask.dueDate;
      await api.post(`/projects/${id}/tasks`, body);
      setNewTask(EMPTY_TASK);
      await loadTasks();
    });
  };

  const changeStatus = (taskId, status) =>
    run(async () => {
      await api.patch(`/tasks/${taskId}/status`, { status });
      await loadTasks();
    });

  const removeTask = (taskId) =>
    run(async () => {
      await api.delete(`/tasks/${taskId}`);
      await loadTasks();
    });

  const addMember = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post(`/projects/${id}/members`, memberForm);
      setMemberForm({ email: '', role: 'member' });
      await loadProject();
    });
  };

  const removeMember = (userId) =>
    run(async () => {
      await api.delete(`/projects/${id}/members/${userId}`);
      await loadProject();
    });

  if (!project) {
    return (
      <>
        <Navbar />
        <main className="page">
          {error ? <p className="error">{error}</p> : <p>Loading…</p>}
          <Link to="/">Back to projects</Link>
        </main>
      </>
    );
  }

  const isOwner = myRole === 'owner';
  const canEdit = isOwner || myRole === 'member';
  const canDelete = (t) => isOwner || (canEdit && t.createdBy === user.id);

  return (
    <>
      <Navbar />
      <main className="page">
        <Link to="/">← Projects</Link>
        <h2>
          {project.name} <span className="badge">{myRole}</span>
        </h2>
        {error && <p className="error">{error}</p>}

        {canEdit && (
          <form onSubmit={addTask} className="row wrap">
            <input placeholder="New task title" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} required />
            <select value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
            <select value={newTask.assignee} onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })}>
              <option value="">Unassigned</option>
              {project.members.map((m) => (
                <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
              ))}
            </select>
            <input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} />
            <button>Add task</button>
          </form>
        )}

        <div className="row wrap filters">
          <input placeholder="Search tasks" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
          <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
            <option value="">All priorities</option>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
          </select>
        </div>

        <div className="board">
          {STATUSES.map((s) => {
            const column = tasks.filter((t) => t.status === s.value);
            return (
              <section key={s.value} className="column">
                <h3>{s.label} ({column.length})</h3>
                {column.map((t) => (
                  <article key={t._id} className="card">
                    <strong>{t.title}</strong>
                    <div className="meta">
                      <span className={`badge ${t.priority}`}>{t.priority}</span>
                      {t.assignee && <span>{t.assignee.name}</span>}
                      {t.dueDate && <span>Due {new Date(t.dueDate).toLocaleDateString()}</span>}
                    </div>
                    {canEdit && (
                      <select value={t.status} onChange={(e) => changeStatus(t._id, e.target.value)}>
                        {STATUSES.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    )}
                    {canDelete(t) && (
                      <button className="danger" onClick={() => removeTask(t._id)}>Delete</button>
                    )}
                  </article>
                ))}
              </section>
            );
          })}
        </div>

        <h3>Members</h3>
        <ul className="list">
          {project.members.map((m) => (
            <li key={m.user._id}>
              {m.user.name} ({m.user.email}) <span className="badge">{m.role}</span>
              {isOwner && m.role !== 'owner' && (
                <button className="danger" onClick={() => removeMember(m.user._id)}>Remove</button>
              )}
            </li>
          ))}
        </ul>
        {isOwner && (
          <form onSubmit={addMember} className="row wrap">
            <input type="email" placeholder="Member email" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} required />
            <select value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}>
              <option value="member">member</option>
              <option value="viewer">viewer</option>
            </select>
            <button>Add member</button>
          </form>
        )}
      </main>
    </>
  );
}