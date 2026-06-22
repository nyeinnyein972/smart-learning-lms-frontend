import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';

const OrgCourseStructurePage = () => {
    const { courseId } = useParams();
    const navigate = useNavigate();

    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);

    const [showSectionModal, setShowSectionModal] = useState(false);
    const [sectionTitle, setSectionTitle] = useState('');

    const getAuthHeaders = () => {
        const token = localStorage.getItem('token');
        return {
            'Authorization': `Bearer ${token}`
        };
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const headers = getAuthHeaders();

            const sectionRes = await API.get(`/sections/course/${courseId}`, { headers });

            const sectionsData = sectionRes.data.map((sec) => ({
                ...sec,
                isOpen: true
            }));

            setSections(sectionsData);
        } catch (error) {
            console.error("Error fetching sections:", error);
            if (error.response?.status === 401) {
                alert("Session expired. Please login again.");
                navigate(`/login`);
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [courseId]);

    const toggleSection = (secId) => {
        setSections(sections.map(sec => sec.id === secId ? { ...sec, isOpen: !sec.isOpen } : sec));
    };

    const handleAddSection = async (e) => {
        e.preventDefault();
        if (!sectionTitle.trim()) {
            alert("Please enter a section title");
            return;
        }

        try {
            const headers = getAuthHeaders();
            const newSection = {
                title: sectionTitle.trim(),
                position: sections.length + 1,
                course: { id: parseInt(courseId) }
            };

            await API.post(`/sections/create`, newSection, { headers });
            setSectionTitle('');
            setShowSectionModal(false);
            fetchData();
        } catch (error) {
            console.error("Error creating section:", error);
            alert(error.response?.data?.message || "Failed to create the section. Please try again.");
        }
    };

    const handleDeleteSection = async (id) => {
        if (window.confirm("Are you sure you want to delete this section and all of its lessons?")) {
            try {
                const headers = getAuthHeaders();
                await API.delete(`/sections/delete/${id}`, { headers });
                fetchData();
            } catch (error) {
                console.error("Error deleting section:", error);
                alert(error.response?.data?.message || "Could not delete the section.");
            }
        }
    };

    const handleEditSection = async (id, currentTitle) => {
        const newTitle = prompt("Enter new section title:", currentTitle);
        if (newTitle && newTitle.trim()) {
            try {
                const headers = getAuthHeaders();
                await API.put(`/sections/update/${id}`, {
                    title: newTitle.trim()
                }, { headers });
                fetchData();
            } catch (error) {
                console.error("Error updating section:", error);
                alert("Failed to update section.");
            }
        }
    };

    return (
        <div className="container py-4" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
            <div className="d-flex justify-content-between align-items-center mb-4 bg-white p-4 rounded-4 shadow-sm">
                <div>
                    <button onClick={() => navigate(-1)} className="btn btn-sm btn-light text-muted mb-2">
                        ← Back to Dashboard
                    </button>
                    <h2 className="fw-bold text-dark mb-0">Course Sections</h2>
                    <small className="text-muted">Manage your course sections</small>
                </div>
                <button
                    className="btn btn-indigo px-4 py-2 rounded-3 fw-semibold text-white shadow-sm"
                    style={{ backgroundColor: '#4f46e5', border: 'none' }}
                    onClick={() => setShowSectionModal(true)}
                >
                    + Add New Section
                </button>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="text-muted mt-2">Loading sections...</p>
                </div>
            ) : sections.length === 0 ? (
                <div className="text-center bg-white p-5 rounded-4 shadow-sm my-5 border border-dashed">
                    <span style={{ fontSize: '3rem' }}>📂</span>
                    <h4 className="fw-bold text-dark mt-3">No Sections Found</h4>
                    <p className="text-muted">Click the "+ Add New Section" button above to start building.</p>
                </div>
            ) : (
                <div className="d-flex flex-column gap-3">
                    {sections.map((section, index) => (
                        <div key={section.id} className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                            <div className="card-header border-0 bg-white p-3 d-flex justify-content-between align-items-center">
                                <div className="d-flex align-items-center gap-3 flex-grow-1" onClick={() => toggleSection(section.id)} style={{ cursor: 'pointer' }}>
                                    <span className="badge rounded-pill bg-light text-primary border px-3 py-2 fw-bold">
                                        Section {index + 1}
                                    </span>
                                    <h5 className="fw-bold text-dark mb-0">{section.title}</h5>
                                    <span className="text-muted">({section.lessons?.length || 0} Lessons)</span>
                                </div>

                                <div className="d-flex gap-2">

                                    <button
                                        className="btn btn-sm btn-outline-danger rounded-3 border-0"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteSection(section.id);
                                        }}
                                    >
                                        🗑️ Delete
                                    </button>
                                </div>
                            </div>

                        </div>
                    ))}
                </div>
            )}

            {/* Add Section Modal */}
            {showSectionModal && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 rounded-4 shadow">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">Add New Section</h5>
                                <button type="button" className="btn-close" onClick={() => setShowSectionModal(false)}></button>
                            </div>
                            <form onSubmit={handleAddSection}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold text-secondary">Section Title</label>
                                        <input
                                            type="text"
                                            className="form-control rounded-3"
                                            required
                                            placeholder="e.g. Chapter 1: Introduction"
                                            value={sectionTitle}
                                            onChange={(e) => setSectionTitle(e.target.value)}
                                            autoFocus
                                        />
                                    </div>

                                </div>
                                <div className="modal-footer border-0">
                                    <button type="button" className="btn btn-light rounded-3" onClick={() => setShowSectionModal(false)}>
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn text-white rounded-3" style={{ backgroundColor: '#4f46e5' }}>
                                        Save Section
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

export default OrgCourseStructurePage;