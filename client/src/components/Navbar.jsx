import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <Link to="/" className="brand">TeamBoard</Link>
      <div className="row">
        <span>{user?.name}</span>
        <button onClick={logout}>Log out</button>
      </div>
    </header>
  );
}