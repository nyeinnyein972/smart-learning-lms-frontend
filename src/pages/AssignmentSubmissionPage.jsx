import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast, { Toaster } from 'react-hot-toast';
import API from '../services/api';
import { fetchAssignmentsByCourse, fetchSubmissionsByAssignment, gradeSubmission, clearSubmissionState } from '../features/submission/submissionSlice';

const AssignmentSubmissionPage = () => {
    const { orgSlug } = useParams();
    const dispatch = useDispatch();

    const { assignments, submissions, loading: reduxLoading } = useSelector(state => state.submission);

    const [courses, setCourses] = useState([]);
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    const [showModal, setShowModal] = useState(false);
    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [gradeMarks, setGradeMarks] = useState('');
    const [gradeFeedback, setGradeFeedback] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                const role = storedUser?.role;
                const email = storedUser?.email;

                let res;

                if (role === 'Teacher') {
                    if (orgSlug && email) {
                        res = await API.get(`/courses/teacher/${orgSlug}/courses`, {
                            params: { email: email }
                        });
                    } else {
                        console.warn("Missing orgSlug or email for Teacher course fetching.");
                        toast.error("User email or Organization Slug is missing.");
                        return;
                    }
                } else {
                    res = await API.get(`/courses/organization/slug/${orgSlug}`);
                }

                setCourses(res?.data || []);
                if (res?.data && res.data.length > 0) {
                    setSelectedCourseId(res.data[0].id);
                }
            } catch (error) {
                console.error("Error fetching courses:", error);
                toast.error("Failed to fetch courses.");
            }
        };

        fetchCourses();

        return () => { dispatch(clearSubmissionState()); };
    }, [orgSlug, dispatch]);

    useEffect(() => {
        if (selectedCourseId) {
            setSelectedAssignmentId('');
            dispatch(fetchAssignmentsByCourse(selectedCourseId)).then((action) => {
                if (action.payload && action.payload.length > 0) {
                    setSelectedAssignmentId(action.payload[0].id);
                }
            });
        }
    }, [selectedCourseId, dispatch]);

    useEffect(() => {
        if (selectedAssignmentId) {
            dispatch(fetchSubmissionsByAssignment(selectedAssignmentId));
        }
    }, [selectedAssignmentId, dispatch]);

    const filteredSubmissions = submissions.filter(sub => {
        const matchesSearch = sub.studentName?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || sub.status?.toUpperCase() === statusFilter.toUpperCase();
        return matchesSearch && matchesStatus;
    });

    const handleOpenModal = (submission) => {
        setSelectedSubmission(submission);
        setGradeMarks(submission.marks || '');
        setGradeFeedback(submission.feedback || '');
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedSubmission(null);
    };

    const handleSubmitGrade = () => {
        if (!gradeMarks || isNaN(gradeMarks)) {
            toast.error("Please enter a valid mark.");
            return;
        }

        const maxMarks = selectedSubmission?.totalMarks || 100;
        if (parseInt(gradeMarks) > maxMarks) {
            toast.error(`Marks cannot exceed total marks (${maxMarks}).`);
            return;
        }
        if (parseInt(gradeMarks) < 0) {
            toast.error("Marks cannot be negative.");
            return;
        }

        setIsSubmitting(true);
        dispatch(gradeSubmission({
            submissionId: selectedSubmission.submissionId,
            marks: parseInt(gradeMarks),
            feedback: gradeFeedback
        }))
            .unwrap()
            .then(() => {
                toast.success("Successfully graded!");
                handleCloseModal();
            })
            .catch((err) => {
                toast.error(err || "Failed to grade submission.");
            })
            .finally(() => {
                setIsSubmitting(false);
            });
    };

    const getStatusBadge = (status) => {
        switch (status?.toUpperCase()) {
            case 'GRADED': return <span className="badge bg-success rounded-pill px-3 py-2"><i className="bi bi-check-circle me-1"></i> Graded</span>;
            case 'SUBMITTED': return <span className="badge bg-skyblue rounded-pill px-3 py-2"><i className="bi bi-file-earmark-arrow-up me-1"></i> Submitted</span>;
            default: return <span className="badge bg-secondary opacity-75 rounded-pill px-3 py-2"><i className="bi bi-dash-circle me-1"></i> Not Submitted</span>;
        }
    };

    const isPdf = (url) => url?.toLowerCase().endsWith('.pdf');

    return (
        <div className="container-fluid py-4 min-vh-100 bg-light animate-fade-in">
            <Toaster position="top-right" />

            <div>
                <div className="text-start">
                    <h2 className="fw-bold text-dark mb-3">Assignment Submissions & Grading</h2>
                </div>
            </div>

            {/* Filter */}
            <div className="card border-0 shadow-sm rounded-4 mb-4">
                <div className="card-body p-4">
                    <div className="row g-3">
                        <div className="col-md-3">
                            <label className="form-label fw-semibold text-muted small">Filter Course</label>
                            <select
                                className="form-select border-skyblue-light focus-ring-skyblue"
                                value={selectedCourseId}
                                onChange={(e) => setSelectedCourseId(e.target.value)}
                            >
                                <option value="" disabled>Select a course</option>
                                {courses.map(c => (
                                    <option key={c.id} value={c.id}>{c.title}</option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label fw-semibold text-muted small">Select Assignment</label>
                            <select
                                className="form-select border-skyblue-light focus-ring-skyblue"
                                value={selectedAssignmentId}
                                onChange={(e) => setSelectedAssignmentId(e.target.value)}
                                disabled={!assignments.length}
                            >
                                <option value="" disabled>Assignment not found</option>
                                {assignments.map(a => (
                                    <option key={a.id} value={a.id}>{a.title}</option>
                                ))}
                            </select>
                        </div>

                        <div className="p-3 bg-light d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div className="d-flex align-items-center gap-2 bg-white px-3 py-1.5 rounded-3 border" style={{ maxWidth: '350px', width: '100%' }}>
                                <span>🔍</span>
                                <input type="text" className="form-control border-0 p-0 text-sm shadow-none bg-transparent" placeholder="Search student name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                            </div>

                            {/* Status Filters */}
                            <div className="d-flex flex-wrap gap-2 pt-3">
                                <span className="text-muted small fw-semibold me-2 align-self-center">Filter by Status:</span>
                                {['ALL', 'NOT SUBMITTED', 'SUBMITTED', 'GRADED'].map(status => (
                                    <button
                                        key={status}
                                        className={`btn btn-sm rounded-pill px-3 ${statusFilter === status ? 'btn-skyblue text-white shadow-sm' : 'btn-outline-secondary opacity-75'}`}
                                        onClick={() => setStatusFilter(status)}
                                    >
                                        {status.charAt(0) + status.slice(1).toLowerCase()}
                                    </button>
                                ))}
                            </div>

                        </div>
                    </div>


                </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 overflow-hidden">
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="bg-light border-bottom text-muted" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            <tr>
                                <th className="px-4 py-3 fw-bold">Student Profile</th>
                                <th className="px-4 py-3 fw-bold">Submission Date</th>
                                <th className="px-4 py-3 fw-bold">Status</th>
                                <th className="px-4 py-3 fw-bold text-center">Marks</th>
                                <th className="px-4 py-3 fw-bold text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reduxLoading ? (
                                <tr>
                                    <td colSpan="5" className="text-center py-5">
                                        <div className="spinner-border text-skyblue" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : filteredSubmissions.length > 0 ? (
                                filteredSubmissions.map((sub, index) => (
                                    <tr key={sub.submissionId || index} className="animate-fade-in" style={{ animationDelay: `${index * 0.05}s` }}>
                                        <td className="px-4 py-3">
                                            <div className="d-flex align-items-center">
                                                <div className="bg-skyblue-light text-skyblue rounded-circle d-flex align-items-center justify-content-center fw-bold me-3" style={{ width: '40px', height: '40px' }}>
                                                    {sub.studentName?.charAt(0).toUpperCase()}
                                                </div>
                                                <div className="fw-semibold text-dark">{sub.studentName}</div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-muted small">
                                            {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {getStatusBadge(sub.status)}
                                        </td>
                                        <td className="px-4 py-3 text-center fw-bold text-dark-skyblue">
                                            {sub.status === 'Not Submitted' ? '-' : `${sub.marks !== null ? sub.marks : '?'}/${sub.totalMarks || 100}`}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <button
                                                className="btn btn-sm btn-skyblue rounded-pill px-3"
                                                disabled={sub.status === 'Not Submitted'}
                                                onClick={() => handleOpenModal(sub)}
                                            >
                                                {sub.status === 'Graded' ? 'Edit Grade' : 'Grade Now'}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="text-center py-5 text-muted">
                                        <i className="bi bi-inbox fs-1 d-block mb-2 opacity-50"></i>
                                        No submissions found for the selected criteria.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {showModal && selectedSubmission && (
                <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(12, 74, 110, 0.4)', backdropFilter: 'blur(4px)' }} tabIndex="-1">
                    <div className="modal-dialog modal-dialog-centered modal-xl animate-pop">
                        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">

                            <div className="modal-header bg-gradient-skyblue-light border-0 px-4 py-3">
                                <h5 className="modal-title fw-bold text-dark-skyblue d-flex align-items-center">
                                    <i className="bi bi-award me-2 fs-4"></i> Grading: {selectedSubmission.studentName}
                                </h5>
                                <button type="button" className="btn-close" onClick={handleCloseModal}></button>
                            </div>

                            <div className="modal-body p-0 row g-0">
                                {/* File Preview */}
                                <div className="col-lg-8 border-end border-skyblue-light bg-light">
                                    {selectedSubmission.fileUrl ? (
                                        isPdf(selectedSubmission.fileUrl) ? (
                                            <iframe
                                                src={selectedSubmission.fileUrl}
                                                title="Assignment File"
                                                className="w-100"
                                                style={{ height: '600px', border: 'none' }}
                                            ></iframe>
                                        ) : (
                                            <div className="d-flex flex-column align-items-center justify-content-center" style={{ height: '600px' }}>
                                                <i className="bi bi-file-earmark-zip fs-1 text-skyblue mb-3"></i>
                                                <h5 className="text-muted">No Preview Available</h5>
                                                <p className="text-muted small mb-4">This file type cannot be previewed in the browser.</p>
                                                <a href={selectedSubmission.fileUrl} download className="btn btn-skyblue px-4 rounded-pill shadow-sm">
                                                    <i className="bi bi-download me-2"></i> Download File
                                                </a>
                                            </div>
                                        )
                                    ) : (
                                        <div className="d-flex align-items-center justify-content-center text-muted" style={{ height: '600px' }}>
                                            No file attached.
                                        </div>
                                    )}
                                </div>

                                {/* Grading */}
                                <div className="col-lg-4 p-4 d-flex flex-column bg-white">
                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-dark-skyblue">Marks <span className="text-danger">*</span></label>
                                        <div className="input-group input-group-lg shadow-sm rounded-3">
                                            <input
                                                type="number"
                                                className="form-control border-skyblue-light text-center fw-bold fs-4"
                                                value={gradeMarks}
                                                onChange={(e) => setGradeMarks(e.target.value)}
                                                min="0"
                                                max={selectedSubmission.totalMarks}
                                                placeholder="0"
                                            />
                                            <span className="input-group-text bg-skyblue-light text-skyblue border-skyblue-light fw-bold">
                                                / {selectedSubmission.totalMarks || 100}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mb-4 flex-grow-1 d-flex flex-column">
                                        <label className="form-label fw-bold text-dark-skyblue">Feedback (Optional)</label>
                                        <textarea
                                            className="form-control border-skyblue-light shadow-sm flex-grow-1 resize-none"
                                            value={gradeFeedback}
                                            onChange={(e) => setGradeFeedback(e.target.value)}
                                            placeholder="Great job! Keep it up..."
                                        ></textarea>
                                    </div>

                                    <div className="d-grid mt-auto">
                                        <button
                                            className="btn btn-skyblue btn-lg rounded-3 fw-bold shadow-sm"
                                            onClick={handleSubmitGrade}
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting ? (
                                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                            ) : <i className="bi bi-save me-2"></i>}
                                            Save Grade
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .btn-skyblue { background-color: #0ea5e9; color: #fff; border: none; transition: all 0.2s ease; }
                .btn-skyblue:hover { background-color: #0284c7; color: #fff; transform: translateY(-1px); }
                .text-skyblue { color: #0ea5e9 !important; }
                .text-dark-skyblue { color: #0c4a6e !important; }
                .bg-skyblue { background-color: #0ea5e9 !important; }
                .bg-skyblue-light { background-color: #f0f9ff !important; }
                .border-skyblue-light { border-color: #e0f2fe !important; }
                .bg-gradient-skyblue-light { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); }
                .focus-ring-skyblue:focus { box-shadow: 0 0 0 0.25rem rgba(14, 165, 233, 0.25); border-color: #0ea5e9; }
                .resize-none { resize: none; }
                
                .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; opacity: 0; }
                .animate-pop { animation: popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes popIn {
                    0% { opacity: 0; transform: scale(0.95); }
                    100% { opacity: 1; transform: scale(1); }
                }
                
                /* Table Hover Enhancements */
                .table-hover tbody tr { transition: background-color 0.2s ease; }
                .table-hover tbody tr:hover { background-color: #f8fafc; }
            `}</style>
        </div>
    );
};

export default AssignmentSubmissionPage;