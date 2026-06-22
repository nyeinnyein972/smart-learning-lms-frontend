import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import API from '../services/api';
import BatchesManagementPage from './BatchManagementPage';
import OrgDashboardOverview from './OrgAdminDashboardOverview';
import OrgCoursesManagementPage from './OrgCoursesManagementPage';
import OrgStudentEnrollmentPage from './OrgStudentEnrollmentPage';
import RegisteredStudentsPage from './RegisteredStudentsPage';

const OrgAdminDashboard = () => {
    const { orgSlug } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);

    const [activeTab, setActiveTab] = useState('overview');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isLoading, setIsLoading] = useState(false);

    const [isStudentCopied, setIsStudentCopied] = useState(false);
    const [isTeacherCopied, setIsTeacherCopied] = useState(false);

    const [stats, setStats] = useState({
        totalTeachers: 0,
        totalStudents: 0,
        totalCourses: 0,
        totalBatches: 0
    });

    const handleCopyRegisterLink = () => {
        const registerLink = `${window.location.origin}/${orgSlug}/student/register`;
        navigator.clipboard.writeText(registerLink).then(() => {
            setIsStudentCopied(true);
            setTimeout(() => setIsStudentCopied(false), 2000);
        });
    };

    const handleCopyLoginLink = () => {
        const loginLink = `${window.location.origin}/${orgSlug}/teacher/login`;
        navigator.clipboard.writeText(loginLink).then(() => {
            setIsTeacherCopied(true);
            setTimeout(() => setIsTeacherCopied(false), 2000);
        });
    };

    const fetchStats = async () => {
        const slug = orgSlug || "default";
        const token = localStorage.getItem("token");
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        try {
            const [statsRes, coursesRes, batchesRes, teachersRes] = await Promise.all([
                API.get(`${slug}/admin/stats`, { headers }),
                API.get(`${slug}/admin/courses`, { headers }),
                API.get(`${slug}/admin/batches/all`, { headers }),
                API.get(`${slug}/admin/teachers`, { headers })
            ]);

            const totalTeachers = teachersRes.data?.length || teachersRes.data?.content?.length || statsRes.data?.totalTeachers || 0;

            let totalCourses = 0;
            if (Array.isArray(coursesRes.data)) {
                totalCourses = coursesRes.data.length;
            } else if (coursesRes.data?.content) {
                totalCourses = coursesRes.data.content.length;
            } else if (coursesRes.data?.length) {
                totalCourses = coursesRes.data.length;
            } else {
                totalCourses = statsRes.data?.totalCourses || 0;
            }

            let totalBatches = 0;
            if (Array.isArray(batchesRes.data)) {
                totalBatches = batchesRes.data.length;
            } else if (batchesRes.data?.content) {
                totalBatches = batchesRes.data.content.length;
            } else if (batchesRes.data?.length) {
                totalBatches = batchesRes.data.length;
            } else {
                totalBatches = statsRes.data?.totalBatches || 0;
            }

            setStats({
                totalTeachers: totalTeachers,
                totalStudents: statsRes.data?.totalStudents || 0,
                totalCourses: totalCourses,
                totalBatches: totalBatches
            });

        } catch (error) {
            console.error("Failed to fetch stats:", error);
        }
    };

    const fetchAllData = async () => {
        setIsLoading(true);
        await fetchStats();
        setIsLoading(false);
    };

    useEffect(() => {
        if (orgSlug && user) {
            fetchAllData();
        }
    }, [orgSlug, user]);

    const handleSignOut = () => {
        dispatch(logout());
        if (orgSlug) {
            navigate(`/${orgSlug}/login`);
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
        { id: 'batches', label: 'Batches Management', icon: '📋' },
        { id: 'courses', label: 'Courses Management', icon: '📚' },
        { id: 'registered-students', label: 'Registered Students', icon: '👨‍🎓' },
        { id: 'enrollments', label: 'Student Enrollments', icon: '👨‍🎓' },
    ];

    return (
        <div className="min-vh-100 d-flex flex-column text-dark" style={{ ...fontStyle, backgroundColor: '#fdfdfd' }}>
            {/* navbar */}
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
                        <button
                            onClick={handleCopyLoginLink}
                            className={`btn btn-sm d-flex align-items-center gap-2 fw-bold transition-all px-3 py-2 ${isTeacherCopied ? 'btn-success text-white shadow-sm' : 'btn-outline-primary bg-primary-subtle border-0'}`}
                            style={{ borderRadius: '8px', fontSize: '13px' }}
                        >
                            {isTeacherCopied ? '✅ Link Copied!' : '🔗 Copy Teacher Login Link'}
                        </button>
                        <button
                            onClick={handleCopyRegisterLink}
                            className={`btn btn-sm d-flex align-items-center gap-2 fw-bold transition-all px-3 py-2 ${isStudentCopied ? 'btn-success text-white shadow-sm' : 'btn-outline-primary bg-primary-subtle border-0'}`}
                            style={{ borderRadius: '8px', fontSize: '13px' }}
                        >
                            {isStudentCopied ? '✅ Link Copied!' : '🔗 Copy Student Register Link'}
                        </button>
                        <div className="text-end d-none d-md-block">
                            <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '14px' }}>{user?.name || "Org Admin"}</h6>
                            <small className="text-muted" style={{ fontSize: '12px' }}>{user?.email || "admin@lms.com"}</small>
                        </div>
                        <div className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center fw-bold text-uppercase shadow-sm" style={{ width: '40px', height: '40px', fontSize: '14px' }}>
                            {user?.name ? user.name.charAt(0) : 'A'}
                        </div>

                    </div>
                </div>
            </nav>

            <div className="d-flex flex-grow-1 position-relative">
                {/* SIDEBAR */}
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
                            <h6 className="m-0 fw-bold text-uppercase tracking-wider text-muted" style={{ fontSize: '11px' }}>{user?.role || 'ORG_ADMIN'} Panel</h6>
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
                            <h4 className="fw-bold text-dark m-0">Welcome back, {user?.name || 'Organization Admin'}!</h4>
                            <p className="text-muted small m-0 mt-1">Manage your organization's batches, courses and teachers.</p>
                        </div>
                        <span className="badge bg-white text-dark shadow-sm px-3 py-2 border rounded-pill fw-semibold font-monospace" style={{ fontSize: '12px' }}>
                            Role: {user?.role || 'ORG_ADMIN'}
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="text-center my-5 py-5">
                            <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                            <p className="text-muted mt-2 small">Loading organization data...</p>
                        </div>
                    ) : (
                        <>
                            {/* Dashboard Overview */}
                            {activeTab === 'overview' && (
                                <div className="fade-in">
                                    <OrgDashboardOverview orgSlug={orgSlug} stats={stats} />
                                </div>
                            )}

                            {/* Batches Management */}
                            {activeTab === 'batches' && (
                                <div className="fade-in">
                                    <BatchesManagementPage orgSlug={orgSlug} />
                                </div>
                            )}

                            {/* Courses Management */}
                            {activeTab === 'courses' && (
                                <div className="fade-in">
                                    <OrgCoursesManagementPage orgSlug={orgSlug} />
                                </div>
                            )}

                            {/* Registered Students */}
                            {activeTab === 'registered-students' && (
                                <div className="fade-in">
                                    <RegisteredStudentsPage orgSlug={orgSlug} />
                                </div>
                            )}

                            {/* Student Enrollments */}
                            {activeTab === 'enrollments' && (
                                <div className="fade-in">
                                    <OrgStudentEnrollmentPage orgSlug={orgSlug} />
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

            <style jsx="true">{`
                .fade-in {
                    animation: fadeIn 0.3s ease-in-out;
                }
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .transition-all {
                    transition: all 0.2s ease-in-out;
                }
                .hover-opacity-100:hover {
                    opacity: 1 !important;
                }
            `}</style>
        </div>
    );
};
export default OrgAdminDashboard;