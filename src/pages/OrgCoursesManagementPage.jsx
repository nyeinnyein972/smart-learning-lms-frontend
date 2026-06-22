import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import API from '../services/api';

const OrgCoursesManagementPage = () => {
    const navigate = useNavigate();
    const { orgSlug } = useParams();

    const [isEditMode, setIsEditMode] = useState(false);
    const [currentId, setCurrentId] = useState(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [joinCode, setJoinCode] = useState('');
    const [batchId, setBatchId] = useState('');
    const [teacherId, setTeacherId] = useState('');
    const [batches, setBatches] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [filterBatchId, setFilterBatchId] = useState('All');
    const [orgId, setOrgId] = useState(null);

    const gradients = [
        "linear-gradient(135deg, #4f46e5, #3b82f6)",
        "linear-gradient(135deg, #059669, #10b981)",
        "linear-gradient(135deg, #dc2626, #ef4444)",
        "linear-gradient(135deg, #ea580c, #f97316)",
        "linear-gradient(135deg, #7c3aed, #a855f7)",
        "linear-gradient(135deg, #0891b2, #06b6d4)"
    ];

    const fetchOrgId = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await API.get(`/${orgSlug}/organization`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.data?.id) {
                const id = response.data.id;
                setOrgId(id);
                localStorage.setItem("orgId", id);
                return id;
            }
        } catch (error) {
            console.error("Error fetching org ID:", error);
        }
        return null;
    };

    const fetchBatches = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await API.get(`${orgSlug}/admin/batches/all`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.data && Array.isArray(response.data)) {
                setBatches(response.data);
                localStorage.setItem("batches", JSON.stringify(response.data));
            }
        } catch (error) {
            console.error("Error fetching batches:", error);
            const savedBatches = localStorage.getItem("batches");
            if (savedBatches) setBatches(JSON.parse(savedBatches));
        }
    };

    const fetchTeachers = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await API.get(`${orgSlug}/admin/teachers`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.data) {
                const fetchedTeachers = Array.isArray(response.data)
                    ? response.data
                    : (response.data.content || []);
                setTeachers(fetchedTeachers);
                localStorage.setItem("teachers", JSON.stringify(fetchedTeachers));
            }
        } catch (error) {
            console.error("Error fetching teachers:", error);
            const savedTeachers = localStorage.getItem("teachers");
            if (savedTeachers) setTeachers(JSON.parse(savedTeachers));
        }
    };

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");
            const response = await API.get(`/courses/school/${orgSlug}/all`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.data && Array.isArray(response.data)) {
                setCourses(response.data);
                localStorage.setItem("courses", JSON.stringify(response.data));
            }
        } catch (error) {
            console.error("Error fetching courses:", error);
            const savedCourses = localStorage.getItem("courses");
            if (savedCourses) setCourses(JSON.parse(savedCourses));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (orgSlug) {
            fetchBatches();
            fetchTeachers();
            fetchCourses();
        }
    }, [orgSlug]);

    const getFilteredCourses = () => {
        if (filterBatchId === 'All') {
            return courses;
        }

        return courses.filter(course => {
            const courseBatchId = course.batch?.id || course.batchId;
            return courseBatchId === parseInt(filterBatchId);
        });
    };

    const filteredCourses = getFilteredCourses();

    const resetForm = () => {
        setIsEditMode(false);
        setCurrentId(null);
        setTitle('');
        setDescription('');
        setJoinCode('');
        setBatchId('');
        setTeacherId('');
    };

    const openCreateModal = () => {
        resetForm();
        setShowModal(true);
    };

    const openEditModal = (course) => {
        setIsEditMode(true);
        setCurrentId(course.id);
        setTitle(course.title);
        setDescription(course.description || '');
        setJoinCode(course.joinCode || '');
        setBatchId(course.batchId || course.batch?.id || '');
        setTeacherId(course.teacherId || course.teacher?.id || '');
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        resetForm();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title.trim()) {
            alert("Please enter course title");
            return;
        }

        if (!batchId) {
            alert("Please select a batch");
            return;
        }

        if (!teacherId) {
            alert("Please assign a teacher");
            return;
        }

        setLoading(true);

        try {
            const token = localStorage.getItem("token");
            const selectedBatch = batches.find(b => b.id === Number(batchId));
            let currentOrgId = selectedBatch?.orgId || selectedBatch?.organization?.id;

            const courseData = {
                title: title.trim(),
                description: description,
                joinCode: joinCode.trim() || null,
                organization: { id: Number(currentOrgId) },
                batch: { id: Number(batchId) },
                teacher: { id: Number(teacherId) }
            };

            if (isEditMode) {
                await API.put(`/courses/update/${currentId}`, courseData, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                alert("✅ Course updated successfully!");
            } else {
                await API.post(`/courses/school/${orgSlug}/create`, courseData, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                alert("✨ Course created successfully!");
            }

            closeModal();
            fetchCourses();

        } catch (error) {
            console.error("Course operation error:", error);
            let errorMsg = "Failed to save course.";
            if (error.response?.data?.message) errorMsg = error.response.data.message;
            alert(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, title) => {
        if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

        try {
            const token = localStorage.getItem("token");
            await API.delete(`/courses/delete/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            alert("✅ Course deleted successfully!");
            fetchCourses();
        } catch (error) {
            console.error("Delete error:", error);
            alert(error.response?.data?.message || "Failed to delete course");
        }
    };

    const getBatchName = (batch) => {
        if (typeof batch === 'object' && batch !== null) return batch.name || "N/A";
        const found = batches.find(b => b.id == batch);
        return found ? found.name : "N/A";
    };

    const getBatchYear = (batch) => {
        if (typeof batch === 'object' && batch !== null) return batch.year || "N/A";
        const found = batches.find(b => b.id == batch);
        return found ? found.year : "N/A";
    };

    const getTeacherName = (teacher) => {
        if (typeof teacher === 'object' && teacher !== null) return teacher.name || "N/A";
        const found = teachers.find(t => t.id == teacher);
        return found ? found.name : "N/A";
    };

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <div>
                    <h4 className="fw-bold text-dark mb-1">Courses Management</h4>
                </div>
                <button
                    onClick={openCreateModal}
                    className="btn btn-primary px-4 py-2 rounded-3 fw-bold shadow-sm"
                >
                    ➕ Create Course
                </button>
            </div>

            {/* Filter Batch */}
            <div className="card border-0 shadow-sm p-3 rounded-4 bg-white mb-4">
                <div className="row align-items-center">
                    <div className="col-auto">
                        <label className="fw-bold text-muted small">Batch:</label>
                    </div>
                    <div className="col-auto">
                        <select
                            className="form-select form-select-sm"
                            style={{ width: '220px' }}
                            value={filterBatchId}
                            onChange={(e) => setFilterBatchId(e.target.value)}
                        >
                            <option value="All">📚 All Batches</option>
                            {batches.map(batch => (
                                <option key={batch.id} value={batch.id}>
                                    {batch.name} - {batch.year}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="text-muted mt-2">Loading courses...</p>
                </div>
            ) : filteredCourses.length === 0 ? (
                <div className="text-center py-5 bg-white rounded-4 shadow-sm">
                    <div style={{ fontSize: '64px' }}>📚</div>
                    <h5 className="mt-3 text-muted">
                        {filterBatchId === 'All'
                            ? 'No courses created yet'
                            : `No courses found for ${batches.find(b => b.id === parseInt(filterBatchId))?.name || 'selected'} batch`}
                    </h5>
                    <p className="text-muted small">
                        {filterBatchId === 'All'
                            ? 'Click "Create Course" to get started'
                            : 'Try selecting a different batch or create a new course'}
                    </p>
                    {filterBatchId !== 'All' && (
                        <button onClick={() => setFilterBatchId('All')} className="btn btn-outline-primary btn-sm mt-2">
                            Show All Batches
                        </button>
                    )}
                    {filterBatchId === 'All' && (
                        <button onClick={openCreateModal} className="btn btn-primary btn-sm mt-2">
                            Create Your First Course
                        </button>
                    )}
                </div>
            ) : (
                <div className="row g-4">
                    {filteredCourses.map((course, index) => (
                        <div key={course.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                            <div className="card h-100 shadow-sm border-0 rounded-4 overflow-hidden">
                                <div className="p-4 text-white" style={{ background: gradients[index % gradients.length] }}>
                                    <h5 className="card-title mb-1 fw-bold text-truncate">{course.title}</h5>
                                    <div className="d-flex gap-2 mt-2 flex-wrap">
                                        <div className="badge bg-white text-dark px-3 py-1">
                                            🔑 {course.joinCode || "No Code"}
                                        </div>
                                        <div className="badge bg-light text-dark px-3 py-1">
                                            📅 {getBatchYear(course.batch)}
                                        </div>
                                    </div>
                                </div>

                                <div className="card-body p-3 bg-white">
                                    <p className="text-secondary small mb-2" style={{ fontSize: '12px', minHeight: '40px' }}>
                                        <span className="text-muted">Description:</span><br />
                                        <span className="fw-semibold">{course.description?.substring(0, 60) || "No description"}</span>
                                    </p>
                                    <div className="d-flex flex-column gap-1 mt-2 pt-2 border-top" style={{ fontSize: '12px' }}>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Batch:</span>
                                            <span className="fw-semibold">{getBatchName(course.batch)}</span>
                                        </div>
                                        <div className="d-flex justify-content-between">
                                            <span className="text-muted">Teacher:</span>
                                            <span className="fw-semibold">{getTeacherName(course.teacher)}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="card-footer bg-white border-top-0 pb-2 pt-1">
                                    <div className="d-flex gap-2 justify-content-between align-items-center">
                                        <div className="d-flex gap-2">
                                            <button
                                                onClick={() => openEditModal(course)}
                                                className="btn btn-outline-secondary"
                                                style={{ fontSize: '13px', padding: '3px 8px', borderRadius: '4px' }}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(course.id, course.title)}
                                                className="btn btn-outline-danger"
                                                style={{ fontSize: '13px', padding: '3px 8px', borderRadius: '4px' }}
                                            >
                                                Delete
                                            </button>

                                            <button
                                                onClick={() => navigate(`/${orgSlug}/org/courses/${course.id}/contents`)}
                                                className="btn btn-outline-primary"
                                                style={{ fontSize: '12px', padding: '3px 8px', borderRadius: '4px' }}
                                                title="Add Section"
                                            >
                                                Add Section
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create/Edit Course Modal */}
            {showModal && (
                <div className="modal show d-block" style={{
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    position: 'fixed',
                    inset: 0,
                    zIndex: 1050,
                    overflowY: 'auto',
                    padding: '20px'
                }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4">
                            <div className="modal-header bg-primary text-white border-0 rounded-top-4">
                                <h5 className="modal-title fw-bold">
                                    {isEditMode ? '✏️ Edit Course' : '➕ Create New Course'}
                                </h5>
                                <button type="button" className="btn-close btn-close-white" onClick={closeModal}></button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body p-4">
                                    <div className="mb-3">
                                        <label className="form-label fw-bold small text-secondary">Course Title *</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-lg"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            placeholder="e.g. Java Programming"
                                            required
                                            autoFocus
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold small text-secondary">Join Code</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-lg"
                                            value={joinCode}
                                            onChange={(e) => setJoinCode(e.target.value)}
                                            placeholder="e.g. JAVA101 (optional)"
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold small text-secondary">Select Batch *</label>
                                        <select
                                            className="form-select form-select-lg"
                                            value={batchId}
                                            onChange={(e) => {
                                                setBatchId(e.target.value);
                                                setTeacherId('');
                                            }}
                                            required
                                        >
                                            <option value="">-- Select Batch --</option>
                                            {batches.map(batch => (
                                                <option key={batch.id} value={batch.id}>
                                                    {batch.name} - {batch.year}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-bold small text-secondary">Assign Teacher *</label>
                                        <select
                                            className="form-select form-select-lg"
                                            value={teacherId}
                                            onChange={(e) => setTeacherId(e.target.value)}
                                            required
                                            disabled={!batchId}
                                        >
                                            <option value="">-- Select Teacher --</option>
                                            {teachers
                                                .filter(t => t.role === 'teacher' || t.role === 'Teacher')
                                                .filter(t => {
                                                    if (!batchId) return false;
                                                    const teacherBatchId = t.batch?.id || t.batchId;
                                                    return teacherBatchId === Number(batchId);
                                                })
                                                .map(teacher => (
                                                    <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                                                ))
                                            }
                                        </select>
                                    </div>

                                    <div className="mb-2">
                                        <label className="form-label fw-bold small text-secondary">Description</label>
                                        <textarea
                                            className="form-control"
                                            rows="3"
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            placeholder="Course description..."
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer border-0 pb-4 pe-4">
                                    <button type="button" className="btn btn-light px-4" onClick={closeModal}>Cancel</button>
                                    <button type="submit" className="btn btn-primary px-4" disabled={loading}>
                                        {loading ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Course')}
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

export default OrgCoursesManagementPage;