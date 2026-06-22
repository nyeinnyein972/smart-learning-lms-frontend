import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import API from '../services/api';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const StudentDashboard = () => {
    const { orgSlug } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);

    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [joinCode, setJoinCode] = useState('');
    const [modalLoading, setModalLoading] = useState(false);
    const [joinType, setJoinType] = useState('class');
    const [orgType, setOrgType] = useState('single_class');

    const [pageError, setPageError] = useState('');
    const [modalError, setModalError] = useState('');
    const [enrolledCourses, setEnrolledCourses] = useState([]);
    const [pendingClasses, setPendingClasses] = useState([]);

    const [notifications, setNotifications] = useState([]);
    const [showNotiDropdown, setShowNotiDropdown] = useState(false);

    const [todoList, setTodoList] = useState([]);
    const [upcomingLives, setUpcomingLives] = useState([]);

    const [batchEnrollments, setBatchEnrollments] = useState([]);
    const [pendingBatchEnrollments, setPendingBatchEnrollments] = useState([]);
    const [singleCourses, setSingleCourses] = useState([]);
    const [pendingSingleCourses, setPendingSingleCourses] = useState([]);

    const [expandedBatch, setExpandedBatch] = useState(null);
    const [expandedPendingBatch, setExpandedPendingBatch] = useState(null);

    const fetchStudentData = async () => {
        setIsLoading(true);
        setPageError('');
        try {
            const token = localStorage.getItem('token');
            const response = await API.get(`/${orgSlug}/student/dashboard-data`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const courses = response.data.courses || [];
            const pending = response.data.pendingClasses || [];

            setEnrolledCourses(courses);
            setPendingClasses(pending);

            // Separate enrolled courses
            const batchMap = new Map();
            const singleList = [];

            courses.forEach(course => {
                if (course.batchId) {
                    if (!batchMap.has(course.batchId)) {
                        batchMap.set(course.batchId, {
                            batchId: course.batchId,
                            batchName: course.batchName || 'Batch',
                            courses: [],
                            enrollmentType: 'BATCH',
                            status: 'APPROVED'
                        });
                    }
                    batchMap.get(course.batchId).courses.push(course);
                } else {
                    singleList.push(course);
                }
            });

            setBatchEnrollments(Array.from(batchMap.values()));
            setSingleCourses(singleList);

            // Separate pending enrollments
            const pendingBatchMap = new Map();
            const pendingSingleList = [];

            pending.forEach(item => {
                if (item.batchId) {
                    if (!pendingBatchMap.has(item.batchId)) {
                        pendingBatchMap.set(item.batchId, {
                            batchId: item.batchId,
                            batchName: item.batchName || 'Batch',
                            courses: [],
                            enrollmentType: 'BATCH',
                            status: 'PENDING'
                        });
                    }
                    pendingBatchMap.get(item.batchId).courses.push({
                        id: item.id,
                        title: item.className,
                        teacher: item.teacher,
                        status: 'PENDING'
                    });
                } else {
                    pendingSingleList.push(item);
                }
            });

            setPendingBatchEnrollments(Array.from(pendingBatchMap.values()));
            setPendingSingleCourses(pendingSingleList);

            setTodoList(response.data.todoList || []);
            setUpcomingLives(response.data.upcomingLives || []);

        } catch (error) {
            console.error("Dashboard Fetch Error:", error);
            console.error("Error Response:", error.response?.data);

            if (error.response?.status === 401) {
                setPageError("Session expired. Please login again.");
                setTimeout(() => {
                    handleSignOut();
                }, 3000);
            } else {
                setPageError(error.response?.data?.message || "Failed to sync connection with secure server.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const toggleBatch = (batchId) => {
        setExpandedBatch(expandedBatch === batchId ? null : batchId);
    };

    const togglePendingBatch = (batchId) => {
        setExpandedPendingBatch(expandedPendingBatch === batchId ? null : batchId);
    };

    const fetchNotifications = async () => {
        if (!user || !user.id) return;
        try {
            const token = localStorage.getItem('token');
            const response = await API.get(`/notifications/user/${user.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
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
            const token = localStorage.getItem('token');
            await API.delete(`/notifications/delete/${notiId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setNotifications(prev => prev.filter(n => n.id !== notiId));
        } catch (error) {
            console.error("Failed to delete notification:", error);
            alert("Failed to delete notification.");
        }
    };

    useEffect(() => {
        if (user) {
            fetchStudentData();
            fetchNotifications();
        }
    }, [orgSlug, user]);

    // WebSocket connection
    useEffect(() => {
        if (!user || !user.id) return;

        let client = null;

        const connectWebSocket = () => {
            try {
                client = new Client({
                    webSocketFactory: () => new SockJS('http://localhost:8080/ws', null, {
                        transports: ['websocket', 'xhr-streaming', 'xhr-polling'],
                        timeout: 60000,
                    }),
                    reconnectDelay: 5000,
                    heartbeatIncoming: 4000,
                    heartbeatOutgoing: 4000,

                    onConnect: () => {
                        console.log(`✅ WebSocket Connected! User: ${user.id}`);

                        client.subscribe(`/user/${user.id}/topic/notifications`, (message) => {
                            try {
                                const notiData = JSON.parse(message.body);
                                console.log("📨 New Notification:", notiData);

                                setNotifications(prev => {
                                    const exists = prev.some(n => n.id === notiData.id);
                                    if (exists) return prev;
                                    return [notiData, ...prev];
                                });

                                fetchStudentData();

                                if (Notification.permission === "granted") {
                                    new Notification(notiData.title || 'New Notification', {
                                        body: notiData.message || 'You have a new notification',
                                    });
                                }
                            } catch (err) {
                                console.error('Error processing notification:', err);
                            }
                        });
                    },

                    onStompError: (frame) => {
                        console.error('❌ STOMP Error:', frame);
                    },

                    onWebSocketError: (event) => {
                        console.error('❌ WebSocket Error:', event);
                    },

                    onDisconnect: () => {
                        console.log('🔌 WebSocket Disconnected');
                    }
                });

                client.activate();

            } catch (error) {
                console.error('❌ WebSocket connection error:', error);
                setTimeout(connectWebSocket, 5000);
            }
        };

        if (Notification.permission === "default") {
            Notification.requestPermission().then(permission => {
                console.log('Notification permission:', permission);
            });
        }

        connectWebSocket();

        return () => {
            if (client && client.active) {
                try {
                    client.deactivate();
                    console.log('WebSocket client deactivated');
                } catch (err) {
                    console.error('Error deactivating WebSocket:', err);
                }
            }
        };
    }, [user]);

    const unreadCount = notifications.filter(n => n.isRead === false).length;

    const handleNotificationClick = async (notiId, isRead) => {
        if (isRead) return;

        try {
            const token = localStorage.getItem('token');
            await API.put(`/notifications/read/${notiId}`, {}, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            setNotifications(prev =>
                prev.map(n => n.id === notiId ? { ...n, isRead: true } : n)
            );
        } catch (error) {
            console.error("Failed to mark notification as read:", error);
        }
    };

    const handleJoinSubmit = async (e) => {
        e.preventDefault();
        if (!joinCode.trim()) {
            setModalError('Please enter a join code');
            return;
        }

        setModalLoading(true);
        setModalError('');

        try {
            const token = localStorage.getItem('token');
            const response = await API.post(`/${orgSlug}/student/join-class`, {
                code: joinCode.trim().toUpperCase()
            }, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            console.log("Join Response:", response.data);

            let successMessage = response.data.message || "Enrollment application sent successfully!";
            if (response.data.enrollmentType === 'BATCH' && response.data.batchName) {
                successMessage = `${response.data.message}\nBatch: ${response.data.batchName}\nCourses: ${response.data.totalCourses} courses`;
            }
            alert(successMessage);

            setIsModalOpen(false);
            setJoinCode('');
            fetchStudentData();

        } catch (error) {
            console.error("Join Request Failed:", error);
            console.error("Error Response:", error.response?.data);

            if (error.response?.status === 401) {
                setModalError("Session expired. Please login again.");
                setTimeout(() => {
                    handleSignOut();
                }, 2000);
            } else if (error.response?.data?.message) {
                setModalError(error.response.data.message);
            } else {
                setModalError("Failed to join. Please check the code and try again.");
            }
        } finally {
            setModalLoading(false);
        }
    };

    const handleSignOut = () => {
        localStorage.clear();
        dispatch(logout());
        navigate(`/${orgSlug}/student/login`);
    };

    const formatDateTime = (dateStr) => {
        if (!dateStr) return "";
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
    const fontStyle = { fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' };

    const isEmptyState = enrolledCourses.length === 0 && pendingClasses.length === 0;


    const renderBatchCard = (batch) => {
        const isExpanded = expandedBatch === batch.batchId;

        return (
            <div key={batch.batchId} className="col-12 mb-3">
                <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden border-start border-success border-4">
                    <div
                        className="p-3 d-flex justify-content-between align-items-center cursor-pointer"
                        style={{
                            cursor: 'pointer',
                            backgroundColor: '#f8f9fa',
                            transition: 'all 0.2s ease'
                        }}
                        onClick={() => toggleBatch(batch.batchId)}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#e9ecef';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#f8f9fa';
                        }}
                    >
                        <div>
                            <div className="d-flex align-items-center gap-2">
                                <span style={{ fontSize: '20px' }}>📦</span>
                                <div>
                                    <h6 className="fw-bold text-dark mb-0">{batch.batchName}</h6>
                                    <small className="text-muted">{batch.courses.length} courses</small>
                                </div>
                            </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <span className="badge bg-success text-white">ACTIVE</span>
                            <span style={{ fontSize: '16px' }}>
                                {isExpanded ? '▲' : '▼'}
                            </span>
                        </div>
                    </div>

                    {isExpanded && (
                        <div className="p-3" style={{ backgroundColor: '#ffffff' }}>
                            <div className="row g-2">
                                {batch.courses.map((course) => (
                                    <div key={course.id} className="col-12 col-md-6">
                                        <div
                                            className="p-2 rounded-3 d-flex justify-content-between align-items-center"
                                            style={{
                                                cursor: 'pointer',
                                                backgroundColor: '#f8f9fa',
                                                transition: 'all 0.2s ease'
                                            }}
                                            onClick={() => navigate(`/${orgSlug}/student/courses/${course.id}/learn`)}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.backgroundColor = '#e9ecef';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.backgroundColor = '#f8f9fa';
                                            }}
                                        >
                                            <div>
                                                <small className="fw-bold text-dark d-block">{course.title}</small>
                                                <small className="text-muted" style={{ fontSize: '10px' }}>
                                                    🔑 {course.joinCode}
                                                </small>
                                            </div>
                                            <span className="text-primary fw-bold small">→</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderPendingBatchCard = (batch) => {
        const isExpanded = expandedPendingBatch === batch.batchId;

        return (
            <div key={`pending-${batch.batchId}`} className="col-12 mb-3">
                <div className="card border-0 shadow-sm rounded-4 bg-white overflow-hidden border-start border-warning border-4">
                    <div
                        className="p-3 d-flex justify-content-between align-items-center cursor-pointer"
                        style={{
                            cursor: 'pointer',
                            backgroundColor: '#fff8e7',
                            transition: 'all 0.2s ease'
                        }}
                        onClick={() => togglePendingBatch(batch.batchId)}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#fff3d6';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#fff8e7';
                        }}
                    >
                        <div>
                            <div className="d-flex align-items-center gap-2">
                                <span style={{ fontSize: '20px' }}>⏳</span>
                                <div>
                                    <h6 className="fw-bold text-dark mb-0">{batch.batchName}</h6>
                                    <small className="text-muted">{batch.courses.length} courses pending</small>
                                </div>
                            </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <span className="badge bg-warning text-dark">PENDING</span>
                            <span style={{ fontSize: '16px' }}>
                                {isExpanded ? '▲' : '▼'}
                            </span>
                        </div>
                    </div>

                    {isExpanded && (
                        <div className="p-3" style={{ backgroundColor: '#ffffff' }}>
                            <div className="row g-2">
                                {batch.courses.map((course) => (
                                    <div key={course.id} className="col-12 col-md-6">
                                        <div
                                            className="p-2 rounded-3 d-flex justify-content-between align-items-center"
                                            style={{
                                                backgroundColor: '#f8f9fa',
                                                opacity: '0.7'
                                            }}
                                        >
                                            <div>
                                                <small className="fw-bold text-dark d-block">{course.title}</small>
                                                <small className="text-muted" style={{ fontSize: '10px' }}>
                                                    👨‍🏫 {course.teacher}
                                                </small>
                                            </div>
                                            <span className="badge bg-warning text-dark" style={{ fontSize: '10px' }}>
                                                ⏳ Waiting
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderSingleCourse = (course) => {
        return (
            <div key={`single-${course.id}`} className="col-12 col-md-6 col-lg-4">
                <div className="card border-0 shadow-sm rounded-3 bg-white h-100 overflow-hidden border-start border-primary border-3"
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/${orgSlug}/student/courses/${course.id}/learn`)}>
                    <div className="p-3">
                        <div className="mb-2">
                            <span className="badge bg-success text-white" style={{ fontSize: '9px' }}>
                                ACTIVE
                            </span>
                        </div>
                        <h6 className="fw-bold text-dark mb-1">{course.title}</h6>
                        <p className="text-muted small mb-2" style={{ fontSize: '11px' }}>
                            {course.description?.substring(0, 40) || "No description"}
                        </p>
                        <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                            <small className="text-muted" style={{ fontSize: '10px' }}>
                                🔑 {course.joinCode}
                            </small>
                            <span className="text-primary fw-bold small">→</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderPendingSingleCourse = (item) => {
        return (
            <div key={`pending-single-${item.id}`} className="col-12 col-md-6 col-lg-4">
                <div className="card border-0 shadow-sm rounded-3 bg-white p-3 h-100 border-start border-warning border-3">
                    <div className="mb-2">
                        <span className="badge bg-warning text-dark" style={{ fontSize: '9px' }}>
                            ⏳ PENDING
                        </span>
                    </div>
                    <h6 className="fw-bold text-dark mb-1">{item.className}</h6>
                    <p className="text-muted small mb-2">👨‍🏫 {item.teacher}</p>
                    <div className="bg-light rounded-2 p-2 text-secondary small text-center" style={{ fontSize: '11px' }}>
                        Waiting for approval...
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="min-vh-100 d-flex flex-column text-dark" style={{ ...fontStyle, backgroundColor: '#f8fafc' }}>

            <nav className="navbar navbar-expand-lg bg-white border-bottom px-4 py-3 sticky-top shadow-sm">
                <div className="container-fluid d-flex justify-content-between align-items-center p-0">
                    <div className="d-flex align-items-center gap-2">
                        <div className="bg-primary text-white fw-bold d-flex align-items-center justify-content-center shadow-sm rounded-3 text-uppercase ms-2" style={{ width: '42px', height: '42px', fontSize: '16px' }}>
                            {orgSlug?.substring(0, 3).toUpperCase()}
                        </div>
                        <span className="navbar-brand fw-bold text-dark fs-5 m-0 text-uppercase tracking-wide ms-2">
                            {orgSlug} Student
                        </span>
                        <button onClick={toggleSidebar} className="btn btn-outline-secondary btn-sm fw-bold d-flex align-items-center justify-content-center" style={{ width: '37px', height: '35px', fontSize: '20px' }}>
                            ☰
                        </button>
                    </div>

                    <div className="d-flex align-items-center gap-3">
                        <div className="text-end d-none d-md-block">
                            <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '14px' }}>{user?.name || "Student"}</h6>
                            <small className="text-muted" style={{ fontSize: '12px' }}>{user?.email}</small>
                        </div>
                        <div className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center fw-bold text-uppercase shadow-sm" style={{ width: '40px', height: '40px', fontSize: '14px' }}>
                            {user?.name ? user.name.charAt(0) : 'S'}
                        </div>

                        <div className="position-relative me-2">
                            <button
                                onClick={() => setShowNotiDropdown(!showNotiDropdown)}
                                className="btn btn-light rounded-circle p-0 d-flex align-items-center justify-content-center border-0"
                                style={{ width: '40px', height: '40px', backgroundColor: '#f1f5f9', fontSize: '18px' }}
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
                                                    onClick={() => handleNotificationClick(noti.id, noti.isRead)}
                                                    className="list-group-item list-group-item-action p-3 border-bottom d-flex gap-2 align-items-start position-relative"
                                                    style={{
                                                        cursor: 'pointer',
                                                        backgroundColor: !noti.isRead ? '#f0fdf4' : '#ffffff',
                                                        transition: 'background-color 0.2s'
                                                    }}
                                                >
                                                    <div className="mt-0.5" style={{ fontSize: '16px' }}>
                                                        {noti.title?.includes("Approved") ? "✅" : "⏳"}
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
                                                        ✕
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

                {/* Sidebar */}
                <div className="border-end d-none d-md-flex flex-column justify-content-between pt-4 pb-4"
                    style={{
                        width: isSidebarOpen ? '260px' : '0px',
                        minWidth: isSidebarOpen ? '260px' : '0px',
                        overflow: 'hidden', backgroundColor: '#ffffff',
                        visibility: isSidebarOpen ? 'visible' : 'hidden',
                        transition: 'all 0.2s ease-in-out', height: 'calc(100vh - 73px)',
                        position: 'sticky', top: '73px'
                    }}>
                    <div className="d-flex flex-column gap-1 px-3" style={{ width: '260px' }}>
                        <div className="mb-3 px-3">
                            <h6 className="m-0 fw-bold text-uppercase tracking-wider text-muted" style={{ fontSize: '11px' }}>Portal Menu</h6>
                        </div>
                        <button className="btn text-start w-100 py-2.5 px-3 border-0 fw-bold rounded-3 d-flex align-items-center gap-3 bg-primary text-white shadow-sm" style={{ fontSize: '14px' }}>
                            <span>📚</span> My Classroom
                        </button>
                        <button onClick={() => setIsModalOpen(true)} className="btn text-start w-100 py-2.5 px-3 border-0 fw-bold rounded-3 d-flex align-items-center gap-3 text-secondary btn-light bg-transparent" style={{ fontSize: '14px' }}>
                            <span>➕</span> Join New
                        </button>
                    </div>

                    <div className="px-3" style={{ width: '260px' }}>
                        <hr className="text-muted opacity-25 my-2" />
                        <button onClick={handleSignOut} className="btn btn-outline-danger w-100 py-2.5 px-3 border-0 fw-bold rounded-3 text-start d-flex align-items-center gap-3" style={{ fontSize: '14px', backgroundColor: 'rgba(220, 53, 69, 0.05)' }}>
                            🚪 Sign Out
                        </button>
                    </div>
                </div>

                <div className="flex-grow-1 p-4 p-md-5" style={{ height: 'calc(100vh - 73px)', overflowY: 'auto' }}>

                    <div className="mb-4 d-flex justify-content-between align-items-center">
                        <div>
                            <h4 className="fw-bold text-dark m-0">Welcome back, {user?.name || 'Learner'}! 👋</h4>
                        </div>
                        <span className="badge bg-white text-secondary shadow-sm px-3 py-2 border rounded-pill fw-semibold font-monospace" style={{ fontSize: '12px' }}>
                            STUDENT
                        </span>
                    </div>

                    {pageError && (
                        <div className="alert border-0 shadow-sm p-3 text-center mb-4" style={{ backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '12px' }}>
                            <p className="small mb-0">{pageError}</p>
                            {pageError.includes("Session expired") && (
                                <button onClick={handleSignOut} className="btn btn-danger btn-sm mt-2">
                                    Login Again
                                </button>
                            )}
                        </div>
                    )}

                    {isLoading ? (
                        <div className="text-center my-5 py-5">
                            <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                            <p className="text-muted mt-2 small">Loading...</p>
                        </div>
                    ) : (
                        !pageError && (
                            <>
                                {isEmptyState ? (
                                    <div className="d-flex flex-column align-items-center justify-content-center bg-white shadow-sm border rounded-4 p-5 text-center my-4" style={{ minHeight: '300px' }}>
                                        <div className="mb-3" style={{ fontSize: '48px' }}>📚</div>
                                        <h5 className="fw-bold text-dark mb-2">No join yet</h5>
                                        <p className="text-muted small mb-3">Enter a code to join</p>
                                        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary px-4 py-2 fw-bold rounded-3">
                                            ➕ Start Join
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {batchEnrollments.length > 0 && (
                                            <div className="mb-4">
                                                {batchEnrollments.map(renderBatchCard)}
                                            </div>
                                        )}

                                        {pendingBatchEnrollments.length > 0 && (
                                            <div className="mb-4">
                                                {pendingBatchEnrollments.map(renderPendingBatchCard)}
                                            </div>
                                        )}

                                        {singleCourses.length > 0 && (
                                            <div className="mb-4">
                                                <div className="row g-2">
                                                    {singleCourses.map(renderSingleCourse)}
                                                </div>
                                            </div>
                                        )}

                                        {pendingSingleCourses.length > 0 && (
                                            <div className="mb-4">
                                                <div className="row g-2">
                                                    {pendingSingleCourses.map(renderPendingSingleCourse)}
                                                </div>
                                            </div>
                                        )}

                                        <div className="row g-3 mt-3">
                                            <div className="col-12 col-md-6">
                                                <div className="card border-0 shadow-sm rounded-3 bg-white p-3">
                                                    <h6 className="fw-bold text-dark mb-2">📝 To-Do</h6>
                                                    {todoList.length === 0 ? (
                                                        <p className="text-muted small text-center my-2">🎉 All done!</p>
                                                    ) : (
                                                        <div className="d-flex flex-column gap-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                            {todoList.map((todo, idx) => (
                                                                <div key={idx} className="p-2 rounded-2 border-start border-3 bg-light" style={{ borderLeftColor: todo.type === 'QUIZ' ? '#dc3545' : '#0d6efd' }}>
                                                                    <div className="d-flex justify-content-between align-items-center">
                                                                        <div>
                                                                            <small className="text-muted" style={{ fontSize: '10px' }}>{todo.courseTitle}</small>
                                                                            <div className="fw-bold text-dark small">{todo.title}</div>
                                                                            <small className="text-muted" style={{ fontSize: '10px' }}>{todo.type}</small>
                                                                        </div>
                                                                        <span className="badge bg-danger-subtle text-danger font-monospace small">
                                                                            {formatDateTime(todo.deadline)}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="col-12 col-md-6">
                                                <div className="card border-0 shadow-sm rounded-3 bg-white p-3">
                                                    <h6 className="fw-bold text-dark mb-2">🎥 Upcoming Lives</h6>
                                                    {upcomingLives.length === 0 ? (
                                                        <p className="text-muted small text-center my-2">📡 No upcoming lives</p>
                                                    ) : (
                                                        <div className="d-flex flex-column gap-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                                            {upcomingLives.map((live, idx) => (
                                                                <div key={idx} className="p-2 rounded-2 border bg-light">
                                                                    <div className="d-flex justify-content-between align-items-center">
                                                                        <div>
                                                                            <small className="text-muted" style={{ fontSize: '10px' }}>{live.courseTitle}</small>
                                                                            <div className="fw-bold text-dark small">{live.topic}</div>
                                                                            <small className="text-muted" style={{ fontSize: '10px' }}>
                                                                                {formatDateTime(live.startTime)}
                                                                            </small>
                                                                        </div>

                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                    </>
                                )}
                            </>
                        )
                    )}
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center z-3" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(3px)' }}>
                    <div className="card p-4 shadow-lg border-0" style={{ width: '440px', borderRadius: '16px', backgroundColor: '#ffffff' }}>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="fw-bold text-dark m-0">🔑 Enter Join Code</h5>
                            <button onClick={() => { setIsModalOpen(false); setModalError(''); }} className="btn-close shadow-none border-0"></button>
                        </div>
                        <p className="text-muted small mb-3">Enter code to join</p>

                        {modalError && (
                            <div className="alert border-0 small text-center mb-3" style={{ backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '8px' }}>
                                {modalError}
                            </div>
                        )}

                        <form onSubmit={handleJoinSubmit}>


                            <div className="mb-3">
                                <label className="form-label text-secondary fw-semibold small">CODE</label>
                                <input
                                    type="text"
                                    className="form-control form-control-lg border shadow-none font-monospace text-uppercase text-center"
                                    style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', fontSize: '18px', fontWeight: 'bold', color: '#0284c7' }}
                                    placeholder={joinType === 'class' ? "CLASS-XXXX" : "BATCH-XXXX"}
                                    value={joinCode}
                                    onChange={(e) => setJoinCode(e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>

                            <div className="d-flex gap-2">
                                <button type="button" onClick={() => { setIsModalOpen(false); setModalError(''); }} className="btn btn-light w-50 py-2 fw-bold rounded-3 border">
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary w-50 py-2 fw-bold rounded-3 shadow-sm" disabled={modalLoading}>
                                    {modalLoading ? <span className="spinner-border spinner-border-sm"></span> : "Join"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentDashboard;