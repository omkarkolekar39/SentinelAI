import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import './ProfileDropdown.css';

function ProfileDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();

  return (
    <div className="profile-dropdown">
      <button className="profile-dropdown__trigger" onClick={() => setIsOpen((value) => !value)} type="button">
        <span className="profile-dropdown__avatar">{user?.username?.slice(0, 1)?.toUpperCase() || 'U'}</span>
        <span>{user?.username || 'User'}</span>
      </button>
      {isOpen ? (
        <div className="profile-dropdown__menu">
          <div className="profile-dropdown__identity">
            <strong>{user?.username}</strong>
            <span>{user?.role}</span>
          </div>
          <Link className="profile-dropdown__link" to="/profile">
            Security Settings
          </Link>
          <Link className="profile-dropdown__link" to="/dashboard">
            Go to Dashboard
          </Link>
          <button className="profile-dropdown__logout" onClick={logout} type="button">
            Logout
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default ProfileDropdown;
