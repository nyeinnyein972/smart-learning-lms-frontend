import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';

const CourseStructurePage = () => {
    const { courseId } = useParams();
    const navigate = useNavigate();

    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);

    const [showSectionModal, setShowSectionModal] = useState(false);
    const [showLessonModal, setShowLessonModal] = useState(false);
    const [showMaterialModal, setShowMaterialModal] = useState(false);

    const [selectedSectionId, setSelectedSectionId] = useState(null);
    const [selectedLessonId, setSelectedLessonId] = useState(null);

    const [sectionTitle, setSectionTitle] = useState('');

    const [lessonForm, setLessonForm] = useState({ title: '', content: '', videoFile: null });
    const [materialFile, setMaterialFile] = useState(null);

    const [uploading, setUploading] = useState(false);

    const fetchData = async () => {
        try {
            setLoading(true);
            const sectionRes = await API.get(`/sections/course/${courseId}`);

            const sectionsWithLessonsAndMaterials = await Promise.all(
                sectionRes.data.map(async (sec) => {
                    const lessonRes = await API.get(`/lessons/section/${sec.id}`);

                    const lessonsWithMaterials = await Promise.all(
                        lessonRes.data.map(async (les) => {
                            try {
                                const matRes = await API.get(`/materials/lesson/${les.id}`);
                                return { ...les, materials: matRes.data };
                            } catch {
                                return { ...les, materials: [] };
                            }
                        })
                    );

                    return { ...sec, lessons: lessonsWithMaterials, isOpen: true };
                })
            );

            setSections(sectionsWithLessonsAndMaterials);
        } catch (error) {
            console.error("Error fetching course structure:", error);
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
        try {
            const newSection = {
                title: sectionTitle,
                position: sections.length + 1,
                course: { id: parseInt(courseId) }
            };
            await API.post(`/sections/create`, newSection);
            setSectionTitle('');
            setShowSectionModal(false);
            fetchData();
        } catch (error) {
            alert("Failed to create the section. Please try again.");
        }
    };

    const handleAddLesson = async (e) => {
        e.preventDefault();
        try {
            setUploading(true);
            const formData = new FormData();
            formData.append('title', lessonForm.title);
            formData.append('content', lessonForm.content);
            formData.append('sectionId', selectedSectionId);

            if (lessonForm.videoFile) {
                formData.append('attachedFile', lessonForm.videoFile);
            }

            await API.post(`/lessons/create`, formData);

            setLessonForm({ title: '', content: '', videoFile: null });
            setShowLessonModal(false);
            fetchData();
        } catch (error) {
            console.error(error);
            alert("Failed to add the lesson. Please try again.");
        } finally {
            setUploading(false);
        }
    };

    const handleUploadMaterial = async (e) => {
        e.preventDefault();
        if (!materialFile) return alert("Please select a file first.");

        try {
            setUploading(true);
            const formData = new FormData();

            formData.append('file', materialFile);

            await API.post(`/materials/upload/${selectedLessonId}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            alert("Material uploaded successfully!");
            setMaterialFile(null);
            setShowMaterialModal(false);
            fetchData();
        } catch (error) {
            console.error("Upload material error details:", error.response || error);
            alert(`Failed to upload material: ${error.response?.data?.message || error.message}`);
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteSection = async (id) => {
        if (window.confirm("Are you sure you want to delete this section and all of its lessons?")) {
            try {
                await API.delete(`/sections/delete/${id}`);
                fetchData();
            } catch (error) {
                alert("Could not delete the section.");
            }
        }
    };

    const handleDeleteLesson = async (id) => {
        if (window.confirm("Are you sure you want to delete this lesson?")) {
            try {
                await API.delete(`/lessons/delete/${id}`);
                fetchData();
            } catch (error) {
                console.error(error);
            }
        }
    };

    const handleDeleteMaterial = async (id) => {
        if (window.confirm("Are you sure you want to delete this material file?")) {
            try {
                await API.delete(`/materials/delete/${id}`);
                fetchData();
            } catch (error) {
                console.error(error);
                alert("Failed to delete the material.");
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
                    <h2 className="fw-bold text-dark mb-0">Course Curriculum & Structure</h2>
                    <small className="text-muted">Manage your course sections, video lessons, and resources.</small>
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
                    <p className="text-muted mt-2">Loading course curriculum...</p>
                </div>
            ) : sections.length === 0 ? (
                <div className="text-center bg-white p-5 rounded-4 shadow-sm my-5 border border-dashed">
                    <span style={{ fontSize: '3rem' }}>📂</span>
                    <h4 className="fw-bold text-dark mt-3">No Sections Found Yet</h4>
                    <p className="text-muted">Click the "+ Add New Section" button above to start building.</p>
                </div>
            ) : (
                <div className="d-flex flex-column gap-3">
                    {sections.map((section, index) => (
                        <div key={section.id} className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                            <div className="card-header border-0 bg-white p-3 d-flex justify-content-between align-items-center align-middle" style={{ cursor: 'pointer' }}>
                                <div className="d-flex align-items-center gap-3 flex-grow-1" onClick={() => toggleSection(section.id)}>
                                    <span className="badge rounded-pill bg-light text-primary border px-3 py-2 fw-bold">
                                        Section {index + 1}
                                    </span>
                                    <h5 className="fw-bold text-dark mb-0">{section.title}</h5>
                                    <span className="text-muted">({section.lessons?.length || 0} Lessons)</span>
                                    <span className="text-secondary" style={{ transform: section.isOpen ? 'rotate(0deg)' : 'rotate(-90deg)', transition: '0.2s' }}>▼</span>
                                </div>

                                <div className="d-flex gap-2">
                                    <button
                                        className="btn btn-sm btn-outline-primary rounded-3 px-3 fw-medium"
                                        onClick={(e) => { e.stopPropagation(); setSelectedSectionId(section.id); setShowLessonModal(true); }}
                                    >
                                        + Add Lesson
                                    </button>
                                    <button
                                        className="btn btn-sm btn-outline-danger rounded-3 border-0"
                                        onClick={(e) => { e.stopPropagation(); handleDeleteSection(section.id); }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>

                            {/* Lessons List */}
                            {section.isOpen && (
                                <div className="card-body bg-light border-top p-3 d-flex flex-column gap-3">
                                    {section.lessons && section.lessons.length > 0 ? (
                                        section.lessons.map((lesson) => (
                                            <div key={lesson.id} className="card border p-3 rounded-3 bg-white shadow-xs">
                                                <div className="d-flex justify-content-between align-items-start mb-2">
                                                    <div className="d-flex align-items-center gap-2">
                                                        <span style={{ fontSize: '1.25rem' }}>📹</span>
                                                        <h6 className="fw-bold text-dark mb-0">{lesson.title}</h6>
                                                    </div>
                                                    <button
                                                        className="btn btn-sm text-danger border-0 p-0"
                                                        onClick={() => handleDeleteLesson(lesson.id)}
                                                    >
                                                        Delete Lesson
                                                    </button>
                                                </div>

                                                <p className="text-muted small mb-2">Content: {lesson.content}</p>

                                                {lesson.videoUrl && (
                                                    <div className="mb-3 p-2 bg-light rounded d-flex align-items-center justify-content-between">
                                                        <span className="small text-primary fw-medium" style={{ cursor: 'pointer' }} onClick={() => window.open(`http://localhost:8080${lesson.videoUrl}`, '_blank')}>
                                                            ▶ Play Lecture Video
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="border-top pt-2 mt-2">
                                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                                        <span className="fw-semibold text-secondary small">📚 Attached Materials ({lesson.materials?.length || 0})</span>
                                                        <button
                                                            className="btn btn-xs btn-link p-0 text-decoration-none fw-bold"
                                                            style={{ fontSize: '0.8rem', color: '#4f46e5' }}
                                                            onClick={() => {
                                                                setSelectedLessonId(lesson.id);
                                                                setShowMaterialModal(true);
                                                            }}
                                                        >
                                                            + Add Material File
                                                        </button>
                                                    </div>

                                                    {lesson.materials && lesson.materials.length > 0 ? (
                                                        <div className="d-flex flex-column gap-1">
                                                            {lesson.materials.map((mat) => (
                                                                <div key={mat.id} className="d-flex justify-content-between align-items-center p-2 rounded bg-light border-dashed" style={{ fontSize: '0.85rem' }}>
                                                                    <span className="text-dark text-truncate" style={{ maxWidth: '70%', cursor: 'pointer', color: '#4f46e5' }} onClick={() => window.open(`http://localhost:8080${mat.fileUrl}`, '_blank')}>
                                                                        📄 {mat.fileName || 'View Document'}
                                                                    </span>
                                                                    <button className="btn btn-sm p-0 text-danger" style={{ fontSize: '0.75rem' }} onClick={() => handleDeleteMaterial(mat.id)}>
                                                                        ✕ Remove
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted small d-block my-1 italic">No extra materials uploaded yet.</span>
                                                    )}
                                                </div>

                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center text-muted py-2">
                                            <small>No lessons added yet.</small>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Section Modal */}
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
                                            type="text" className="form-control rounded-3" required
                                            placeholder="e.g. Chapter 1: Introduction"
                                            value={sectionTitle} onChange={(e) => setSectionTitle(e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer border-0">
                                    <button type="button" className="btn btn-light rounded-3" onClick={() => setShowSectionModal(false)}>Cancel</button>
                                    <button type="submit" className="btn text-white rounded-3" style={{ backgroundColor: '#4f46e5' }}>Save Section</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Lesson Modal */}
            {showLessonModal && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 rounded-4 shadow">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">Add New Lesson</h5>
                                <button type="button" className="btn-close" onClick={() => setShowLessonModal(false)}></button>
                            </div>
                            <form onSubmit={handleAddLesson}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold text-secondary">Lesson Title</label>
                                        <input
                                            type="text" className="form-control rounded-3" required
                                            placeholder="e.g. Lesson 1.1: Environment Setup"
                                            value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                                            disabled={uploading}
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-semibold text-secondary">Upload Lecture Video File (.mp4, .mkv)</label>
                                        <div className="border rounded-3 p-3 bg-white text-center">
                                            <input
                                                type="file"
                                                className="form-control rounded-3"
                                                accept="video/*"
                                                required
                                                onChange={(e) => setLessonForm({ ...lessonForm, videoFile: e.target.files[0] })}
                                                disabled={uploading}
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-semibold text-secondary">Lesson Content Description</label>
                                        <textarea
                                            className="form-control rounded-3" rows="3"
                                            placeholder="Brief explanation..."
                                            value={lessonForm.content} onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
                                            disabled={uploading}
                                        ></textarea>
                                    </div>
                                </div>
                                <div className="modal-footer border-0">
                                    <button type="button" className="btn btn-light rounded-3" onClick={() => setShowLessonModal(false)} disabled={uploading}>Cancel</button>
                                    <button type="submit" className="btn text-white rounded-3" style={{ backgroundColor: '#4f46e5' }} disabled={uploading}>
                                        {uploading ? 'Uploading Video...' : 'Save Lesson'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Material Upload Modal */}
            {showMaterialModal && (
                <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 rounded-4 shadow">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">Upload Resource/Material File</h5>
                                <button type="button" className="btn-close" onClick={() => setShowMaterialModal(false)}></button>
                            </div>
                            <form onSubmit={handleUploadMaterial}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold text-secondary">Select Reference Document (PDF, ZIP, Slides, etc.)</label>
                                        <input
                                            type="file"
                                            className="form-control rounded-3"
                                            accept=".pdf, .doc, .docx, .xls, .xlsx, .zip, .rar, .ppt, .pptx"
                                            required
                                            onChange={(e) => setMaterialFile(e.target.files[0])}
                                            disabled={uploading}
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer border-0">
                                    <button type="button" className="btn btn-light rounded-3" onClick={() => setShowMaterialModal(false)} disabled={uploading}>Cancel</button>
                                    <button type="submit" className="btn text-white rounded-3" style={{ backgroundColor: '#4f46e5' }} disabled={uploading}>
                                        {uploading ? 'Uploading File...' : 'Upload Material'}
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

export default CourseStructurePage;