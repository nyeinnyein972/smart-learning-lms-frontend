import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import API from '../services/api';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import PostManagementPage from './PostManagementPage';
import QuizManagementPage from './QuizManagementPage';
import QuizResultsPage from './QuizResultsPage';
import AssignmentSubmissionPage from './AssignmentSubmissionPage';
import TeacherDashboardOverview from './TeacherDashboardOverview';
import TeacherCourseManagementPage from './TeacherCourseManagementPage';

const TeacherDashboard = () => {
    const { orgSlug } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);

    const [activeTab, setActiveTab] = useState('overview');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isLoading, setIsLoading] = useState(false);

    const [notifications, setNotifications] = useState([]);
    const [showNotiDropdown, setShowNotiDropdown] = useState(false);

    const [stats, setStats] = useState({
        totalStudents: 0,
        pendingEnrollments: 0,
        totalLessons: 0,
        totalAssignments: 0
    });

    const fetchNotifications = async () => {
        if (!user || !user.id) return;
        try {
            const response = await API.get(`/notifications/user/${user.id}`);
            const sortedNotis = (response.data || []).sort((a, b) => b.id - a.id);
            setNotifications(sortedNotis);
        } catch (error) {
            console.error("Failed to fetch notifications from DB:", error);
        }
    };


    const handleDeleteNotification = async (e, notiId) => {
        e.stopPropagation();

        if (!window.confirm("Are you sure you want to delete this notification?")) return;

        try {
            await API.delete(`/notifications/delete/${notiId}`);

            setNotifications(prev => prev.filter(n => n.id !== notiId));
        } catch (error) {
            console.error("Failed to delete notification:", error);
            alert("Failed to delete notification.");
        }
    };

    useEffect(() => {
        if (!user || !user.id) return;

        const client = new Client({
            webSocketFactory: () => new SockJS('http://localhost:8080/ws'),

            onConnect: () => {
                console.log(`Connected via SockJS! Listening for Student User ID Channel: ${user.id}`);

                client.subscribe(`/user/${user.id}/topic/notifications`, (message) => {
                    const notiData = JSON.parse(message.body);
                    console.log("🎯 New Notification Arrived Real-time:", notiData);

                    setNotifications(prev => [notiData, ...prev]);

                    fetchStudentData();

                    if (Notification.permission === "granted") {
                        new Notification(notiData.title, { body: notiData.message });
                    }
                });
            },
            onStompError: (frame) => {
                console.error('Broker reported error: ' + frame.headers['message']);
            }
        });

        client.activate();

        if (Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }

        return () => {
            client.deactivate();
        };
    }, [user]);

    const unreadCount = notifications.filter(n => n.isRead === false).length;

    const handleNotificationClick = async (notiId, isRead) => {
        if (isRead) return;

        try {
            await API.put(`/notifications/read/${notiId}`);

            setNotifications(prev =>
                prev.map(n => n.id === notiId ? { ...n, isRead: true } : n)
            );
        } catch (error) {
            console.error("Failed to mark notification as read:", error);
        }
    };

    const handleSignOut = () => {
        dispatch(logout());

        if (orgSlug) {
            navigate(`/${orgSlug}/teacher/login`);
        } else {
            navigate('/admin/org/create');
        }
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    const fontStyle = {
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    };

    const menuItems = [
        { id: 'overview', label: 'Dashboard', icon: '📊' },
        { id: 'courses', label: 'Courses Management', icon: '⚙️' },
        { id: 'posts', label: 'Posts Management', icon: '💬' },
        { id: 'quizzes', label: 'Quizzes Management', icon: '📝' },
        { id: 'quiz_results', label: 'Quiz Results View', icon: '🏆' },
        { id: 'assignment_submission', label: 'Assignment Grading Management', icon: '✅' }
    ];

    return (
        <div className="min-vh-100 d-flex flex-column text-dark" style={{ ...fontStyle, backgroundColor: '#fdfdfd' }}>

            <nav className="navbar navbar-expand-lg bg-white border-bottom px-4 py-3 sticky-top">
                <div className="container-fluid d-flex justify-content-between align-items-center p-0">
                    <div className="d-flex align-items-center gap-2">

                        <div className="bg-primary text-white fw-bold d-flex align-items-center justify-content-center shadow-sm rounded-3 text-uppercase ms-2" style={{ width: '50px', height: '42px', fontSize: '16px' }}>
                            {orgSlug?.substring(0, 3).toUpperCase()}
                        </div>
                        <span className="navbar-brand fw-bold text-dark fs-5 m-0 text-uppercase tracking-wide ms-2" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('overview')}>
                            {orgSlug}
                        </span>
                        <span style={{ width: '40px', height: '42px', fontSize: '16px' }}></span>
                        <button onClick={toggleSidebar} className="btn btn-light rounded-circle p-0 d-flex align-items-center justify-content-center border-0" style={{ width: '40px', height: '40px', fontSize: '18px' }}>
                            ☰
                        </button>
                    </div>

                    <div className="d-flex align-items-center gap-3">
                        <div className="text-end d-none d-md-block">
                            <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '14px' }}>{user?.name || "Instructor"}</h6>
                            <small className="text-muted" style={{ fontSize: '12px' }}>{user?.email || "teacher@class.com"}</small>
                        </div>
                        <div className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center fw-bold text-uppercase shadow-sm" style={{ width: '40px', height: '40px', fontSize: '14px' }}>
                            {user?.name ? user.name.charAt(0) : 'I'}
                        </div>
                        <div className="position-relative me-2">
                            <button
                                onClick={() => setShowNotiDropdown(!showNotiDropdown)}
                                className="btn btn-light rounded-circle p-0 d-flex align-items-center justify-content-center border-0"
                                style={{ width: '40px', height: '40px', backgroundColor: '#f1f5f9', fontSize: '18px', transition: 'all 0.2s' }}
                            >
                                🔔
                                {unreadCount > 0 && (
                                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-white"
                                        style={{ fontSize: '10px', padding: '3px 6px', transform: 'translate(-35%, -10%)' }}>
                                        {unreadCount}
                                    </span>
                                )}
                            </button>

                            {showNotiDropdown && (
                                <div className="position-absolute end-0 mt-2 bg-white shadow-lg border rounded-3 z-3"
                                    style={{ width: '340px', maxHeight: '400px', overflowY: 'auto', right: 0 }}>

                                    <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light rounded-top-3">
                                        <h6 className="fw-bold mb-0 text-dark" style={{ fontSize: '14px' }}>Notifications</h6>
                                        {unreadCount > 0 && (
                                            <span className="badge bg-danger-subtle text-danger fw-semibold" style={{ fontSize: '11px' }}>
                                                {unreadCount} New
                                            </span>
                                        )}
                                    </div>

                                    <div className="list-group list-group-flush">
                                        {notifications.length === 0 ? (
                                            <div className="p-4 text-center text-muted small">No notifications yet</div>
                                        ) : (
                                            notifications.map((noti) => (
                                                <div
                                                    key={noti.id}
                                                    onClick={() => {
                                                        handleNotificationClick(noti.id, noti.isRead);
                                                    }}
                                                    className="list-group-item list-group-item-action p-3 border-bottom d-flex gap-2 align-items-start position-relative"
                                                    style={{
                                                        cursor: 'pointer',
                                                        backgroundColor: !noti.isRead ? '#f0fdf4' : '#ffffff',
                                                        transition: 'background-color 0.2s'
                                                    }}
                                                >
                                                    <div className="mt-0.5" style={{ fontSize: '16px' }}>
                                                        {noti.title?.includes("Approved") ? "🎉" : "⏳"}
                                                    </div>
                                                    <div className="w-100 pe-3">
                                                        <div className="d-flex justify-content-between align-items-center mb-0.5">
                                                            <span className={`small ${!noti.isRead ? 'fw-bold text-dark' : 'text-muted'}`} style={{ fontSize: '13px' }}>
                                                                {noti.title}
                                                            </span>
                                                            {!noti.isRead && (
                                                                <span className="rounded-circle bg-primary" style={{ width: '6px', height: '6px' }}></span>
                                                            )}
                                                        </div>
                                                        <p className="mb-1 text-secondary" style={{ fontSize: '12px', lineHeight: '1.4' }}>
                                                            {noti.message}
                                                        </p>
                                                        <small className="text-muted opacity-75" style={{ fontSize: '10px' }}>
                                                            {new Date(noti.createdAt).toLocaleDateString()} {new Date(noti.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </small>
                                                    </div>

                                                    <button
                                                        onClick={(e) => handleDeleteNotification(e, noti.id)}
                                                        className="btn btn-sm text-danger position-absolute end-0 top-0 mt-2 me-2 p-1 border-0 opacity-50 hover-opacity-100"
                                                        style={{ fontSize: '12px', background: 'transparent' }}
                                                        title="Delete notification"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </nav>

            <div className="d-flex flex-grow-1 position-relative">

                <div
                    className="border-end d-none d-md-flex flex-column justify-content-between pt-4 pb-4"
                    style={{
                        width: isSidebarOpen ? '260px' : '0px',
                        minWidth: isSidebarOpen ? '260px' : '0px',
                        overflow: 'hidden',
                        backgroundColor: '#ffffff',
                        visibility: isSidebarOpen ? 'visible' : 'hidden',
                        transition: 'all 0.2s ease-in-out',
                        height: 'calc(100vh - 73px)',
                        position: 'sticky',
                        top: '73px'
                    }}
                >
                    <div className="d-flex flex-column gap-1 px-3" style={{ width: '260px' }}>
                        <div className="mb-3 px-3">
                            <h6 className="m-0 fw-bold text-uppercase tracking-wider text-muted" style={{ fontSize: '11px' }}>{user?.role || 'INSTRUCTOR'} Panel</h6>
                        </div>
                        {menuItems.map((item) => (
                            <button
                                key={item.id}
                                onClick={() => setActiveTab(item.id)}
                                className={`btn text-start w-100 py-2.5 px-3 border-0 fw-bold rounded-3 d-flex align-items-center gap-3 transition-all ${activeTab === item.id ? 'bg-primary text-white shadow-sm' : 'text-secondary btn-light bg-transparent'}`}
                                style={{ fontSize: '14px' }}
                            >
                                <span>{item.icon}</span> {item.label}
                            </button>
                        ))}
                    </div>

                    <div className="px-3" style={{ width: '260px' }}>
                        <hr className="text-muted opacity-25 my-2" />
                        <button onClick={handleSignOut} className="btn btn-outline-danger w-100 py-2.5 px-3 border-0 fw-bold rounded-3 text-start d-flex align-items-center gap-3" style={{ fontSize: '14px', backgroundColor: 'rgba(220, 53, 69, 0.05)' }}>
                            🚪 Sign Out
                        </button>
                    </div>
                </div>

                <div className="flex-grow-1 p-4 p-md-5" style={{ backgroundColor: '#f8fafc', height: 'calc(100vh - 73px)', overflowY: 'auto' }}>

                    <div className="mb-5 d-flex justify-content-between align-items-center">
                        <div>
                            <h4 className="fw-bold text-dark m-0">Welcome back, {user?.name || 'Teacher'}!</h4>
                            <p className="text-muted small m-0 mt-1">Manage your class activities and resources efficiently.</p>
                        </div>
                        <span className="badge bg-white text-dark shadow-sm px-3 py-2 border rounded-pill fw-semibold font-monospace" style={{ fontSize: '12px' }}>
                            Role: {user?.role || 'INSTRUCTOR'}
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="text-center my-5 py-5">
                            <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                            <p className="text-muted mt-2 small">Loading class data...</p>
                        </div>
                    ) : (
                        <>
                            {/* Dashboard */}
                            {activeTab === 'overview' && (
                                <div className="fade-in">
                                    <TeacherDashboardOverview />
                                </div>
                            )}

                            {/* Course Activity Management */}
                            {activeTab === 'courses' && (
                                <div className="fade-in">
                                    <TeacherCourseManagementPage />
                                </div>
                            )}

                            {/* Post Management */}
                            {activeTab === 'posts' && (
                                <div className="fade-in">
                                    <PostManagementPage />
                                </div>
                            )}

                            {/* Quiz Management */}
                            {activeTab === 'quizzes' && (
                                <div className="fade-in">
                                    <QuizManagementPage />
                                </div>
                            )}

                            {/* Quiz Results View */}
                            {activeTab === 'quiz_results' && (
                                <div className="fade-in">
                                    <QuizResultsPage />
                                </div>
                            )}


                            {/* Assignment Grading */}
                            {activeTab === 'assignment_submission' && (
                                <div className="fade-in">
                                    <AssignmentSubmissionPage />
                                </div>
                            )}

                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TeacherDashboard;