import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import API from '../services/api';
import { fetchEnrollmentsByBatch, updateEnrollmentStatus, clearNotification, clearError } from '../features/enrollment/enrollmentSlice';

const OrgStudentEnrollmentPage = () => {
    const { orgSlug } = useParams();
    const dispatch = useDispatch();

    const { enrollments, isLoading, error: reduxError, notification: reduxNotification } = useSelector((state) => state.enrollment);

    const [batches, setBatches] = useState([]);
    const [selectedBatchId, setSelectedBatchId] = useState('');
    const [isBatchLoading, setIsBatchLoading] = useState(false);
    const [localError, setLocalError] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [activeSubTab, setActiveSubTab] = useState('PENDING');

    const [actionLoading, setActionLoading] = useState(false);
    const [actionEnrollmentId, setActionEnrollmentId] = useState(null);

    const fetchBatches = async () => {
        setIsBatchLoading(true);
        setLocalError('');
        try {
            const token = localStorage.getItem('token');
            const response = await API.get(`${orgSlug}/admin/batches/all`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const batchData = response?.data || [];
            setBatches(batchData);

            if (batchData.length > 0) {
                setSelectedBatchId(batchData[0].id);
            }
        } catch (err) {
            console.error("Fetch Batches Error:", err);
            setLocalError("Failed to fetch batches.");
        } finally {
            setIsBatchLoading(false);
        }
    };

    useEffect(() => {
        fetchBatches();
        return () => {
            dispatch(clearNotification());
            dispatch(clearError());
        };
    }, [orgSlug, dispatch]);

    useEffect(() => {
        if (selectedBatchId) {
            console.log("📤 Fetching enrollments for batch:", selectedBatchId);
            dispatch(fetchEnrollmentsByBatch({ orgSlug, batchId: selectedBatchId }));
        }
    }, [selectedBatchId, orgSlug, dispatch]);

    useEffect(() => {
        if (reduxNotification?.message) {
            const timer = setTimeout(() => {
                dispatch(clearNotification());
                if (selectedBatchId) {
                    console.log("🔄 Refreshing enrollments after action...");
                    dispatch(fetchEnrollmentsByBatch({ orgSlug, batchId: selectedBatchId }));
                }
            }, 1500); //1.5s delay
            return () => clearTimeout(timer);
        }
    }, [reduxNotification, dispatch, selectedBatchId, orgSlug]);

    const handleEnrollmentAction = (enrollmentId, action, studentName, courseTitle) => {
        const actionLabels = {
            'REJECT': 'reject',
            'APPROVE': 'approve',
            'REMOVE': 'remove'
        };

        const confirmMessage = studentName && courseTitle
            ? `Are you sure you want to ${actionLabels[action] || action.toLowerCase()} "${studentName}" from "${courseTitle}"?`
            : `Are you sure you want to ${actionLabels[action] || action.toLowerCase()} this student?`;

        if (!window.confirm(confirmMessage)) {
            return;
        }

        setActionLoading(true);
        setActionEnrollmentId(enrollmentId);

        console.log(`📤 ${action} enrollment:`, enrollmentId);

        dispatch(updateEnrollmentStatus({
            orgSlug,
            enrollmentId,
            action,
            batchId: selectedBatchId
        })).then((result) => {
            setActionLoading(false);
            setActionEnrollmentId(null);

            console.log("🔄 Refreshing enrollments after action...");
            dispatch(fetchEnrollmentsByBatch({ orgSlug, batchId: selectedBatchId }));

        }).catch((error) => {
            console.error("❌ Action failed:", error);
            setActionLoading(false);
            setActionEnrollmentId(null);
        });
    };

    const filteredEnrollments = enrollments.filter(item => {
        const matchesStatus = item.status?.toUpperCase() === activeSubTab.toUpperCase();
        const name = item.studentName || item.student?.name || '';
        const email = item.studentEmail || item.student?.email || '';
        const courseTitle = item.courseTitle || item.course?.title || '';
        const matchesSearch =
            name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            courseTitle.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) + " " +
            date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    };

    const getCurrentBatchName = () => {
        const batch = batches.find(b => b.id === parseInt(selectedBatchId));
        return batch ? batch.name : 'Select Batch';
    };

    const pendingCount = enrollments.filter(e => e.status?.toUpperCase() === 'PENDING').length;
    const approvedCount = enrollments.filter(e => e.status?.toUpperCase() === 'APPROVED').length;
    const rejectedCount = enrollments.filter(e => e.status?.toUpperCase() === 'REJECTED').length;

    return (
        <div className="animate-fade-in">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <h2 className="fw-bold text-dark mb-2">Student Enrollment Management</h2>
                    <p className="text-muted small m-0">Manage student enrollments by batch</p>
                </div>

                <div className="d-flex align-items-center gap-2">
                    <span className="text-secondary small fw-bold text-nowrap">📦 Select Batch:</span>
                    {isBatchLoading ? (
                        <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
                    ) : (
                        <select
                            className="form-select form-select-sm border shadow-none bg-white py-2 px-3 fw-bold text-dark"
                            style={{ borderRadius: '8px', minWidth: '220px', borderColor: '#e2e8f0' }}
                            value={selectedBatchId}
                            onChange={(e) => setSelectedBatchId(e.target.value)}
                            disabled={batches.length === 0}
                        >
                            {batches.length === 0 ? (
                                <option value="">No batches available</option>
                            ) : (
                                batches.map(batch => (
                                    <option key={batch.id} value={batch.id}>
                                        {batch.name} ({batch.year || 'No Year'})
                                    </option>
                                ))
                            )}
                        </select>
                    )}
                </div>
            </div>

            {selectedBatchId && batches.length > 0 && (
                <div className="card border-0 shadow-sm p-3 mb-4 rounded-4 bg-white">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                            <span className="badge bg-info text-white me-2">📦 {getCurrentBatchName()}</span>
                            <span className="badge bg-secondary text-white">
                                Total: {enrollments.length}
                            </span>
                        </div>
                        <div>
                            <span className="badge bg-warning text-dark me-1">
                                ⏳ Pending: {pendingCount}
                            </span>
                            <span className="badge bg-success text-white me-1">
                                ✅ Approved: {approvedCount}
                            </span>
                            <span className="badge bg-danger text-white">
                                ❌ Rejected: {rejectedCount}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {reduxNotification?.message && (
                <div className={`alert border-0 shadow-sm p-3 mb-4 d-flex align-items-center justify-content-between`}
                    style={{
                        borderRadius: '12px',
                        backgroundColor: reduxNotification.type === 'success' ? '#dcfce7' : '#fee2e2',
                        color: reduxNotification.type === 'success' ? '#166534' : '#991b1b'
                    }}>
                    <div className="d-flex align-items-center gap-2">
                        <span>{reduxNotification.type === 'success' ? '✨' : '⚠️'}</span>
                        <div className="small fw-semibold">{reduxNotification.message}</div>
                    </div>
                    <button type="button" className="btn-close shadow-none" style={{ fontSize: '10px' }}
                        onClick={() => dispatch(clearNotification())} />
                </div>
            )}

            {(localError || reduxError) && (
                <div className="alert alert-danger border-0 shadow-sm p-3 mb-4 d-flex align-items-center gap-2"
                    style={{ borderRadius: '12px', backgroundColor: '#fee2e2', color: '#991b1b' }}>
                    <span>🚨</span>
                    <div className="small fw-bold">{localError || reduxError}</div>
                </div>
            )}

            {/* Filter */}
            <div className="card border-0 shadow-sm p-3 mb-4 rounded-4 bg-white">
                <div className="row g-3 align-items-center">
                    <div className="col-12 col-md-5">
                        <div className="input-group border rounded-3 bg-light px-2 py-1 align-items-center" style={{ borderColor: '#e2e8f0' }}>
                            <span className="text-muted ms-1" style={{ fontSize: '14px' }}>🔍</span>
                            <input type="text" className="form-control border-0 bg-transparent shadow-none"
                                placeholder="Search by student name, email or course..." style={{ fontSize: '14px' }}
                                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                disabled={!selectedBatchId || isLoading} />
                            {searchQuery && (
                                <button className="btn btn-sm text-muted border-0" onClick={() => setSearchQuery('')}>✕</button>
                            )}
                        </div>
                    </div>

                    <div className="col-12 col-md-7 d-flex justify-content-md-end gap-2 flex-wrap">
                        <button onClick={() => setActiveSubTab('PENDING')}
                            className={`btn btn-sm px-4 py-2 fw-bold rounded-3 transition-all ${activeSubTab === 'PENDING' ? 'bg-warning text-dark shadow-sm' : 'btn-light border-0 text-secondary bg-transparent'}`}
                            style={{ fontSize: '13px' }} disabled={!selectedBatchId || isLoading}>
                            ⏳ Pending ({pendingCount})
                        </button>
                        <button onClick={() => setActiveSubTab('APPROVED')}
                            className={`btn btn-sm px-4 py-2 fw-bold rounded-3 transition-all ${activeSubTab === 'APPROVED' ? 'bg-success text-white shadow-sm' : 'btn-light border-0 text-secondary bg-transparent'}`}
                            style={{ fontSize: '13px' }} disabled={!selectedBatchId || isLoading}>
                            ✅ Approved ({approvedCount})
                        </button>
                        <button onClick={() => setActiveSubTab('REJECTED')}
                            className={`btn btn-sm px-4 py-2 fw-bold rounded-3 transition-all ${activeSubTab === 'REJECTED' ? 'bg-danger text-white shadow-sm' : 'btn-light border-0 text-secondary bg-transparent'}`}
                            style={{ fontSize: '13px' }} disabled={!selectedBatchId || isLoading}>
                            ❌ Rejected ({rejectedCount})
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="text-center my-5 py-5">
                    <div className="spinner-border text-primary spinner-border-sm" role="status" />
                    <p className="text-muted mt-2 small">Loading enrollments...</p>
                </div>
            ) : !selectedBatchId || batches.length === 0 ? (
                <div className="text-center py-5 bg-white shadow-sm rounded-4 border" style={{ minHeight: '260px' }}>
                    <div className="mb-3 opacity-50" style={{ fontSize: '40px' }}>📦</div>
                    <h6 className="fw-bold text-dark mb-1">No Batches Found</h6>
                    <p className="text-muted small mb-0 px-3">No batches created yet.</p>
                </div>
            ) : filteredEnrollments.length === 0 ? (
                <div className="text-center py-5 bg-white shadow-sm rounded-4 border" style={{ minHeight: '260px' }}>
                    <div className="mb-3 opacity-50" style={{ fontSize: '44px' }}>📂</div>
                    <h6 className="fw-bold text-dark mb-1">No Records Found</h6>
                    <p className="text-muted small mb-0 px-3">
                        No {activeSubTab === 'PENDING' ? 'pending requests' : activeSubTab === 'APPROVED' ? 'approved students' : 'rejected students'} for this batch.
                    </p>
                </div>
            ) : (
                <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light border-bottom text-muted" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                <tr>
                                    <th className="px-4 py-3 fw-bold">Student</th>
                                    <th className="px-4 py-3 fw-bold">Course</th>
                                    <th className="px-4 py-3 fw-bold">Applied Date</th>
                                    <th className="px-4 py-3 fw-bold">Status</th>
                                    <th className="px-4 py-3 fw-bold text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody style={{ fontSize: '14px' }}>
                                {filteredEnrollments.map((item) => {
                                    const isProcessing = actionLoading && actionEnrollmentId === item.id;

                                    return (
                                        <tr key={item.id} className="border-bottom">
                                            <td className="px-4 py-3.5">
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center fw-bold shadow-sm" style={{ width: '38px', height: '38px', fontSize: '13px' }}>
                                                        {item.studentName ? item.studentName.charAt(0).toUpperCase() : 'S'}
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '14px' }}>{item.studentName || "Unknown"}</h6>
                                                        <small className="text-muted" style={{ fontSize: '12px' }}>{item.studentEmail || "no-email@class.com"}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span className="badge bg-primary-subtle text-primary px-3 py-1.5 rounded-2" style={{ fontSize: '12px' }}>
                                                    {item.courseTitle || "Unknown Course"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-muted font-monospace" style={{ fontSize: '12px' }}>
                                                {formatDate(item.enrolledAt || item.createdAt)}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {item.status?.toUpperCase() === 'PENDING' ? (
                                                    <span className="badge bg-warning-subtle text-warning-emphasis font-monospace px-2.5 py-1.5 rounded-2" style={{ fontSize: '11px' }}>⏳ PENDING</span>
                                                ) : item.status?.toUpperCase() === 'APPROVED' ? (
                                                    <span className="badge bg-success-subtle text-success-emphasis font-monospace px-2.5 py-1.5 rounded-2" style={{ fontSize: '11px' }}>✅ APPROVED</span>
                                                ) : (
                                                    <span className="badge bg-danger-subtle text-danger-emphasis font-monospace px-2.5 py-1.5 rounded-2" style={{ fontSize: '11px' }}>❌ REJECTED</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-end">
                                                {item.status?.toUpperCase() === 'PENDING' ? (
                                                    <div className="d-inline-flex gap-2">
                                                        <button
                                                            onClick={() => handleEnrollmentAction(item.id, 'REJECT', item.studentName, item.courseTitle)}
                                                            className="btn btn-sm btn-light border px-3 py-1.5 fw-bold rounded-2 text-danger"
                                                            style={{
                                                                fontSize: '12px',
                                                                opacity: isProcessing ? 0.5 : 1,
                                                                cursor: isProcessing ? 'not-allowed' : 'pointer'
                                                            }}
                                                            disabled={isProcessing}
                                                        >
                                                            {isProcessing ? (
                                                                <span className="spinner-border spinner-border-sm me-1" role="status" />
                                                            ) : (
                                                                '❌ Reject'
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={() => handleEnrollmentAction(item.id, 'APPROVE', item.studentName, item.courseTitle)}
                                                            className="btn btn-sm btn-primary px-3 py-1.5 fw-bold rounded-2"
                                                            style={{
                                                                fontSize: '12px',
                                                                opacity: isProcessing ? 0.5 : 1,
                                                                cursor: isProcessing ? 'not-allowed' : 'pointer'
                                                            }}
                                                            disabled={isProcessing}
                                                        >
                                                            {isProcessing ? (
                                                                <span className="spinner-border spinner-border-sm me-1" role="status" />
                                                            ) : (
                                                                '✅ Approve'
                                                            )}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => {
                                                            if (window.confirm(`Are you sure you want to remove "${item.studentName}" from "${item.courseTitle}"?`)) {
                                                                handleEnrollmentAction(item.id, 'REMOVE', item.studentName, item.courseTitle);
                                                            }
                                                        }}
                                                        className="btn btn-sm btn-light border text-muted px-2.5 py-1.5 rounded-2"
                                                        style={{
                                                            fontSize: '12px',
                                                            opacity: isProcessing ? 0.5 : 1,
                                                            cursor: isProcessing ? 'not-allowed' : 'pointer'
                                                        }}
                                                        disabled={isProcessing}
                                                    >
                                                        {isProcessing ? (
                                                            <span className="spinner-border spinner-border-sm me-1" role="status" />
                                                        ) : (
                                                            '🗑️ Remove'
                                                        )}
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrgStudentEnrollmentPage;