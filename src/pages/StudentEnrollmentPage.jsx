import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import API from '../services/api';
import { fetchEnrollmentsByCourse, updateEnrollmentStatus, clearNotification, clearError } from '../features/enrollment/enrollmentSlice';

const StudentEnrollmentPage = () => {
    const { orgSlug } = useParams();
    const dispatch = useDispatch();

    const { enrollments, isLoading, error: reduxError, notification: reduxNotification } = useSelector((state) => state.enrollment);

    const [courses, setCourses] = useState([]);
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [isCourseLoading, setIsCourseLoading] = useState(false);
    const [localError, setLocalError] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [activeSubTab, setActiveSubTab] = useState('PENDING');

    const fetchCourses = async () => {
        setIsCourseLoading(true);
        setLocalError('');
        try {
            const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
            const role = storedUser?.role;
            const email = storedUser?.email;

            let response;

            if (role === 'Teacher') {
                if (orgSlug && email) {
                    response = await API.get(`/courses/teacher/${orgSlug}/courses`, {
                        params: { email: email }
                    });
                } else {
                    console.warn("Missing orgSlug or email for Teacher course fetching.");
                    setLocalError("User email or Organization Slug is missing.");
                    setIsCourseLoading(false);
                    return;
                }
            } else {
                response = await API.get(`/courses/organization/slug/${orgSlug}`);
            }

            const courseData = response?.data || [];
            setCourses(courseData);

            if (courseData.length > 0) {
                setSelectedCourseId(courseData[0].id);
            }
        } catch (err) {
            console.error("Fetch Courses Error:", err);
            setLocalError("Failed to fetch courses. Please check your API connection or user permissions.");
        } finally {
            setIsCourseLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();

        return () => {
            dispatch(clearNotification());
            dispatch(clearError());
        };
    }, [orgSlug, dispatch]);

    useEffect(() => {
        if (selectedCourseId) {
            dispatch(fetchEnrollmentsByCourse({ orgSlug, courseId: selectedCourseId }));
        }
    }, [selectedCourseId, orgSlug, dispatch]);

    useEffect(() => {
        if (reduxNotification?.message) {
            const timer = setTimeout(() => {
                dispatch(clearNotification());
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [reduxNotification, dispatch]);

    const handleEnrollmentAction = (enrollmentId, action) => {
        dispatch(updateEnrollmentStatus({
            orgSlug,
            enrollmentId,
            action,
            courseId: selectedCourseId
        }));
    };

    const filteredEnrollments = enrollments.filter(item => {
        const matchesStatus = item.status?.toUpperCase() === activeSubTab.toUpperCase();

        const name = item.studentName || item.student?.name || '';
        const email = item.studentEmail || item.student?.email || '';

        const matchesSearch =
            name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            email.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesStatus && matchesSearch;
    });

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) + " " +
            date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="animate-fade-in">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <h2 className="fw-bold text-dark mb-2">Student Enrollment Management</h2>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <span className="text-secondary small fw-bold text-nowrap">📚 Select Course:</span>
                    {isCourseLoading ? (
                        <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
                    ) : (
                        <select
                            className="form-select form-select-sm border shadow-none bg-white py-2 px-3 fw-bold text-dark"
                            style={{ borderRadius: '8px', minWidth: '220px', borderColor: '#e2e8f0' }}
                            value={selectedCourseId}
                            onChange={(e) => setSelectedCourseId(e.target.value)}
                        >
                            {courses.length === 0 ? (
                                <option value="">No courses available</option>
                            ) : (
                                courses.map(course => (
                                    <option key={course.id} value={course.id}>{course.title}</option>
                                ))
                            )}
                        </select>
                    )}
                </div>
            </div>

            {reduxNotification?.message && (
                <div
                    className={`alert border-0 shadow-sm p-3 mb-4 d-flex align-items-center justify-content-between`}
                    style={{
                        borderRadius: '12px',
                        backgroundColor: reduxNotification.type === 'success' ? '#dcfce7' : '#fee2e2',
                        color: reduxNotification.type === 'success' ? '#166534' : '#991b1b'
                    }}
                >
                    <div className="d-flex align-items-center gap-2">
                        <span>{reduxNotification.type === 'success' ? '✨' : '⚠️'}</span>
                        <div className="small fw-semibold">{reduxNotification.message}</div>
                    </div>
                    <button
                        type="button"
                        className="btn-close shadow-none"
                        style={{ fontSize: '10px' }}
                        onClick={() => dispatch(clearNotification())}
                    ></button>
                </div>
            )}

            {(localError || reduxError) && (
                <div className="alert alert-danger border-0 shadow-sm p-3 mb-4 d-flex align-items-center gap-2" style={{ borderRadius: '12px', backgroundColor: '#fee2e2', color: '#991b1b' }}>
                    <span>🚨</span> <div className="small fw-bold">{localError || reduxError}</div>
                </div>
            )}

            {/* Filter Search & Filter Subtabs */}
            <div className="card border-0 shadow-sm p-3 mb-4 rounded-4 bg-white">
                <div className="row g-3 align-items-center">
                    <div className="col-12 col-md-5">
                        <div className="input-group border rounded-3 bg-light px-2 py-1 align-items-center" style={{ borderColor: '#e2e8f0' }}>
                            <span className="text-muted ms-1" style={{ fontSize: '14px' }}>🔍</span>
                            <input
                                type="text"
                                className="form-control border-0 bg-transparent shadow-none"
                                placeholder="Search by student name or email..."
                                style={{ fontSize: '14px' }}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                disabled={!selectedCourseId || isLoading}
                            />
                        </div>
                    </div>

                    <div className="col-12 col-md-7 d-flex justify-content-md-end gap-2">
                        <button
                            onClick={() => setActiveSubTab('PENDING')}
                            className={`btn btn-sm px-4 py-2 fw-bold rounded-3 transition-all ${activeSubTab === 'PENDING' ? 'bg-warning text-dark shadow-sm' : 'btn-light border-0 text-secondary bg-transparent'}`}
                            style={{ fontSize: '13px' }}
                            disabled={!selectedCourseId || isLoading}
                        >
                            ⏳ Pending Requests ({enrollments.filter(e => e.status?.toUpperCase() === 'PENDING').length})
                        </button>

                        <button
                            onClick={() => setActiveSubTab('APPROVED')}
                            className={`btn btn-sm px-4 py-2 fw-bold rounded-3 transition-all ${activeSubTab === 'APPROVED' ? 'bg-success text-white shadow-sm' : 'btn-light border-0 text-secondary bg-transparent'}`}
                            style={{ fontSize: '13px' }}
                            disabled={!selectedCourseId || isLoading}
                        >
                            🟢 Approved Students ({enrollments.filter(e => e.status?.toUpperCase() === 'APPROVED').length})
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="text-center my-5 py-5">
                    <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                    <p className="text-muted mt-2 small">Loading entries from Redux Store...</p>
                </div>
            ) : !selectedCourseId ? (
                <div className="text-center py-5 bg-white shadow-sm rounded-4 border d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '260px' }}>
                    <div className="mb-3 opacity-50" style={{ fontSize: '40px' }}>⚠️</div>
                    <h6 className="fw-bold text-dark mb-1">No Courses Found</h6>
                    <p className="text-muted small mb-0 px-3">There are no courses created in this organization yet.</p>
                </div>
            ) : filteredEnrollments.length === 0 ? (
                <div className="text-center py-5 bg-white shadow-sm rounded-4 border d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '260px' }}>
                    <div className="mb-3 opacity-50" style={{ fontSize: '44px' }}>📂</div>
                    <h6 className="fw-bold text-dark mb-1">No Records Found</h6>
                    <p className="text-muted small mb-0 px-3">
                        There are no {activeSubTab === 'PENDING' ? 'pending requests' : 'approved students'} for the selected course.
                    </p>
                </div>
            ) : (
                <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light border-bottom text-muted" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                <tr>
                                    <th className="px-4 py-3 fw-bold">Student Profile</th>
                                    <th className="px-4 py-3 fw-bold">Applied/Enrolled Date</th>
                                    <th className="px-4 py-3 fw-bold">Status Badge</th>
                                    <th className="px-4 py-3 fw-bold text-center">Management Actions</th>
                                </tr>
                            </thead>
                            <tbody style={{ fontSize: '14px' }}>
                                {filteredEnrollments.map((item) => (
                                    <tr key={item.id} className="border-bottom" style={{ transition: 'background-color 0.15s ease' }}>
                                        <td className="px-4 py-3.5">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center fw-bold shadow-sm" style={{ width: '38px', height: '38px', fontSize: '13px' }}>
                                                    {item.studentName ? item.studentName.charAt(0).toUpperCase() : 'S'}
                                                </div>
                                                <div>
                                                    <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '14px' }}>{item.studentName || item.student?.name || "Unknown Student"}</h6>
                                                    <small className="text-muted" style={{ fontSize: '12px' }}>{item.studentEmail || item.student?.email || "no-email@class.com"}</small>
                                                </div>
                                            </div>
                                        </td>

                                        <td className="px-4 py-3.5 text-muted font-monospace" style={{ fontSize: '12px' }}>
                                            {formatDate(item.requestedAt || item.enrolledAt)}
                                        </td>

                                        <td className="px-4 py-3.5">
                                            {item.status?.toUpperCase() === 'PENDING' ? (
                                                <span className="badge bg-warning-subtle text-warning-emphasis font-monospace px-2.5 py-1.5 rounded-2" style={{ fontSize: '11px' }}>
                                                    ⏳ PENDING REQUEST
                                                </span>
                                            ) : (
                                                <span className="badge bg-success-subtle text-success-emphasis font-monospace px-2.5 py-1.5 rounded-2" style={{ fontSize: '11px' }}>
                                                    🟢 ACTIVE MEMBER
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-4 py-3.5 text-center">
                                            {item.status?.toUpperCase() === 'PENDING' ? (
                                                <div className="d-inline-flex gap-2">
                                                    <button
                                                        onClick={() => handleEnrollmentAction(item.id, 'REJECT')}
                                                        className="btn btn-sm btn-light border px-3 py-1.5 fw-bold rounded-2 text-danger"
                                                        style={{ fontSize: '12px', backgroundColor: 'rgba(220, 53, 69, 0.02)' }}
                                                    >
                                                        ❌ Reject
                                                    </button>
                                                    <button
                                                        onClick={() => handleEnrollmentAction(item.id, 'APPROVE')}
                                                        className="btn btn-sm btn-primary px-3 py-1.5 fw-bold rounded-2"
                                                        style={{ fontSize: '12px' }}
                                                    >
                                                        ✅ Approve Entry
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        if (window.confirm("Are you sure you want to remove this student from the course?")) {
                                                            handleEnrollmentAction(item.id, 'REJECT');
                                                        }
                                                    }}
                                                    className="btn btn-sm btn-light border text-muted px-2.5 py-1.5 rounded-2"
                                                    style={{ fontSize: '12px' }}
                                                >
                                                    Remove Student
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentEnrollmentPage;