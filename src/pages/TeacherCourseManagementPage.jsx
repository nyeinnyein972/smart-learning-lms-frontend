import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import API from '../services/api';
import { getCoursesByTeacherEmail } from '../features/course/courseSlice';

const TeacherCourseManagementPage = () => {
    const navigate = useNavigate();
    const { orgSlug } = useParams();
    const dispatch = useDispatch();

    const { teacherCourses, isLoading: reduxLoading, isError, message } = useSelector((state) => state.course);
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
    const [currentUser, setCurrentUser] = useState(null);

    const gradients = [
        "linear-gradient(135deg, #4f46e5, #3b82f6)",
        "linear-gradient(135deg, #059669, #10b981)",
        "linear-gradient(135deg, #dc2626, #ef4444)",
        "linear-gradient(135deg, #ea580c, #f97316)",
        "linear-gradient(135deg, #7c3aed, #a855f7)",
        "linear-gradient(135deg, #0891b2, #06b6d4)"
    ];

    const getCurrentUser = () => {
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const user = JSON.parse(userStr);
                setCurrentUser(user);
                return user;
            }
        } catch (error) {
            console.error("Error parsing user:", error);
        }
        return null;
    };

    const fetchCoursesByTeacher = async () => {
        const user = currentUser || getCurrentUser();

        if (!user || !user.email) {
            console.error("No user email found");
            setCourses([]);
            return;
        }

        try {
            const resultAction = await dispatch(getCoursesByTeacherEmail({
                orgSlug,
                teacherEmail: user.email
            }));

            if (getCoursesByTeacherEmail.fulfilled.match(resultAction)) {
                setCourses(resultAction.payload);
            } else {
                console.error("Failed to fetch courses:", resultAction.payload);
                setCourses([]);
            }
        } catch (error) {
            console.error("Error fetching courses:", error);
            setCourses([]);
        }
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


    useEffect(() => {
        if (orgSlug) {
            const user = getCurrentUser();
            fetchBatches();
            fetchTeachers();
            if (user && user.email) {
                fetchCoursesByTeacher();
            }
        }
    }, [orgSlug]);

    useEffect(() => {
        if (currentUser && currentUser.email && orgSlug) {
            fetchCoursesByTeacher();
        }
    }, [currentUser, orgSlug]);


    const resetForm = () => {
        setIsEditMode(false);
        setCurrentId(null);
        setTitle('');
        setDescription('');
        setJoinCode('');
        setBatchId('');
        setTeacherId('');
    };

    const getBatchName = (batch) => {
        if (typeof batch === 'object' && batch !== null) return batch.name || "N/A";
        const found = batches.find(b => b.id == batch);
        return found ? found.name : "N/A";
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

            </div>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="text-muted mt-2">Loading courses...</p>
                </div>
            ) : courses.length === 0 ? (
                <div className="text-center py-5 bg-white rounded-4 shadow-sm">
                    <div style={{ fontSize: '64px' }}>📚</div>
                    <h5 className="mt-3 text-muted">No courses</h5>
                </div>
            ) : (
                <div className="row g-4">
                    {courses.map((course, index) => (
                        <div key={course.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                            <div className="card h-100 shadow-sm border-0 rounded-4 overflow-hidden">
                                <div className="p-4 text-white" style={{ background: gradients[index % gradients.length] }}>
                                    <h5 className="card-title mb-1 fw-bold text-truncate">{course.title}</h5>
                                    <div className="badge bg-white text-dark mt-2 px-3 py-1">
                                        🔑 {course.joinCode || "No Code"}
                                    </div>
                                </div>

                                <div className="card-body p- bg-white">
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

                                        </div>
                                        <button
                                            onClick={() => navigate(`/${orgSlug}/courses/${course.id}/contents`)}
                                            className="btn btn-outline-primary"
                                            style={{ fontSize: '12px', padding: '3px 8px', borderRadius: '4px' }}
                                            title="View Course Structure"
                                        >
                                            Add Course Contents
                                        </button>
                                    </div>
                                </div>

                            </div>
                        </div>
                    ))}
                </div>
            )}


        </div>
    );
};

export default TeacherCourseManagementPage;