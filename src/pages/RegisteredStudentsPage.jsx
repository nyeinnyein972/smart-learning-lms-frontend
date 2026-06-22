import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../services/api';

const RegisteredStudentsPage = () => {
    const { orgSlug } = useParams();
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [deleting, setDeleting] = useState(false);

    const fetchStudents = async () => {
        setLoading(true);
        setError('');
        try {
            const token = localStorage.getItem('token');
            const response = await API.get(`/${orgSlug}/admin/students`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setStudents(response.data || []);
        } catch (error) {
            console.error("Error fetching students:", error);
            setError(error.response?.data?.message || "Failed to fetch students");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStudents();
    }, [orgSlug]);

    const handleDeleteStudent = async (studentId, studentName) => {
        if (!window.confirm(`Are you sure you want to delete student "${studentName}" and all related data?`)) {
            return;
        }

        setDeleting(true);
        try {
            const token = localStorage.getItem('token');
            const response = await API.delete(`/${orgSlug}/admin/students/${studentId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            alert(response.data?.message || "Student deleted successfully!");
            fetchStudents();
        } catch (error) {
            console.error("Error deleting student:", error);
            alert(error.response?.data?.message || "Failed to delete student");
        } finally {
            setDeleting(false);
        }
    };

    const filteredStudents = students.filter(student => {
        const name = student.name?.toLowerCase() || '';
        const email = student.email?.toLowerCase() || '';
        const search = searchQuery.toLowerCase();
        return name.includes(search) || email.includes(search);
    });

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    return (
        <div className="animate-fade-in">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                    <h2 className="fw-bold text-dark mb-2">Registered Students</h2>
                    <p className="text-muted small m-0">Manage all registered students in your organization</p>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-primary text-white">
                        Total: {filteredStudents.length} students
                    </span>
                </div>
            </div>

            {/* Search and Filter */}
            <div className="card border-0 shadow-sm p-3 mb-4 rounded-4 bg-white">
                <div className="row g-3 align-items-center">
                    <div className="col-12 col-md-6">
                        <div className="input-group border rounded-3 bg-light px-2 py-1 align-items-center" style={{ borderColor: '#e2e8f0' }}>
                            <span className="text-muted ms-1" style={{ fontSize: '14px' }}>🔍</span>
                            <input
                                type="text"
                                className="form-control border-0 bg-transparent shadow-none"
                                placeholder="Search by name or email..."
                                style={{ fontSize: '14px' }}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                disabled={loading}
                            />
                            {searchQuery && (
                                <button
                                    className="btn btn-sm text-muted border-0"
                                    onClick={() => setSearchQuery('')}
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            {error && (
                <div className="alert alert-danger border-0 shadow-sm p-3 mb-4 d-flex align-items-center gap-2"
                    style={{ borderRadius: '12px', backgroundColor: '#fee2e2', color: '#991b1b' }}>
                    <span>🚨</span>
                    <div className="small fw-bold">{error}</div>
                </div>
            )}

            {loading ? (
                <div className="text-center my-5 py-5">
                    <div className="spinner-border text-primary spinner-border-sm" role="status" />
                    <p className="text-muted mt-2 small">Loading students...</p>
                </div>
            ) : filteredStudents.length === 0 ? (
                <div className="text-center py-5 bg-white shadow-sm rounded-4 border d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '260px' }}>
                    <div className="mb-3 opacity-50" style={{ fontSize: '44px' }}>👨‍🎓</div>
                    <h6 className="fw-bold text-dark mb-1">No Students Found</h6>
                    <p className="text-muted small mb-0 px-3">
                        {searchQuery ? 'No students match your search.' : 'No registered students in this organization yet.'}
                    </p>
                </div>
            ) : (
                <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light border-bottom text-muted" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                <tr>
                                    <th className="px-4 py-3 fw-bold"></th>
                                    <th className="px-4 py-3 fw-bold">Student</th>
                                    <th className="px-4 py-3 fw-bold">Email</th>
                                    <th className="px-4 py-3 fw-bold">Registered Date</th>
                                </tr>
                            </thead>
                            <tbody style={{ fontSize: '14px' }}>
                                {filteredStudents.map((student, index) => (
                                    <tr key={student.id} className="border-bottom">
                                        <td className="px-4 py-3.5 text-muted font-monospace">
                                            {index + 1}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="rounded-circle bg-dark text-white d-flex align-items-center justify-content-center fw-bold shadow-sm"
                                                    style={{ width: '38px', height: '38px', fontSize: '13px' }}>
                                                    {student.name ? student.name.charAt(0).toUpperCase() : 'S'}
                                                </div>
                                                <div>
                                                    <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '14px' }}>
                                                        {student.name || "Unknown"}
                                                    </h6>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 text-muted" style={{ fontSize: '13px' }}>
                                            {student.email || "-"}
                                        </td>
                                        <td className="px-4 py-3.5 text-muted font-monospace" style={{ fontSize: '12px' }}>
                                            {formatDate(student.createdAt)}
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

export default RegisteredStudentsPage;