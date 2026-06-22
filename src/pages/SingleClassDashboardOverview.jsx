import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../services/api';

const SingleClassDashboardOverview = () => {
    const { orgSlug } = useParams();
    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        fetchDashboardData();
    }, [orgSlug]);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const res = await API.get(`/${orgSlug}/instructor/dashboard-data`);
            setDashboardData(res.data);
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Failed to fetch dashboard data. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleApproveEnrollment = async (enrollmentId) => {
        if (!window.confirm("Are you sure you want to approve this student?")) return;
        try {
            await API.put(`/enrollments/approve/${enrollmentId}`);
            alert("Student enrollment approved successfully! 🎉");
            fetchDashboardData();
        } catch (err) {
            alert("Failed to approve enrollment. Please try again.");
        }
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center min-vh-50 py-5">
                <div className="spinner-border text-info me-3" role="status"></div>
                <span className="text-secondary fw-medium fs-5">Loading dashboard data, please wait...</span>
            </div>
        );
    }

    if (errorMsg) {
        return (
            <div className="container py-5 text-center">
                <div className="alert alert-danger d-inline-block px-5 py-4 rounded-3 shadow-sm border-0" role="alert">
                    <i className="bi bi-exclamation-triangle-fill text-danger fs-3 d-block mb-2"></i>
                    <h5 className="alert-heading fw-bold">Error Encountered</h5>
                    <p className="mb-0 text-muted">{errorMsg}</p>
                </div>
            </div>
        );
    }

    const { stats, pendingEnrollments, upcomingLiveClasses, upcomingDeadlines } = dashboardData || {};

    return (
        <div className="container-fluid p-4 animate-fade-in custom-dashboard-wrapper">

            <div className="row g-4 mb-4">
                {/* Total Courses */}
                <div className="col-12 col-md-6 col-xl-4">
                    <div className="card h-100 border-0 shadow-sm rounded-4 p-3 stat-card">
                        <div className="card-body d-flex align-items-center justify-content-between p-2">
                            <div>
                                <p className="text-muted text-uppercase small fw-bold mb-1 tracking-wider">Active Courses</p>
                                <h3 className="display-6 fw-extrabold text-dark mb-0">{stats?.totalCourses || 0}</h3>
                            </div>
                            <div className="icon-badge bg-info-light text-info rounded-3 p-3 fs-3">
                                <i className="bi bi-journal-bookmark-fill"></i>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pending Requests */}
                <div className="col-12 col-md-6 col-xl-4">
                    <div className="card h-100 border-0 shadow-sm rounded-4 p-3 stat-card">
                        <div className="card-body d-flex align-items-center justify-content-between p-2">
                            <div>
                                <p className="text-muted text-uppercase small fw-bold mb-1 tracking-wider">Pending Approvals</p>
                                <h3 className="display-6 fw-extrabold text-warning mb-0">{stats?.pendingEnrollmentsCount || 0}</h3>
                            </div>
                            <div className="icon-badge bg-warning-light text-warning rounded-3 p-3 fs-3">
                                <i className="bi bi-hourglass-split"></i>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pending Grading */}
                <div className="col-12 col-md-6 col-xl-4">
                    <div className="card h-100 border-0 shadow-sm rounded-4 p-3 stat-card">
                        <div className="card-body d-flex align-items-center justify-content-between p-2">
                            <div>
                                <p className="text-muted text-uppercase small fw-bold mb-1 tracking-wider">Ungraded Tasks</p>
                                <h3 className="display-6 fw-extrabold text-danger mb-0">{stats?.pendingGradingCount || 0}</h3>
                            </div>
                            <div className="icon-badge bg-danger-light text-danger rounded-3 p-3 fs-3">
                                <i className="bi bi-file-earmark-check-fill"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row g-4">

                <div className="col-12 col-lg-8">
                    <div className="d-flex flex-column gap-4">

                        {/*Pending Enrollment Table */}
                        <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                            <div className="card-header bg-white border-0 pt-4 px-4 pb-2 d-flex align-items-center justify-content-between">
                                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                    <i className="bi bi-person-plus text-warning fs-4"></i>
                                    <span>Pending Student Registrations</span>
                                </h5>
                                {pendingEnrollments?.length > 0 && (
                                    <span className="badge bg-warning rounded-pill px-2.5 py-1 text-dark fw-bold">
                                        {pendingEnrollments.length} New
                                    </span>
                                )}
                            </div>
                            <div className="card-body px-4 pb-4">
                                {pendingEnrollments?.length === 0 ? (
                                    <div className="text-center py-5 text-muted">
                                        <i className="bi bi-inbox fs-2 mb-2 d-block text-gray-300"></i>
                                        <p className="small mb-0">No pending student requests available at the moment.</p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table table-hover align-middle mb-0 custom-dashboard-table">
                                            <thead>
                                                <tr className="text-muted small text-uppercase tracking-wider">
                                                    <th className="border-0 pb-3 ps-0">Student Profile</th>
                                                    <th className="border-0 pb-3">Requested Classroom</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {pendingEnrollments.map((req) => (
                                                    <tr key={req.enrollmentId}>
                                                        <td className="py-3 ps-0">
                                                            <div className="d-flex align-items-center gap-3">
                                                                <div className="avatar-placeholder bg-light rounded-circle text-secondary d-flex align-items-center justify-content-center fw-bold">
                                                                    {req.studentName?.charAt(0).toUpperCase()}
                                                                </div>
                                                                <div>
                                                                    <div className="fw-bold text-dark">{req.studentName}</div>
                                                                    <div className="small text-muted">{req.studentEmail}</div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="py-3">
                                                            <span className="badge bg-light text-dark border px-2.5 py-1.5 rounded-3 fw-medium">
                                                                {req.courseTitle}
                                                            </span>
                                                        </td>

                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Upcoming Live Classes */}
                        <div className="card border-0 shadow-sm rounded-4">
                            <div className="card-header bg-white border-0 pt-4 px-4 pb-2">
                                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                    <i className="bi bi-camera-video text-info fs-4"></i>
                                    <span>Upcoming Live Sessions Schedule</span>
                                </h5>
                            </div>
                            <div className="card-body px-4 pb-4">
                                {upcomingLiveClasses?.length === 0 ? (
                                    <div className="text-center py-5 text-muted">
                                        <i className="bi bi-calendar-x fs-2 mb-2 d-block text-gray-300"></i>
                                        <p className="small mb-0">No upcoming live classes have been scheduled yet.</p>
                                    </div>
                                ) : (
                                    <div className="d-flex flex-column gap-3">
                                        {upcomingLiveClasses.map((live) => (
                                            <div key={live.liveClassId} className="live-session-item p-3 rounded-4 border d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 bg-neutral-light transition-all">
                                                <div className="d-flex align-items-start gap-3">
                                                    <div className="live-icon-box bg-info text-white rounded-3 p-2.5 d-flex align-items-center justify-content-center">
                                                        <i className="bi bi-broadcast fs-4"></i>
                                                    </div>
                                                    <div>
                                                        <span className="badge bg-info-light text-info mb-1 font-semibold rounded-2 px-2 py-1 small">
                                                            {live.courseTitle}
                                                        </span>
                                                        <h6 className="fw-bold text-dark mb-1">{live.topic}</h6>
                                                        <p className="small text-muted mb-0 d-flex align-items-center gap-1">
                                                            <i className="bi bi-clock"></i>
                                                            Start Time: {new Date(live.startTime).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                                                        </p>
                                                    </div>
                                                </div>

                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                </div>

                {/* Deadlines */}
                <div className="col-12 col-lg-4">
                    <div className="card border-0 shadow-sm rounded-4 h-100">
                        <div className="card-header bg-white border-0 pt-4 px-4 pb-2">
                            <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                <i className="bi bi-bell text-danger fs-4"></i>
                                <span>Approaching Deadlines</span>
                            </h5>
                        </div>
                        <div className="card-body px-4 pb-4">
                            {upcomingDeadlines?.length === 0 ? (
                                <div className="text-center py-5 text-muted">
                                    <i className="bi bi-check-all text-success fs-1 mb-2 d-block"></i>
                                    <p className="small mb-0">No tight assignment boundaries approaching.</p>
                                </div>
                            ) : (
                                <div className="d-flex flex-column gap-3">
                                    {upcomingDeadlines.map((assign) => (
                                        <div key={assign.assignmentId} className="deadline-card p-3 rounded-4 border-start border-3 border-danger bg-danger-light-subtle shadow-xs">
                                            <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
                                                <span className="small text-muted text-truncate font-medium d-block max-w-180">
                                                    {assign.courseTitle}
                                                </span>
                                                <span className="badge bg-danger-light text-danger rounded px-2 py-0.5 small font-bold text-nowrap">
                                                    {assign.totalMarks} Points
                                                </span>
                                            </div>
                                            <h6 className="fw-bold text-dark mb-2 text-line-clamp">{assign.title}</h6>
                                            <div className="small text-danger font-semibold d-flex align-items-center gap-1 mt-1">
                                                <i className="bi bi-calendar-event"></i>
                                                Due: {new Date(assign.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div>

            <style>{`
                .custom-dashboard-wrapper {
                    background-color: #f8fafc;
                    min-vh: 100vh;
                    font-family: 'Inter', -apple-system, sans-serif;
                }
                .fw-extrabold { font-weight: 800; }
                .tracking-wider { tracking-spacing: 0.05em; }
                .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
                .max-w-180 { max-width: 180px; }
                .bg-neutral-light { background-color: #fcfdfe; }
                
                /* Colors Adjustments */
                .bg-info-light { background-color: #e0f2fe !important; }
                .text-info { color: #0ea5e9 !important; }
                .btn-info { background-color: #0ea5e9 !important; border-color: #0ea5e9 !important; }
                .btn-info:hover { background-color: #0284c7 !important; border-color: #0284c7 !important; }
                .bg-success-light { background-color: #dcfce7 !important; }
                .bg-warning-light { background-color: #fef3c7 !important; }
                .bg-danger-light { background-color: #fee2e2 !important; }
                .bg-danger-light-subtle { background-color: #fff5f5; }

                /* Custom Components Style */
                .stat-card {
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                }
                .stat-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05) !important;
                }
                .avatar-placeholder {
                    width: 40px;
                    height: 40px;
                    font-size: 14px;
                    border: 1px solid #e2e8f0;
                }
                .live-session-item {
                    border: 1px solid #f1f5f9;
                }
                .live-session-item:hover {
                    border-color: #0ea5e9 !important;
                    background-color: #fff !important;
                }
                .deadline-card {
                    border: 1px solid #fee2e2;
                }
                .custom-dashboard-table th {
                    font-size: 11px;
                    color: #64748b !important;
                }
                .custom-dashboard-table tbody tr {
                    border-bottom: 1px solid #f1f5f9;
                }
                .custom-dashboard-table tbody tr:last-child {
                    border-bottom: none;
                }
                
                /* Micro-interactions */
                .hover-lift {
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                }
                .hover-lift:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 6px -1px rgba(14, 165, 233, 0.2) !important;
                }

                /* Layout Utilities */
                .text-line-clamp {
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;  
                    overflow: hidden;
                }

                /* Animations */
                .animate-fade-in { 
                    animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; 
                }
                @keyframes fadeIn { 
                    from { opacity: 0; transform: translateY(12px); } 
                    to { opacity: 1; transform: translateY(0); } 
                }
            `}</style>
        </div>
    );
};

export default SingleClassDashboardOverview;