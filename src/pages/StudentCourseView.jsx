import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import API from '../services/api';
import { fetchStudentProgress, markLessonComplete } from '../features/progress/progressSlice';

const StudentCourseView = () => {
    const { orgSlug, courseId } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);
    const { completedLessonIds, loading: progressLoading, completeLoading } = useSelector((state) => state.progress);

    const [courseStructure, setCourseStructure] = useState([]);
    const [courseLoading, setCourseLoading] = useState(true);
    const [courseError, setCourseError] = useState('');

    const [currentLesson, setCurrentLesson] = useState(null);
    const [currentMaterials, setCurrentMaterials] = useState([]);

    const [activeView, setActiveView] = useState('lessons');
    const [posts, setPosts] = useState([]);
    const [postsLoading, setPostsLoading] = useState(false);
    const [activePostFilter, setActivePostFilter] = useState('All');

    const [submissions, setSubmissions] = useState({});
    const [quizAttempts, setQuizAttempts] = useState({});
    const [submittingFile, setSubmittingFile] = useState({});
    const [fileInputs, setFileInputs] = useState({});
    const [isEditingSub, setIsEditingSub] = useState({});

    const [sidebarWidth, setSidebarWidth] = useState(320);
    const [isResizing, setIsResizing] = useState(false);
    const [isSidebarVisible, setIsSidebarVisible] = useState(true);
    const sidebarRef = useRef(null);

    const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);

    useEffect(() => {
        const loadCourseAndProgress = async () => {
            if (!user?.id || !courseId) return;
            setCourseLoading(true);
            try {
                await dispatch(fetchStudentProgress(user.id)).unwrap();

                const courseRes = await API.get(`/courses/${courseId}/contents`);
                const structures = courseRes.data || [];
                setCourseStructure(structures);

                if (structures.length > 0) {
                    let foundActive = false;

                    for (const section of structures) {
                        for (const lm of section.lessons || []) {
                            const lessonId = lm.lesson ? lm.lesson.id : lm.id;
                            const lessonData = lm.lesson ? lm.lesson : lm;

                            if (!completedLessonIds.includes(lessonId)) {
                                setCurrentLesson(lessonData);
                                setCurrentMaterials(lm.materials || []);
                                foundActive = true;
                                break;
                            }
                        }
                        if (foundActive) break;
                    }

                    if (!foundActive) {
                        const lastSec = structures[structures.length - 1];
                        const lastLm = lastSec?.lessons?.[lastSec.lessons.length - 1];
                        if (lastLm) {
                            setCurrentLesson(lastLm.lesson ? lastLm.lesson : lastLm);
                            setCurrentMaterials(lastLm.materials || []);
                        }
                    }
                }
            } catch (err) {
                setCourseError('Failed to fetch course data. Please try again.');
            } finally {
                setCourseLoading(false);
            }
        };

        loadCourseAndProgress();
    }, [courseId, user?.id, dispatch]);

    useEffect(() => {
        if (activeView === 'posts') {
            fetchClassroomStream();
        }
    }, [activeView, courseId]);

    const fetchClassroomStream = async () => {
        setPostsLoading(true);
        try {
            const response = await API.get(`/posts/course/${courseId}`);
            const sortedPosts = response.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setPosts(sortedPosts);

            if (user?.id) {
                const subRes = await API.get(`/submissions/student/${user.id}`);
                const subMap = {};
                subRes.data.forEach(sub => {
                    if (sub.assignment?.id) subMap[sub.assignment.id] = sub;
                });
                setSubmissions(subMap);

                const ansRes = await API.get(`/answers/student/${user.id}`);
                const quizMap = {};
                ansRes.data.forEach(ans => {
                    if (ans.question?.quiz?.id) {
                        quizMap[ans.question.quiz.id] = { answered: true, score: ans.marks || 0 };
                    }
                });
                setQuizAttempts(quizMap);
            }
        } catch (err) {
            console.error("Stream data fetch error:", err);
        } finally {
            setPostsLoading(false);
        }
    };

    const handleLessonSelect = async (lessonMapping) => {
        setCurrentLesson(lessonMapping.lesson);
        try {
            const matRes = await API.get(`/materials/lesson/${lessonMapping.lesson.id}`);
            setCurrentMaterials(matRes.data);
        } catch (err) {
            setCurrentMaterials([]);
        }
    };

    const handleAssignmentSubmit = async (assignmentId, isFileUpload) => {
        const inputValue = fileInputs[assignmentId];
        if (!inputValue) return;

        setSubmittingFile(prev => ({ ...prev, [assignmentId]: true }));

        const formData = new FormData();
        formData.append('assignmentId', assignmentId);
        formData.append('studentId', user?.id);

        if (isFileUpload) {
            formData.append('file', inputValue);
        } else {
            formData.append('fileUrl', inputValue);
        }

        try {
            const response = await API.post('/submissions/submit', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (response.data) {
                alert("✅ Assignment submission successful!");
                setSubmissions(prev => ({
                    ...prev,
                    [assignmentId]: response.data
                }));
                setFileInputs(prev => ({ ...prev, [assignmentId]: '' }));
            }
        } catch (error) {
            console.error("Submission error details:", error.response || error);
            alert(`❌ Submission Failed: ${error.response?.status === 403 ? "Access Forbidden (Check Login Session or Roles)" : "Something went wrong"}`);
        } finally {
            setSubmittingFile(prev => ({ ...prev, [assignmentId]: false }));
        }
    };

    const handleAssignmentUpdate = async (submissionId, assignmentId, isFileUpload) => {
        const inputValue = fileInputs[assignmentId];
        if (!inputValue) {
            alert("⚠️ Please select a file or enter a link first.");
            return;
        }

        setSubmittingFile(prev => ({ ...prev, [assignmentId]: true }));

        const formData = new FormData();
        if (isFileUpload) {
            formData.append('file', inputValue);
        } else {
            formData.append('fileUrl', inputValue);
        }

        try {
            const response = await API.put(`/submissions/update/${submissionId}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (response.data) {
                alert("✅ Assignment updated successfully!");
                setSubmissions(prev => ({
                    ...prev,
                    [assignmentId]: response.data
                }));
                setIsEditingSub(prev => ({ ...prev, [assignmentId]: false }));
                setFileInputs(prev => ({ ...prev, [assignmentId]: '' }));
            }
        } catch (error) {
            console.error("Update error details:", error.response || error);
            const errorMsg = error.response?.data || "Something went wrong";
            alert(`❌ Update Failed: ${errorMsg}`);
        } finally {
            setSubmittingFile(prev => ({ ...prev, [assignmentId]: false }));
        }
    };

    const subSubmissionFileName = (fileUrl) => {
        if (!fileUrl) return "";
        const parts = fileUrl.split('_');
        return parts.length > 1 ? parts.slice(1).join('_') : fileUrl;
    };

    const handleStartQuiz = (quizId) => {
        if (window.confirm("Are you sure you want to start this quiz?")) {
            navigate(`/student/quiz/${quizId}`);
        }
    };

    const getScoreBadgeClass = (score, total) => {
        const percentage = (score / total) * 100;
        if (percentage >= 50) return "bg-success-subtle text-success border border-success";
        return "bg-danger-subtle text-danger border border-danger";
    };

    const isSectionUnlocked = (sectionIdx) => {
        if (sectionIdx === 0) return true;
        const prevSection = courseStructure[sectionIdx - 1];
        return prevSection.lessons.every(lm => completedSet.has(lm.lesson.id));
    };

    const isLessonUnlocked = (sectionIdx, lessonIdx) => {
        if (!isSectionUnlocked(sectionIdx)) return false;
        if (lessonIdx === 0) return true;
        const prevLessonMapping = courseStructure[sectionIdx].lessons[lessonIdx - 1];
        return completedSet.has(prevLessonMapping.lesson.id);
    };

    const handleMarkAsComplete = async () => {
        if (!currentLesson) return;
        try {
            await dispatch(markLessonComplete({ lessonId: currentLesson.id, studentId: user.id })).unwrap();
            // Find and auto-select the next lesson
            let foundCurrent = false;
            for (let s = 0; s < courseStructure.length; s++) {
                for (let l = 0; l < courseStructure[s].lessons.length; l++) {
                    if (foundCurrent) {
                        handleLessonSelect(courseStructure[s].lessons[l]);
                        return;
                    }
                    if (courseStructure[s].lessons[l].lesson.id === currentLesson.id) {
                        foundCurrent = true;
                    }
                }
            }
        } catch (err) {
            alert("Failed to record your lesson progress.");
        }
    };

    const startResizing = useCallback((e) => {
        e.preventDefault();
        setIsResizing(true);
    }, []);

    const stopResizing = useCallback(() => {
        setIsResizing(false);
    }, []);

    const resize = useCallback((e) => {
        if (isResizing) {
            const newWidth = e.clientX - sidebarRef.current.getBoundingClientRect().left;
            if (newWidth > 240 && newWidth < 480) {
                setSidebarWidth(newWidth);
            }
        }
    }, [isResizing]);

    useEffect(() => {
        if (isResizing) {
            window.addEventListener('mousemove', resize);
            window.addEventListener('mouseup', stopResizing);
        }
        return () => {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
        };
    }, [isResizing, resize, stopResizing]);

    const isLiveNow = (startTimeStr, endTimeStr) => {
        const now = new Date();
        const start = new Date(startTimeStr);
        const end = new Date(endTimeStr);
        return now >= start && now <= end;
    };

    const filteredPosts = useMemo(() => {
        if (activePostFilter === 'All') return posts;

        return posts.filter(post => {
            const dbPostType = (post.postType || post.type || '').toUpperCase();

            switch (activePostFilter) {
                case 'Announcement':
                    return dbPostType === 'ANNOUNCEMENT';
                case 'Assignment':
                    return dbPostType === 'ASSIGNMENT';
                case 'Quiz':
                    return dbPostType === 'QUIZ';
                case 'Live Class':
                    return dbPostType === 'LIVE';
                default:
                    return true;
            }
        });
    }, [posts, activePostFilter]);

    return (
        <div
            className="min-vh-100 d-flex flex-column"
            style={{
                userSelect: isResizing ? 'none' : 'auto',
                cursor: isResizing ? 'col-resize' : 'default',
                backgroundColor: '#f8fafc'
            }}
        >
            <header className="navbar bg-white border-bottom px-4 py-3 sticky-top shadow-sm">
                <div className="d-flex align-items-center gap-3">
                    <button onClick={() => navigate(`/${orgSlug}/student/dashboard`)} className="btn btn-light border btn-sm fw-bold px-3 py-2 rounded-3">
                        &larr; Back to Dashboard
                    </button>
                    <button
                        onClick={() => setIsSidebarVisible(!isSidebarVisible)}
                        className="btn btn-outline-secondary btn-sm fw-bold d-flex align-items-center justify-content-center"
                        style={{ width: '38px', height: '38px', borderRadius: '10px' }}
                        title={isSidebarVisible ? "Hide Sidebar" : "Show Sidebar"}
                    >
                        ☰
                    </button>
                </div>

                <div className="bg-light p-1 rounded-4 d-flex border shadow-inner">
                    <button
                        onClick={() => setActiveView('lessons')}
                        className={`btn btn-sm border-0 px-4 py-2 fw-bold rounded-3 transition-all ${activeView === 'lessons' ? 'bg-white text-primary shadow-sm' : 'text-secondary'}`}
                    >
                        📚 Learning Materials
                    </button>
                    <button
                        onClick={() => setActiveView('posts')}
                        className={`btn btn-sm border-0 px-4 py-2 fw-bold rounded-3 transition-all ${activeView === 'posts' ? 'bg-white text-purple shadow-sm' : 'text-secondary'}`}
                    >
                        ✨ Classroom Stream
                    </button>
                </div>

                <span className="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill fw-bold">Active Class</span>
            </header>

            <div className="d-flex flex-grow-1" style={{ height: 'calc(100vh - 73px)' }}>

                <aside
                    ref={sidebarRef}
                    className="bg-white d-flex flex-row position-relative border-end"
                    style={{
                        width: isSidebarVisible ? `${sidebarWidth}px` : '0px',
                        minWidth: isSidebarVisible ? `${sidebarWidth}px` : '0px',
                        overflow: 'hidden',
                        transition: isResizing ? 'none' : 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                >
                    <div style={{ overflowY: 'auto', height: '100%', width: isSidebarVisible ? `${sidebarWidth}px` : '0px' }}>
                        <div className="p-3 border-bottom bg-light">
                            <h6 className="fw-bold text-dark m-0 d-flex align-items-center gap-2">
                                📖 Course Contents
                            </h6>
                        </div>
                        <div className="accordion accordion-flush" id="syllabus">
                            {courseStructure.map((sectionDto, sIdx) => {
                                const sec = sectionDto.section;
                                const isSecUnlocked = isSectionUnlocked(sIdx);

                                return (
                                    <div className="accordion-item" key={sec.id}>
                                        <h2 className="accordion-header">
                                            <button className="accordion-button shadow-none bg-transparent fw-bold py-3 small text-dark" disabled={!isSecUnlocked}>
                                                <span className="me-2">{isSecUnlocked ? '📁' : '🔒'}</span>
                                                Section {sec.position}: {sec.title}
                                            </button>
                                        </h2>
                                        {isSecUnlocked && (
                                            <div className="accordion-collapse collapse show">
                                                <div className="list-group list-group-flush bg-light">
                                                    {sectionDto.lessons.map((lm, lIdx) => {
                                                        const isLesUnlocked = isLessonUnlocked(sIdx, lIdx);
                                                        const isCompleted = completedSet.has(lm.lesson.id);
                                                        const isActive = currentLesson?.id === lm.lesson.id && activeView === 'lessons';

                                                        return (
                                                            <button
                                                                key={lm.lesson.id}
                                                                disabled={!isLesUnlocked}
                                                                onClick={() => {
                                                                    setActiveView('lessons');
                                                                    handleLessonSelect(lm);
                                                                }}
                                                                className={`list-group-item list-group-item-action border-0 px-4 py-3 d-flex align-items-center justify-content-between small ${isActive ? 'bg-primary-subtle text-primary fw-bold' : ''}`}
                                                                style={{ cursor: isLesUnlocked ? 'pointer' : 'not-allowed' }}
                                                            >
                                                                <span className="text-truncate me-2">
                                                                    {isCompleted ? '✅' : isLesUnlocked ? '📖' : '🔒'} {lm.lesson.title}
                                                                </span>
                                                                {isCompleted && <span className="badge bg-success-subtle text-success font-monospace" style={{ fontSize: '9px' }}>DONE</span>}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {isSidebarVisible && (
                        <div
                            onMouseDown={startResizing}
                            style={{
                                width: '6px', cursor: 'col-resize', position: 'absolute', top: 0, right: 0, bottom: 0,
                                background: isResizing ? '#0d6efd' : 'transparent',
                                borderRight: '1px solid #dee2e6', transition: 'background 0.2s', zIndex: 10
                            }}
                            className="sidebar-resizer"
                            onMouseEnter={(e) => { if (!isResizing) e.target.style.background = '#e9ecef' }}
                            onMouseLeave={(e) => { if (!isResizing) e.target.style.background = 'transparent' }}
                        />
                    )}
                </aside>

                <main className="flex-grow-1 p-4 p-md-5" style={{ overflowY: 'auto' }}>

                    {/* Learning Materials View */}
                    {activeView === 'lessons' && (
                        currentLesson ? (
                            <div className="mx-auto animate-fade-in" style={{ maxWidth: '900px' }}>
                                <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white border-start border-primary border-4">
                                    <span className="text-primary small fw-bold text-uppercase tracking-wider">Currently Studying</span>
                                    <h3 className="fw-bold text-dark m-0 mt-1">{currentLesson.title}</h3>
                                </div>

                                {currentLesson.videoUrl && (
                                    <div className="card border-0 bg-dark overflow-hidden mb-4 shadow-lg rounded-4" style={{ height: '480px' }}>
                                        <video src={`http://localhost:8080${currentLesson.videoUrl}`} controls className="w-100 h-100" style={{ objectFit: 'contain' }} />
                                    </div>
                                )}

                                <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
                                    <h5 className="fw-bold mb-3 text-dark d-flex align-items-center gap-2">📄 Lesson Notes & Descriptions</h5>
                                    <p className="text-secondary lh-lg fs-6" style={{ whiteSpace: 'pre-line' }}>{currentLesson.content}</p>
                                </div>

                                <div className="card border-0 shadow-sm rounded-4 p-4 mb-5 bg-white">
                                    <h5 className="fw-bold mb-3 text-dark d-flex align-items-center gap-2">📥 Downloadable Learning Materials</h5>
                                    {currentMaterials.length === 0 ? (
                                        <div className="text-muted text-center py-4 bg-light rounded-3 border border-dashed small">No attachments available for this lesson.</div>
                                    ) : (
                                        <div className="row g-3">
                                            {currentMaterials.map(mat => (
                                                <div className="col-12 col-md-6" key={mat.id}>
                                                    <div className="p-3 bg-light rounded-3 border d-flex justify-content-between align-items-center shadow-inner">
                                                        <span className="text-truncate small fw-bold text-dark me-2">📎 {mat.fileName}</span>
                                                        <a href={`http://localhost:8080${mat.fileUrl}`} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm px-3 rounded-2 fw-bold shadow-sm">Download</a>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="card border-0 shadow-sm rounded-4 p-4 bg-white d-flex flex-sm-row justify-content-between align-items-center border-top border-4 border-success gap-3">
                                    <div>
                                        <h6 className="mb-1 fw-bold text-dark">Finished studying this lesson?</h6>
                                        <small className="text-muted">Mark this lesson as complete to unlock new contents and proceed forward.</small>
                                    </div>
                                    <button
                                        onClick={handleMarkAsComplete}
                                        disabled={completedSet.has(currentLesson.id) || completeLoading}
                                        className={`btn btn-lg py-3 px-5 fw-bold rounded-3 transition-all ${completedSet.has(currentLesson.id) ? 'btn-success text-white shadow' : 'btn-primary shadow-sm'}`}
                                    >
                                        {completeLoading ? <span className="spinner-border spinner-border-sm me-2"></span> : completedSet.has(currentLesson.id) ? "✓ Completed" : "Mark as Complete ➔"}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-5"><h5 className="text-muted">Please select a lesson from the sidebar menu to start learning.</h5></div>
                        )
                    )}

                    {/* Posts View */}
                    {activeView === 'posts' && (
                        <div className="mx-auto animate-fade-in" style={{ maxWidth: '800px' }}>

                            <div className="d-flex flex-wrap gap-2 mb-4 bg-white p-2 rounded-4 shadow-sm border">
                                {['All', 'Announcement', 'Assignment', 'Quiz', 'Live Class'].map((filterName) => (
                                    <button
                                        key={filterName}
                                        onClick={() => setActivePostFilter(filterName)}
                                        className={`btn btn-sm px-3 py-2 fw-bold rounded-3 border-0 transition-all ${activePostFilter === filterName ? 'bg-dark text-white shadow' : 'bg-light text-secondary'}`}
                                    >
                                        {filterName === 'All' && '🌐 All Stream'}
                                        {filterName === 'Announcement' && '📢 Announcements'}
                                        {filterName === 'Assignment' && '📝 Assignments'}
                                        {filterName === 'Quiz' && '✏️ Quizzes'}
                                        {filterName === 'Live Class' && '🎥 Live Classes'}
                                    </button>
                                ))}
                            </div>

                            {postsLoading ? (
                                <div className="text-center py-5">
                                    <div className="spinner-border text-primary" role="status"></div>
                                    <p className="text-muted mt-2 small">Loading activities stream...</p>
                                </div>
                            ) : filteredPosts.length === 0 ? (
                                <div className="text-center py-5 bg-white rounded-4 border border-dashed shadow-sm">
                                    <p className="text-muted m-0 fs-5 fw-medium">No updates posted under this category yet.</p>
                                </div>
                            ) : (

                                <div className="d-flex flex-column gap-4">
                                    {filteredPosts.map((post) => {
                                        const currentType = (post.postType || post.type || '').toUpperCase();

                                        const subData = submissions[post.assignment?.id];
                                        const quizData = quizAttempts[post.quizId || post.quiz?.id];
                                        const formattedDate = new Date(post.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

                                        return (
                                            <div key={post.id} className="card border-0 shadow-sm rounded-4 p-4 bg-white card-hover-effect">

                                                <div className="d-flex justify-content-between align-items-start mb-3">
                                                    <div className="d-flex align-items-center gap-3">
                                                        <div className="bg-light rounded-circle d-flex align-items-center justify-content-center border" style={{ width: '45px', height: '45px', fontSize: '20px' }}>
                                                            {currentType === 'ANNOUNCEMENT' && '📢'}
                                                            {currentType === 'ASSIGNMENT' && '📝'}
                                                            {currentType === 'QUIZ' && '✏️'}
                                                            {currentType === 'LIVE' && '🎥'}
                                                        </div>
                                                        <div>
                                                            <h6 className="fw-bold text-dark m-0">{post.teacher?.name || "Instructor"}</h6>
                                                            <small className="text-muted text-xs">{formattedDate}</small>
                                                        </div>
                                                    </div>

                                                    <span className={`badge px-3 py-2 rounded-pill fw-bold ${currentType === 'ANNOUNCEMENT' ? 'bg-info-subtle text-info border border-info-subtle' :
                                                        currentType === 'ASSIGNMENT' ? 'bg-warning-subtle text-warning border border-warning-subtle' :
                                                            currentType === 'QUIZ' ? 'bg-purple-subtle text-purple border border-purple-subtle' :
                                                                'bg-danger-subtle text-danger border border-danger-subtle'
                                                        }`}>
                                                        {currentType === 'LIVE' ? 'LIVE CLASS' : currentType}
                                                    </span>
                                                </div>

                                                <div className="mb-3 text-secondary lh-lg" style={{ whiteSpace: 'pre-line' }}>
                                                    {post.content}
                                                </div>


                                                {currentType === 'ANNOUNCEMENT' && (
                                                    <div className="p-3 bg-light rounded-3 border-start border-info border-3 text-muted small">
                                                        📌 General Announcement notice from the instructor.
                                                    </div>
                                                )}

                                                {currentType === 'ASSIGNMENT' && post.assignment && (
                                                    <div className="card border bg-light rounded-3 p-3 text-start shadow-sm">
                                                        <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3 flex-wrap gap-2">
                                                            <div>
                                                                <h6 className="fw-bold text-dark m-0">📋 {post.assignment.title}</h6>
                                                                <small className="text-danger fw-medium">⏰ Deadline: {new Date(post.assignment.deadline).toLocaleString()}</small>
                                                            </div>
                                                            <span className="badge bg-dark px-2.5 py-1.5 rounded">Total Points: {post.assignment.totalMarks}</span>
                                                        </div>

                                                        {submissions[post.assignment.id] ? (
                                                            (() => {
                                                                const subData = submissions[post.assignment.id];
                                                                const isEditMode = isEditingSub[post.assignment.id];

                                                                const isDeadlinePassed = new Date() > new Date(post.assignment.deadline);

                                                                return (
                                                                    <div className="bg-white border rounded-3 p-3 border-success-subtle">
                                                                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                                            <span className="text-success small fw-bold">✓ Assignment Submitted</span>
                                                                            <small className="text-muted">Submitted At: {new Date(subData.submittedAt).toLocaleString()}</small>
                                                                        </div>

                                                                        {!isEditMode ? (
                                                                            <div className="mt-3 p-3 bg-light rounded-3 border d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                                                <div className="text-truncate me-2 small" style={{ maxWidth: '70%' }}>
                                                                                    <strong>Your Submitted File/Link:</strong> <br />
                                                                                    {subData.fileUrl && subData.fileUrl.startsWith('/uploads/') ? (
                                                                                        <span className="text-secondary fw-semibold">
                                                                                            📄 {subSubmissionFileName(subData.fileUrl)}
                                                                                        </span>
                                                                                    ) : (
                                                                                        <a href={subData.fileUrl} target="_blank" rel="noreferrer" className="text-primary text-decoration-underline">
                                                                                            🔗 {subData.fileUrl}
                                                                                        </a>
                                                                                    )}
                                                                                </div>
                                                                                <div className="d-flex gap-2 align-items-center shrink-0">


                                                                                    {subData.marks === null && (
                                                                                        !isDeadlinePassed ? (
                                                                                            <button
                                                                                                className="btn btn-sm btn-outline-secondary"
                                                                                                onClick={() => setIsEditingSub({ ...isEditingSub, [post.assignment.id]: true })}
                                                                                            >
                                                                                                ✏️ Edit
                                                                                            </button>
                                                                                        ) : (
                                                                                            <span className="badge bg-danger-subtle text-danger border border-danger-subtle small py-1.5 px-2">
                                                                                                🔒 Deadline Over
                                                                                            </span>
                                                                                        )
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <div className="mt-3 p-3 bg-warning-subtle rounded-3 border border-warning-subtle animate-fade-in">
                                                                                <div className="d-flex justify-content-between align-items-center mb-2">
                                                                                    <span className="small fw-bold text-warning-emphasis">✏️ Re-submit Assignment</span>
                                                                                    <button
                                                                                        className="btn btn-sm p-0 border-0 text-secondary small text-decoration-underline"
                                                                                        onClick={() => setIsEditingSub({ ...isEditingSub, [post.assignment.id]: false })}
                                                                                    >
                                                                                        Cancel
                                                                                    </button>
                                                                                </div>

                                                                                {post.assignment.allowFileUpload ? (
                                                                                    <div className="input-group input-group-sm">
                                                                                        <input
                                                                                            type="file"
                                                                                            className="form-control"
                                                                                            onChange={(e) => {
                                                                                                if (e.target.files && e.target.files[0]) {
                                                                                                    setFileInputs({ ...fileInputs, [post.assignment.id]: e.target.files[0] });
                                                                                                }
                                                                                            }}
                                                                                            disabled={submittingFile[post.assignment.id]}
                                                                                        />
                                                                                        <button
                                                                                            className="btn btn-warning fw-bold"
                                                                                            onClick={() => handleAssignmentUpdate(subData.id, post.assignment.id, true)}
                                                                                            disabled={!fileInputs[post.assignment.id] || submittingFile[post.assignment.id]}
                                                                                        >
                                                                                            {submittingFile[post.assignment.id] ? "Updating..." : "Update File"}
                                                                                        </button>
                                                                                    </div>
                                                                                ) : (
                                                                                    <div className="input-group input-group-sm">
                                                                                        <input
                                                                                            type="text"
                                                                                            className="form-control"
                                                                                            placeholder="Enter new link here..."
                                                                                            value={fileInputs[post.assignment.id] || ''}
                                                                                            onChange={(e) => setFileInputs({ ...fileInputs, [post.assignment.id]: e.target.value })}
                                                                                            disabled={submittingFile[post.assignment.id]}
                                                                                        />
                                                                                        <button
                                                                                            className="btn btn-warning fw-bold"
                                                                                            onClick={() => handleAssignmentUpdate(subData.id, post.assignment.id, false)}
                                                                                            disabled={!fileInputs[post.assignment.id] || submittingFile[post.assignment.id]}
                                                                                        >
                                                                                            {submittingFile[post.assignment.id] ? "Updating..." : "Update Link"}
                                                                                        </button>
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        )}

                                                                        {subData.marks !== null ? (
                                                                            <div className="mt-3 pt-2 border-top bg-success-subtle p-3 rounded-3 border border-success">
                                                                                <h6 className="fw-bold text-success m-0 mb-1">💯 Grade Result: {subData.marks} / {post.assignment.totalMarks} Points</h6>
                                                                                {subData.feedback && <p className="small m-0 text-dark"><strong>Feedback:</strong> {subData.feedback}</p>}
                                                                            </div>
                                                                        ) : (
                                                                            <div className="mt-2 text-warning small fw-medium">⏳ Pending review from your instructor.</div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })()
                                                        ) : (
                                                            <div className="bg-white border rounded-3 p-3">
                                                                {new Date() > new Date(post.assignment.deadline) ? (
                                                                    <div className="text-center text-danger small fw-bold py-2 bg-danger-subtle rounded border border-danger-subtle">
                                                                        ❌ Submission is closed. The deadline has passed!
                                                                    </div>
                                                                ) : (
                                                                    post.assignment.allowFileUpload ? (
                                                                        <div>
                                                                            <label className="form-label small fw-bold text-secondary">📁 Upload Assignment File</label>
                                                                            <div className="input-group">
                                                                                <input
                                                                                    type="file"
                                                                                    className="form-control form-control-sm"
                                                                                    onChange={(e) => {
                                                                                        if (e.target.files && e.target.files[0]) {
                                                                                            setFileInputs({ ...fileInputs, [post.assignment.id]: e.target.files[0] });
                                                                                        }
                                                                                    }}
                                                                                    disabled={submittingFile[post.assignment.id]}
                                                                                />
                                                                                <button
                                                                                    className="btn btn-warning btn-sm fw-bold px-3"
                                                                                    onClick={() => handleAssignmentSubmit(post.assignment.id, true)}
                                                                                    disabled={!fileInputs[post.assignment.id] || submittingFile[post.assignment.id]}
                                                                                >
                                                                                    {submittingFile[post.assignment.id] ? "Uploading..." : "Submit File"}
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <div>
                                                                            <label className="form-label small fw-bold text-secondary">🔗 Submit Link</label>
                                                                            <div className="input-group">
                                                                                <input
                                                                                    type="text"
                                                                                    className="form-control form-control-sm"
                                                                                    placeholder="https://..."
                                                                                    value={fileInputs[post.assignment.id] || ''}
                                                                                    onChange={(e) => setFileInputs({ ...fileInputs, [post.assignment.id]: e.target.value })}
                                                                                    disabled={submittingFile[post.assignment.id]}
                                                                                />
                                                                                <button
                                                                                    className="btn btn-warning btn-sm fw-bold px-3"
                                                                                    onClick={() => handleAssignmentSubmit(post.assignment.id, false)}
                                                                                    disabled={!fileInputs[post.assignment.id] || submittingFile[post.assignment.id]}
                                                                                >
                                                                                    {submittingFile[post.assignment.id] ? "Submitting..." : "Submit Link"}
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {currentType === 'QUIZ' && (post.quiz || post.quizId) && (
                                                    (() => {
                                                        const quizInfo = post.quiz || {};
                                                        const quizId = post.quizId || quizInfo.id;

                                                        const attemptData = quizAttempts[quizId];
                                                        const isAttempted = attemptData !== undefined && attemptData !== null;

                                                        return (
                                                            <div className="card border bg-light rounded-3 p-3 border-start border-purple border-3 shadow-sm transition-all card-hover-effect">
                                                                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                                                                    <div className="flex-grow-1 text-start">
                                                                        <h6 className="fw-bold text-dark m-0 mb-1">
                                                                            ✏️ {quizInfo.title || post.content?.split("\n")[0] || "Weekly Test Quiz"}
                                                                        </h6>
                                                                        <div className="d-flex align-items-center gap-3 flex-wrap text-muted small">
                                                                            <span>⏱️ <b>Duration:</b> {quizInfo.duration || 30} minutes</span>
                                                                            <span>💯 <b>Total Marks:</b> {quizInfo.total_marks || quizInfo.totalMarks || quizInfo.questions?.length || 0} Points</span>                                                                        </div>
                                                                    </div>

                                                                    <div className="d-flex align-items-center shrink-0">
                                                                        {isAttempted ? (
                                                                            <div className={`px-3 py-2 rounded-3 text-center d-flex flex-column align-items-center justify-content-center min-w-100 ${getScoreBadgeClass(attemptData.score || 0, attemptData.totalQuestions || 1)}`}>
                                                                                <small className="text-uppercase font-monospace fw-bold m-0" style={{ fontSize: '10px', letterSpacing: '0.5px' }}>
                                                                                    🎯 {((attemptData.score || 0) / (attemptData.totalQuestions || 1) * 100).toFixed(0)}% Passed
                                                                                </small>
                                                                                <span className="fw-bold fs-6 mt-0.5">
                                                                                    Result: {attemptData.score} / {attemptData.totalQuestions}
                                                                                </span>
                                                                            </div>
                                                                        ) : (
                                                                            <button
                                                                                className="btn btn-purple btn-sm text-white fw-bold px-4 py-2 rounded-3 shadow-sm d-flex align-items-center gap-2 transition-all"
                                                                                style={{ backgroundColor: '#6f42c1', border: 'none' }}
                                                                                onClick={() => handleStartQuiz(quizId)}
                                                                            >
                                                                                🚀 Start Quiz
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })()
                                                )}

                                                {currentType === 'LIVE' && post.liveClass && (
                                                    <div className="card border bg-light rounded-3 p-3 border-start border-danger border-3">
                                                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                                                            <div>
                                                                <span className="small text-muted d-block">📅 Live Schedule Session</span>
                                                                <strong className="text-dark small d-block">Start Time: {new Date(post.liveClass.startTime).toLocaleString()}</strong>
                                                                <strong className="text-muted small d-block">End Time: {new Date(post.liveClass.endTime).toLocaleString()}</strong>
                                                            </div>

                                                            {isLiveNow(post.liveClass.startTime, post.liveClass.endTime) ? (
                                                                <a
                                                                    href={post.liveClass.meetingLink}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="btn btn-success btn-sm fw-bold px-4 py-2 text-white animate-pulse shadow d-flex align-items-center gap-2"
                                                                >
                                                                    <span className="spinner-grow spinner-grow-sm text-white" role="status"></span>
                                                                    🔴 Join Live Class Now
                                                                </a>
                                                            ) : (
                                                                <button className="btn btn-secondary btn-sm fw-bold px-3" disabled>
                                                                    ⏳ Not Started Yet
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                            </div>
                                        );
                                    })}
                                </div>

                            )}
                        </div>
                    )}

                </main>

            </div>

            <style>{`
                .text-purple { color: #6f42c1; }
                .bg-purple { background-color: #6f42c1; }
                .bg-purple-subtle { background-color: #f1e7fe; color: #6f42c1; }
                .border-purple { border-color: #6f42c1 !important; }
                
                .transition-all { transition: all 0.2s ease-in-out; }
                .shadow-inner { box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06); }
                .text-xs { fontSize: '11px'; }
                
                .animate-fade-in {
                    animation: fadeIn 0.4s ease-out forwards;
                }
                
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(8px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .card-hover-effect {
                    transition: transform 0.2s ease, box-shadow 0.2s ease;
                }
                .card-hover-effect:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.05) !important;
                }

                .animate-pulse {
                    animation: pulseGlow 1.5s infinite;
                }
                @keyframes pulseGlow {
                    0% { box-shadow: 0 0 0 0 rgba(25, 135, 84, 0.7); }
                    70% { box-shadow: 0 0 0 10px rgba(25, 135, 84, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(25, 135, 84, 0); }
                }
            `}</style>
        </div>
    );
};

export default StudentCourseView;