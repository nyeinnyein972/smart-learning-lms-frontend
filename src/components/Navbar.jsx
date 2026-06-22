import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { markNotificationAsRead } from '../features/notification/notificationSlice';

const Navbar = () => {
  const dispatch = useDispatch();
  const [showDropdown, setShowDropdown] = useState(false);
  
  const { list, unreadCount } = useSelector((state) => state.notification);

  const handleNotificationClick = (id) => {
    dispatch(markNotificationAsRead(id));
  };

  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '15px', background: '#333', color: '#fff' }}>
      <h2>S-LMS Logo</h2>

      {/* Notification Bell Area */}
      <div style={{ position: 'relative', cursor: 'pointer' }}>
        <div onClick={() => setShowDropdown(!showDropdown)} style={{ fontSize: '24px' }}>
          🔔 
          {unreadCount > 0 && (
            <span style={{
              position: 'absolute', top: '-5px', right: '-5px',
              background: 'red', color: 'white', borderRadius: '50%',
              padding: '2px 6px', fontSize: '12px'
            }}>
              {unreadCount}
            </span>
          )}
        </div>

        {showDropdown && (
          <div style={{
            position: 'absolute', right: 0, top: '35px', 
            background: 'white', color: 'black', width: '300px',
            boxShadow: '0px 4px 8px rgba(0,0,0,0.2)', borderRadius: '5px',
            maxHeight: '400px', overflowY: 'auto', zIndex: 1000
          }}>
            <h4 style={{ padding: '10px', margin: 0, borderBottom: '1px solid #ddd' }}>အသိပေးချက်များ</h4>
            
            {list.length === 0 ? (
              <p style={{ padding: '10px', textAlign: 'center', color: '#777' }}>Notification မရှိသေးပါ</p>
            ) : (
              list.map((noti) => (
                <div 
                  key={noti.id} 
                  onClick={() => handleNotificationClick(noti.id)}
                  style={{
                    padding: '10px',
                    borderBottom: '1px solid #eee',
                    background: noti.isRead ? 'transparent' : '#f4f7fe',
                    cursor: 'pointer'
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '14px' }}>{noti.title}</strong>
                  <span style={{ fontSize: '13px', color: '#555' }}>{noti.message}</span>
                  <small style={{ display: 'block', color: '#999', marginTop: '5px' }}>
                    {new Date(noti.createdAt).toLocaleTimeString()}
                  </small>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;