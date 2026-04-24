import { useEffect, useRef, useState } from 'react';

import { useNotifications } from '../../hooks/useNotifications';
import { formatDateTime } from '../../utils/formatters';
import AppIcon from './AppIcon';
import './NotificationBell.css';

function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);
  const { notifications, unreadCount, markAllAsRead, clearAllNotifications } = useNotifications();

  useEffect(() => {
    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }

    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  return (
    <div ref={menuRef} className="notification-bell">
      <button className="notification-bell__trigger" onClick={() => setIsOpen((value) => !value)} type="button">
        <AppIcon name="bell" size={18} />
        <span>Alerts</span>
        {unreadCount > 0 ? <span className="notification-bell__count">{unreadCount}</span> : null}
      </button>
      {isOpen ? (
        <div className="notification-bell__menu">
          <div className="notification-bell__header">
            <div>
              <strong>Notification Feed</strong>
              <span>{notifications.length} items</span>
            </div>
            <div className="notification-bell__bulk-actions">
              <button className="notification-bell__action" onClick={markAllAsRead} type="button">
                <AppIcon name="check" size={14} />
                Mark all read
              </button>
              <button className="notification-bell__action notification-bell__action--danger" onClick={clearAllNotifications} type="button">
                <AppIcon name="trash" size={14} />
                Delete all
              </button>
            </div>
          </div>
          <div className="notification-bell__list">
            {notifications.length ? (
              notifications.slice(0, 8).map((item) => (
                <article key={item.id} className={`notification-bell__item ${item.is_read ? '' : 'notification-bell__item--unread'}`}>
                  <strong>{item.title}</strong>
                  <p>{item.message}</p>
                  <span>{formatDateTime(item.created_at)}</span>
                </article>
              ))
            ) : (
              <div className="empty-state">No alerts yet. Upload a dataset or wait for live events.</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default NotificationBell;
