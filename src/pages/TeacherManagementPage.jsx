import React, { useState, useEffect } from 'react';
import API from '../services/api';

const TeachersManagementPage = ({ orgSlug }) => {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [newTeacherName, setNewTeacherName] = useState("");
    const [newTeacherEmail, setNewTeacherEmail] = useState("");
    const [newTeacherPassword, setNewTeacherPassword] = useState("");

    const fetchTeachers = async () => {
        setLoading(true);
        const token = localStorage.getItem("token");
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        try {
            const response = await API.get(`${orgSlug}/admin/teachers`, { headers });
            const fetchedTeachers = Array.isArray(response.data) ? response.data : (response.data.content || []);
            setTeachers(fetchedTeachers.filter(t => t.role?.toLowerCase() === 'teacher'));
        } catch (error) {
            console.error("Error fetching teachers:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (orgSlug) fetchTeachers();
    }, [orgSlug]);

    const handleCreateTeacher = async (e) => {
        e.preventDefault();
        if (!newTeacherName.trim() || !newTeacherEmail.trim() || !newTeacherPassword.trim()) {
            return alert("Please fill in all fields.");
        }

        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append("name", newTeacherName);
            formData.append("email", newTeacherEmail);
            formData.append("password", newTeacherPassword);
            formData.append("role", "Teacher");

            await API.post(`/${orgSlug}/users/register`, formData);
            alert(`✨ Teacher "${newTeacherName}" registered successfully!`);

            setNewTeacherName("");
            setNewTeacherEmail("");
            setNewTeacherPassword("");
            setShowCreateModal(false);
            fetchTeachers();
        } catch (error) {
            console.error("Register Teacher Error:", error);
            alert(error.response?.data?.message || "Failed to register teacher.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteTeacher = async (teacher) => {
        if (!window.confirm(`Delete ${teacher.name} permanently?`)) return;
        try {
            await API.delete(`/${orgSlug}/users/delete/${teacher.id}`);
            alert("Teacher deleted successfully!");
            fetchTeachers();
        } catch (err) {
            console.error("Delete Error:", err);
            alert("Failed to delete teacher.");
        }
    };

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <div>
                    <h4 className="fw-bold text-dark mb-1">Teachers Management</h4>
                    <p className="text-muted small m-0">Manage all teachers in your organization</p>
                </div>
                <button onClick={() => setShowCreateModal(true)} className="btn btn-primary btn-sm px-4 py-2 rounded-3 fw-bold shadow-sm">
                    ➕ Add Teacher
                </button>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary spinner-border-sm"></div>
                    <p className="text-muted mt-2 small">Loading teachers...</p>
                </div>
            ) : teachers.length === 0 ? (
                <div className="text-center py-5 bg-white rounded-4 shadow-sm">
                    <div style={{ fontSize: '48px' }}>👨‍🏫</div>
                    <p className="mt-3 text-muted">No teachers found.</p>
                    <button onClick={() => setShowCreateModal(true)} className="btn btn-primary btn-sm mt-2">
                        Add Your First Teacher
                    </button>
                </div>
            ) : (
                <div className="card border-0 shadow-sm rounded-4">
                    <div className="table-responsive">
                        <table className="table table-hover mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th className="py-3 px-4">ID</th>
                                    <th className="py-3 px-4">Name</th>
                                    <th className="py-3 px-4">Email</th>
                                    <th className="py-3 px-4">Role</th>
                                    <th className="py-3 px-4 text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {teachers.map(teacher => (
                                    <tr key={teacher.id}>
                                        <td className="py-3 px-4">#{teacher.id}</td>
                                        <td className="py-3 px-4 fw-bold">{teacher.name}</td>
                                        <td className="py-3 px-4 text-muted">{teacher.email}</td>
                                        <td className="py-3 px-4">
                                            <span className="badge bg-primary-subtle text-primary px-3 py-1">{teacher.role}</span>
                                        </td>
                                        <td className="py-3 px-4 text-end">
                                            <button
                                                onClick={() => handleDeleteTeacher(teacher)}
                                                className="btn btn-sm btn-outline-danger px-3"
                                            >
                                                🗑️ Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {showCreateModal && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', position: 'fixed', inset: 0, zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4">
                            <div className="modal-header bg-primary text-white border-0 rounded-top-4">
                                <h5 className="modal-title fw-bold">Add New Teacher</h5>
                                <button type="button" className="btn-close btn-close-white" onClick={() => setShowCreateModal(false)}></button>
                            </div>
                            <form onSubmit={handleCreateTeacher}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label fw-bold small">Full Name</label>
                                        <input type="text" className="form-control" value={newTeacherName} onChange={(e) => setNewTeacherName(e.target.value)} placeholder="e.g. John Doe" required autoFocus />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-bold small">Email Address</label>
                                        <input type="email" className="form-control" value={newTeacherEmail} onChange={(e) => setNewTeacherEmail(e.target.value)} placeholder="teacher@example.com" required />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-bold small">Password</label>
                                        <input type="password" className="form-control" value={newTeacherPassword} onChange={(e) => setNewTeacherPassword(e.target.value)} placeholder="••••••••" required />
                                    </div>
                                </div>
                                <div className="modal-footer border-0">
                                    <button type="button" className="btn btn-light" onClick={() => setShowCreateModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                                        {isSubmitting ? "Adding..." : "Add Teacher"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TeachersManagementPage;