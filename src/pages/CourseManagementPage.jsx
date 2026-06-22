import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { getCoursesByOrgSlug, createCourse, updateCourse, deleteCourse, courseReset } from '../features/course/courseSlice';
import { Modal } from 'bootstrap';

const CourseManagementPage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { orgSlug } = useParams();

    const { courses, isLoading, isSuccess, isError, message } = useSelector((state) => state.course);

    const [isEditMode, setIsEditMode] = useState(false);
    const [currentId, setCurrentId] = useState(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [joinCode, setJoinCode] = useState('');

    const modalRef = useRef(null);
    const modalInstanceRef = useRef(null);

    const { user } = useSelector((state) => state.auth);

    useEffect(() => {
        dispatch(getCoursesByOrgSlug(orgSlug));

        if (modalRef.current) {
            modalInstanceRef.current = new Modal(modalRef.current, {
                backdrop: 'static',
                keyboard: false
            });
        }

        return () => {
            if (modalInstanceRef.current) {
                modalInstanceRef.current.hide();
            }
            dispatch(courseReset());
        };
    }, [dispatch, orgSlug]);

    useEffect(() => {
        if (isSuccess && (isEditMode || currentId !== null || title !== '')) {
            if (modalInstanceRef.current) {
                modalInstanceRef.current.hide();
            }
            resetFormFields();
            dispatch(courseReset());
            dispatch(getCoursesByOrgSlug(orgSlug));
        }
    }, [isSuccess, isEditMode, currentId, title, dispatch, orgSlug]);

    const resetFormFields = () => {
        setIsEditMode(false);
        setCurrentId(null);
        setTitle('');
        setDescription('');
        setJoinCode('');
    };

    const openModalForCreate = () => {
        resetFormFields();
        if (modalInstanceRef.current) {
            modalInstanceRef.current.show();
        }
    };

    const closeModal = () => {
        if (modalInstanceRef.current) {
            modalInstanceRef.current.hide();
        }
        resetFormFields();
    };

    const handleEditClick = (course) => {
        setIsEditMode(true);
        setCurrentId(course.id);
        setTitle(course.title);
        setDescription(course.description || '');
        setJoinCode(course.joinCode || '');

        if (modalInstanceRef.current) {
            modalInstanceRef.current.show();
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const currentOrgId = user?.orgId || user?.org_id || user?.organization?.id;
        const currentTeacherId = user?.id;

        const courseData = {
            title,
            description,
            joinCode,
            organization: { id: Number(currentOrgId) },
            teacher: { id: Number(currentTeacherId) }
        };

        if (isEditMode) {
            dispatch(updateCourse({ id: currentId, courseData }));
        } else {
            dispatch(createCourse(courseData));
        }
    };

    const handleDeleteClick = (id) => {
        if (window.confirm('Are you sure you want to delete this course?')) {
            dispatch(deleteCourse(id));
            dispatch(getCoursesByOrgSlug(orgSlug));
        }
    };

    return (
        <div className="min-vh-100 bg-light py-5" style={{ fontFamily: "'Inter', 'Pyidaungsu', sans-serif" }}>
            <div className="container">

                <div className="row align-items-center mb-5">
                    <div className="col-md-8">
                        <h2 className="fw-bold text-dark mb-2">
                            Course Management
                        </h2>
                    </div>
                    <div className="col-md-4 text-md-end mt-3 mt-md-0">
                        <button
                            className="btn btn-primary px-4 py-2 fw-semibold rounded-3 shadow-sm border-0 d-inline-flex align-items-center gap-2"
                            style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)', transition: 'all 0.2s' }}
                            onClick={openModalForCreate}
                        >
                            <span style={{ fontSize: '1.1rem' }}>+</span> Add New Course
                        </button>
                    </div>
                </div>

                {isError && (
                    <div className="alert alert-danger border-0 shadow-sm rounded-3 alert-dismissible fade show mb-4" role="alert">
                        <div className="d-flex align-items-center gap-2">
                            <span>⚠️</span> <strong>Error:</strong> {message}
                        </div>
                        <button type="button" className="btn-close" onClick={() => dispatch(courseReset())}></button>
                    </div>
                )}

                {isLoading && (
                    <div className="d-flex justify-content-center my-5 py-4">
                        <div className="spinner-border" style={{ color: '#4f46e5' }} role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                )}

                {!isLoading && (
                    <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0" style={{ minWidth: '800px' }}>
                                <thead className="bg-light border-bottom text-muted" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    <tr>
                                        <th className="px-4 py-3 fw-bold" >ID</th>
                                        <th className="px-4 py-3 fw-bold">Course Info</th>
                                        <th className="px-4 py-3 fw-bold">Join Code</th>
                                        <th className="px-4 py-3 fw-bold">Overview</th>
                                        <th className="px-4 py-3 fw-bold text-center" >Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="border-0">
                                    {courses && courses.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="text-center py-5 text-muted">
                                                <div className="py-4">
                                                    <span>📚</span>
                                                    <p className="mt-2 mb-0 fw-medium">No courses available yet.</p>
                                                    <small className="text-muted">Start building your community by adding your first course.</small>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        courses && courses.map((course) => (
                                            <tr key={course.id} style={{ transition: 'all 0.15s' }}>
                                                <td className="ps-4 fw-semibold text-muted" style={{ fontSize: '0.9rem' }}>#{course.id}</td>
                                                <td>
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div className="rounded-3 d-flex align-items-center justify-content-center fw-bold"
                                                            style={{ width: '40px', height: '40px', background: '#e0e7ff', color: '#4f46e5', fontSize: '0.9rem' }}>
                                                            {course.title ? course.title.charAt(0).toUpperCase() : 'C'}
                                                        </div>
                                                        <div>
                                                            <h6 className="mb-0 fw-bold text-dark" style={{ fontSize: '0.95rem' }}>{course.title}</h6>
                                                            <small className="text-muted" style={{ fontSize: '0.8rem' }}>Managed Curriculum</small>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    {course.joinCode ? (
                                                        <span className="badge px-3 py-2 fw-semibold rounded-pill"
                                                            style={{ background: '#f3f4f6', color: '#374151', fontSize: '0.8rem', letterSpacing: '0.5px' }}>
                                                            🔑 {course.joinCode}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted" style={{ fontSize: '0.85rem' }}>—</span>
                                                    )}
                                                </td>
                                                <td>
                                                    <p className="text-truncate text-muted mb-0" style={{ maxWidth: '280px', fontSize: '0.875rem' }}>
                                                        {course.description || <em>No summary provided.</em>}
                                                    </p>
                                                </td>
                                                <td className="text-end pe-4">
                                                    <div className="d-flex justify-content-end gap-2">
                                                        <button
                                                            className="btn btn-link text-decoration-none fw-semibold px-2"
                                                            style={{ color: '#4f46e5', fontSize: '0.85rem' }}
                                                            onClick={() => navigate(`/${orgSlug}/courses/${course.id}/contents`)}
                                                        >
                                                            View Structure
                                                        </button>
                                                        <button
                                                            className="btn btn-link text-decoration-none fw-semibold px-2"
                                                            style={{ color: '#d97706', fontSize: '0.85rem' }}
                                                            onClick={() => handleEditClick(course)}
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            className="btn btn-link text-decoration-none fw-semibold px-2"
                                                            style={{ color: '#dc2626', fontSize: '0.85rem' }}
                                                            onClick={() => handleDeleteClick(course.id)}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                <div className="modal fade" ref={modalRef} tabIndex="-1" aria-hidden="true">
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header border-bottom-0 pt-4 px-4 pb-2">
                                <h5 className="modal-title fw-bold text-dark" style={{ fontSize: '1.2rem' }}>
                                    {isEditMode ? 'Modify Course Data' : 'Configure New Course'}
                                </h5>
                                <button type="button" className="btn-close" onClick={closeModal} aria-label="Close"></button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-4 pb-4 pt-2">

                                    <div className="mb-3">
                                        <label className="form-label text-muted fw-semibold mb-2" style={{ fontSize: '0.85rem' }}>Course Title *</label>
                                        <input
                                            type="text"
                                            className="form-control px-3 py-2 rounded-3 border-light-subtle shadow-none"
                                            placeholder="Enter comprehensive title"
                                            value={title}
                                            onChange={(e) => setTitle(e.target.value)}
                                            style={{ fontSize: '0.9rem' }}
                                            required
                                        />
                                    </div>

                                    <div className="mb-3 mt-3">
                                        <label className="form-label text-muted fw-semibold mb-2" style={{ fontSize: '0.85rem' }}>Unique Registration Code</label>
                                        <input
                                            type="text"
                                            className="form-control px-3 py-2 rounded-3 border-light-subtle shadow-none"
                                            placeholder="e.g. CS-101"
                                            value={joinCode}
                                            onChange={(e) => setJoinCode(e.target.value)}
                                            style={{ fontSize: '0.9rem' }}
                                        />
                                        <div className="form-text text-muted" style={{ fontSize: '0.75rem' }}>Leave blank to auto-generate system access code.</div>
                                    </div>

                                    <div className="mb-0 mt-3">
                                        <label className="form-label text-muted fw-semibold mb-2" style={{ fontSize: '0.85rem' }}>Syllabus Description</label>
                                        <textarea
                                            className="form-control px-3 py-2 rounded-3 border-light-subtle shadow-none"
                                            rows="4"
                                            placeholder="Outline prerequisites, targets, or content details..."
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            style={{ fontSize: '0.9rem', resize: 'none' }}
                                        ></textarea>
                                    </div>
                                </div>
                                <div className="modal-footer border-top-0 px-4 pb-4 pt-0 gap-2">
                                    <button type="button" className="btn btn-light px-3 py-2 fw-medium rounded-3" onClick={closeModal} style={{ fontSize: '0.875rem' }}>Cancel</button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary px-4 py-2 fw-semibold rounded-3 shadow-sm border-0"
                                        style={{ background: '#4f46e5', fontSize: '0.875rem' }}
                                        disabled={isLoading}
                                    >
                                        {isLoading ? 'Saving changes...' : isEditMode ? 'Save Changes' : 'Publish Course'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default CourseManagementPage;