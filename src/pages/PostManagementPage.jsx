import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchPostsByCourse, fetchPostsByOrganization, fetchPostsByTeacherAndOrgSlug, createPost, updatePost, deletePost } from '../features/post/postsSlice';
import { fetchQuizzes } from '../features/quiz/quizSlice';
import API from '../services/api';

const PostManagementPage = () => {

    const dispatch = useDispatch();

    const { posts, loading, actionLoading } = useSelector((state) => state.post);
    const { user } = useSelector((state) => state.auth);
    const { quizzes } = useSelector((state) => state.quiz);

    const [courses, setCourses] = useState([]);
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [postType, setPostType] = useState('Announcement');
    const [content, setContent] = useState('');

    const [assignmentTitle, setAssignmentTitle] = useState('');
    const [deadline, setDeadline] = useState('');
    const [totalMarks, setTotalMarks] = useState('');
    const [allowFileUpload, setAllowFileUpload] = useState(false);

    const [meetingLink, setMeetingLink] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');

    const [selectedQuizId, setSelectedQuizId] = useState('');

    const [editingPostId, setEditingPostId] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [editPostType, setEditPostType] = useState('Announcement');
    const [editAssignmentTitle, setEditAssignmentTitle] = useState('');
    const [editDeadline, setEditDeadline] = useState('');
    const [editTotalMarks, setEditTotalMarks] = useState('');
    const [editAllowFileUpload, setEditAllowFileUpload] = useState(false);
    const [editMeetingLink, setEditMeetingLink] = useState('');
    const [editStartTime, setEditStartTime] = useState('');
    const [editEndTime, setEditEndTime] = useState('');
    const [editSelectedQuizId, setEditSelectedQuizId] = useState('');

    const [filterCourseId, setFilterCourseId] = useState('All');
    const [filterPostType, setFilterPostType] = useState('All');

    const formatDateTime = (dateTimeStr) => {
        if (!dateTimeStr) return null;
        return `${dateTimeStr}:00`;
    };

    const fetchAllPosts = () => {
        const storedUser = JSON.parse(localStorage.getItem('user'));

        const orgId = user?.organization?.id || user?.orgId || user?.org_id || storedUser?.orgId || storedUser?.org_id || storedUser?.organization?.id;
        const role = user?.role || storedUser?.role;
        const email = user?.email || storedUser?.email;
        const orgSlug = user?.organization?.slug || storedUser?.organization?.slug || storedUser?.orgSlug;

        if (role === 'Teacher' && orgSlug && email) {
            dispatch(fetchPostsByTeacherAndOrgSlug({ orgSlug, email }));
        } else if (orgId) {
            dispatch(fetchPostsByOrganization(orgId));
        }
    };

    useEffect(() => {
        const loadInitialData = async () => {
            const storedUser = JSON.parse(localStorage.getItem('user'));

            const orgId = user?.organization?.id || user?.orgId || user?.org_id ||
                storedUser?.orgId || storedUser?.org_id ||
                storedUser?.organization?.id;

            const role = user?.role || storedUser?.role;
            const email = user?.email || storedUser?.email;
            const orgSlug = user?.organization?.slug || storedUser?.organization?.slug || storedUser?.orgSlug;

            fetchAllPosts();
            dispatch(fetchQuizzes());

            if (orgId) {
                try {
                    let res;

                    if (role === 'Org_Admin') {
                        res = await API.get(`/courses/organization/${orgId}`);
                    } else if (role === 'Teacher') {
                        if (orgSlug && email) {
                            res = await API.get(`/courses/teacher/${orgSlug}/courses`, {
                                params: { email: email }
                            });
                        } else {
                            console.warn("Missing orgSlug or email for Teacher course fetching.");
                            return;
                        }
                    } else {
                        res = await API.get(`/courses/organization/${orgId}`);
                    }

                    const coursesData = res?.data || [];
                    setCourses(coursesData);

                    if (coursesData.length > 0) {
                        setSelectedCourseId(coursesData[0].id);
                    }
                } catch (error) {
                    console.error("Error fetching courses:", error);
                }
            }
        };

        loadInitialData();
    }, [dispatch, user]);

    useEffect(() => {
        if (quizzes && quizzes.length > 0) {
            setSelectedQuizId(quizzes[0].id || quizzes[0]._id);
        }
    }, [quizzes]);

    //Google SDK script load
    useEffect(() => {
        const id = 'google-jssdk';
        if (document.getElementById(id)) return;

        const script = document.createElement('script');
        script.id = id;
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => {
            console.log("Google GIS SDK loaded successfully!");
        };
        document.head.appendChild(script);
    }, []);

    const handleCreatePost = (e) => {
        if (e && e.preventDefault)
            e.preventDefault();
        if (!content.trim() || !selectedCourseId)
            return;

        const currentGoogleToken = localStorage.getItem('google_access_token');

        const postData = {
            content: content,
            type: postType,
            courseId: Number(selectedCourseId),
            teacherId: user?.id ? Number(user.id) : null,
            accessToken: currentGoogleToken
        };

        if (postType === 'Assignment') {
            postData.assignment = {
                title: assignmentTitle,
                deadline: formatDateTime(deadline),
                totalMarks: Number(totalMarks),
                allowFileUpload: allowFileUpload
            };
        } else if (postType === 'Live') {
            postData.startTime = formatDateTime(startTime);
            postData.endTime = formatDateTime(endTime);
            postData.meetingLink = meetingLink || "";

            postData.liveClass = {
                startTime: formatDateTime(startTime),
                endTime: formatDateTime(endTime),
                meetingLink: meetingLink || ""
            };

        } else if (postType === 'Quiz') {
            if (!selectedQuizId) {
                alert("Please choice a Quiz Template!");
                return;
            }
            postData.quizId = Number(selectedQuizId);
        }

        try {
            dispatch(createPost(postData)).then((action) => {
                if (!action.error) {
                    alert("Post created successfully!");
                    setContent('');
                    setAssignmentTitle('');
                    setDeadline('');
                    setTotalMarks('');
                    setAllowFileUpload(false);
                    setMeetingLink('');
                    setStartTime('');
                    setEndTime('');
                    if (quizzes && quizzes.length > 0) {
                        setSelectedQuizId(quizzes[0].id || quizzes[0]._id);
                    }

                    fetchAllPosts();
                    setFilterCourseId('All');
                } else {
                    console.error("Payload error details:", action.error);
                    alert(`Failed to create post: ${action.error.message || "Server Rejected (400)"}`);
                }
            });
        } catch (error) {
            console.error("Failed to create post inside catch:", error);
            alert(`Failed to create post: ${error.message || error || "Network Error"}`);
        }
    };

    const handleLiveClassSubmitWithGoogle = (e) => {
        if (e && e.preventDefault) e.preventDefault();

        if (!content || !selectedCourseId || !startTime || !endTime) {
            alert("Please fill in all required fields before creating a Live Class.");
            return;
        }

        const currentToken = localStorage.getItem('google_access_token');
        if (currentToken) {
            handleCreatePost(e);
            return;
        }

        const currentGoogle = typeof window !== 'undefined' ? (window.google || window?.google) : null;

        if (currentGoogle && currentGoogle.accounts && currentGoogle.accounts.oauth2) {
            try {
                const client = currentGoogle.accounts.oauth2.initTokenClient({
                    client_id: '282487634771-nfomlhljqggfj5g7uegtmj9dicg511uf.apps.googleusercontent.com',
                    scope: 'https://www.googleapis.com/auth/calendar.events',
                    callback: (tokenResponse) => {
                        if (tokenResponse && tokenResponse.access_token) {
                            localStorage.setItem('google_access_token', tokenResponse.access_token);
                            setTimeout(() => {
                                handleCreatePost();
                            }, 500);
                        }
                    },
                });

                client.requestAccessToken();
            } catch (err) {
                console.error("Failed to execute requestAccessToken: ", err);
                alert("Unable to proceed with Google Sign-In. Please try again.");
            }
        } else {
            const id = 'google-gsi-client';
            if (!document.getElementById(id)) {
                const script = document.createElement('script');
                script.id = id;
                script.src = 'https://accounts.google.com/gsi/client';
                script.async = true;
                script.defer = true;
                script.onload = () => {
                    setTimeout(() => {
                        handleLiveClassSubmitWithGoogle(null);
                    }, 300);
                };
                document.head.appendChild(script);
            } else {
                setTimeout(() => {
                    handleLiveClassSubmitWithGoogle(null);
                }, 500);
            }
        }
    };

    const startEditing = (post) => {
        setEditingPostId(post.id);
        setEditContent(post.content || '');
        setEditPostType(post.type || 'Announcement');

        if (post.type === 'Assignment' && post.assignment) {
            setEditAssignmentTitle(post.assignment.title || '');
            if (post.assignment.deadline) {
                setEditDeadline(post.assignment.deadline.substring(0, 16));
            } else {
                setEditDeadline('');
            }
            setEditTotalMarks(post.assignment.totalMarks || post.assignment.total_marks || '');
            setEditAllowFileUpload(post.assignment.allowFileUpload || post.assignment.allow_file_upload || false);
        } else {
            setEditAssignmentTitle('');
            setEditDeadline('');
            setEditTotalMarks('');
            setEditAllowFileUpload(false);
        }

        if (post.type === 'Live' && post.liveClass) {
            setEditMeetingLink(post.liveClass.meetingLink || post.liveClass.meeting_link || '');
            setEditStartTime(post.liveClass.startTime ? post.liveClass.startTime.substring(0, 16) : '');
            setEditEndTime(post.liveClass.endTime ? post.liveClass.endTime.substring(0, 16) : '');
        } else {
            setEditMeetingLink('');
            setEditStartTime('');
            setEditEndTime('');
        }

        if (post.type === 'Quiz') {
            const qId = post.quizId || post.quiz?.id || post.quiz_id || '';
            setEditSelectedQuizId(qId);
        } else {
            setEditSelectedQuizId('');
        }
    };

    const handleUpdatePost = (post) => {
        if (!editContent.trim())
            return;

        const actualCourseId = post.course?.id || post.courseId || post.course_id;

        const updatedData = {
            type: editPostType,
            content: editContent,
            courseId: actualCourseId ? Number(actualCourseId) : null,
            teacherId: user?.id ? Number(user.id) : null
        };

        if (editPostType === 'Assignment') {
            updatedData.assignment = {
                title: editAssignmentTitle,
                deadline: formatDateTime(editDeadline),
                totalMarks: Number(editTotalMarks),
                allowFileUpload: editAllowFileUpload
            };
            updatedData.liveClass = null;
            updatedData.quizId = null;
        } else if (editPostType === 'Live') {
            const currentGoogleToken = localStorage.getItem('google_access_token');
            updatedData.startTime = formatDateTime(editStartTime);
            updatedData.endTime = formatDateTime(editEndTime);
            updatedData.meetingLink = editMeetingLink || "";

            updatedData.liveClass = {
                meetingLink: editMeetingLink || "",
                startTime: formatDateTime(editStartTime),
                endTime: formatDateTime(editEndTime),
                accessToken: currentGoogleToken
            };
            updatedData.assignment = null;
            updatedData.quizId = null;
        } else if (editPostType === 'Quiz') {
            updatedData.quizId = Number(editSelectedQuizId);
            updatedData.assignment = null;
            updatedData.liveClass = null;
        } else {
            updatedData.assignment = null;
            updatedData.liveClass = null;
            updatedData.quizId = null;
        }

        dispatch(updatePost({
            id: post.id,
            postData: updatedData
        })).then((action) => {
            if (!action.error) {
                alert("Post updated successfully!");
                setEditingPostId(null);
                fetchAllPosts();
            } else {
                alert(`Failed to update post: ${action.error.message || "Server Error"}`);
            }
        });
    };

    const handleDeletePost = (id) => {
        if (window.confirm("Are you sure to delete this post?")) {
            dispatch(deletePost(id)).then((action) => {
                if (!action.error) {
                    alert("Post deleted successfully!");
                    fetchAllPosts();
                }
            });
        }
    };

    const postsArray = Array.isArray(posts)
        ? posts
        : (posts && Array.isArray(posts.posts)
            ? posts.posts
            : (posts?.data && Array.isArray(posts.data) ? posts.data : []));

    const filteredPosts = postsArray.filter(post => {
        if (!post) return false;

        const actualCourseId = post.course?.id || post.courseId || post.course_id;

        const matchesCourse = filterCourseId === 'All' ||
            filterCourseId === '' ||
            (actualCourseId !== undefined && String(actualCourseId) === String(filterCourseId));

        const postRealType = post.type || "";
        const matchesType = filterPostType === 'All' ||
            filterPostType === '' ||
            (postRealType.toString().trim().toLowerCase() === filterPostType.toString().trim().toLowerCase());

        return matchesCourse && matchesType;
    });

    return (
        <div className="container py-4">
            <div className="row g-4">
                <div className="col-12 col-lg-4">
                    <div className="card border-0 shadow-sm p-4 rounded-4 bg-white sticky-lg-top" style={{ top: '90px', zIndex: 10 }}>
                        <h5 className="fw-bold text-dark mb-4">Create New Post</h5>

                        <form onSubmit={handleCreatePost}>
                            {/* Course Selector */}
                            <div className="mb-3">
                                <label className="form-label text-muted small fw-semibold">Select Course</label>
                                <select
                                    className="form-select border-0 p-3 shadow-none"
                                    style={{ borderRadius: '12px', backgroundColor: '#f8fafc', fontSize: '14px' }}
                                    value={selectedCourseId}
                                    onChange={(e) => setSelectedCourseId(e.target.value)}
                                    required
                                >
                                    <option value="">-- Select Course --</option>
                                    {courses?.map((course, idx) => (
                                        <option key={`course-create-${course.id || idx}`} value={course.id}>{course.title}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Post Type Selector */}
                            <div className="mb-3">
                                <label className="form-label text-muted small fw-semibold">Select Post Type</label>
                                <select
                                    className="form-select border-0 p-3 shadow-none"
                                    style={{ borderRadius: '12px', backgroundColor: '#f8fafc', fontSize: '14px' }}
                                    value={postType}
                                    onChange={(e) => setPostType(e.target.value)}
                                >
                                    <option value="Announcement">Announcement</option>
                                    <option value="Assignment">Assignment</option>
                                    <option value="Live">Live Stream Link</option>
                                    <option value="Quiz">Quiz Link</option>
                                </select>
                            </div>

                            {/* Fields: Assignment */}
                            {postType === 'Assignment' && (
                                <div className="p-3 mb-3 rounded-4" style={{ backgroundColor: '#f1f5f9' }}>
                                    <div className="mb-2">
                                        <label className="form-label text-muted small fw-bold">Assignment Title</label>
                                        <input type="text" className="form-control border-0 p-2 shadow-none small" placeholder="e.g., Chapter 1 Homework" value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} required />
                                    </div>
                                    <div className="mb-2">
                                        <label className="form-label text-muted small fw-bold">Deadline (Due Date)</label>
                                        <input type="datetime-local" className="form-control border-0 p-2 shadow-none small" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label text-muted small fw-bold">Total Marks</label>
                                        <input type="number" className="form-control border-0 p-2 shadow-none small" placeholder="e.g., 100" value={totalMarks} onChange={(e) => setTotalMarks(e.target.value)} required />
                                    </div>
                                    <div className="form-check form-switch bg-white p-3 rounded-3 d-flex justify-content-between align-items-center m-0">
                                        <label className="form-check-label small fw-semibold text-dark" htmlFor="fileUploadToggle">
                                            📁 Allow Student File Upload
                                        </label>
                                        <input
                                            className="form-check-input m-0 shadow-none"
                                            type="checkbox"
                                            id="fileUploadToggle"
                                            style={{ cursor: 'pointer', transform: 'scale(1.2)' }}
                                            checked={allowFileUpload}
                                            onChange={(e) => setAllowFileUpload(e.target.checked)}
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Fields: Live Streams */}
                            {postType === 'Live' && (
                                <div className="p-4 mb-3 rounded-4 border-0 shadow-sm" style={{ backgroundColor: '#fff5f5', borderLeft: '5px solid #dc3545' }}>
                                    <div className="d-flex align-items-center mb-3">
                                        <span className="fs-4 me-2">📅</span>
                                        <h6 className="m-0 fw-bold text-danger">Google Meet Live Class Schedule</h6>
                                    </div>

                                    <p className="small text-muted mb-3">
                                        * You don't need to enter a meeting URL. S-LMS will automatically generate a Google Meet link once you connect.
                                    </p>

                                    <div className="row">
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label text-secondary small fw-bold">⏰ Start Time</label>
                                            <input type="datetime-local" className="form-control border-1 p-2 shadow-none small rounded-3" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label text-secondary small fw-bold">⏳ End Time</label>
                                            <input type="datetime-local" className="form-control border-1 p-2 shadow-none small rounded-3" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Fields: Quiz */}
                            {postType === 'Quiz' && (
                                <div className="p-3 bg-light rounded-3 mb-3 border">
                                    <label className="form-label small text-muted">Attach Quiz Form</label>
                                    <select className="form-select form-select-sm rounded-3" value={selectedQuizId} onChange={(e) => setSelectedQuizId(e.target.value)} required>
                                        <option value="">-- Choose Quiz Template --</option>
                                        {quizzes?.map(q => (
                                            <option key={q.id || q._id} value={q.id || q._id}>
                                                {q.title} ({q.totalMarks || q.total_marks || 0} Marks)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Content */}
                            <div className="mb-4">
                                <label className="form-label text-muted small fw-semibold">Post Description</label>
                                <textarea
                                    className="form-control border-0 shadow-none p-3"
                                    rows="4"
                                    style={{ borderRadius: '12px', backgroundColor: '#f8fafc', fontSize: '14px' }}
                                    placeholder={
                                        postType === 'Live' ? 'Enter meeting agenda or notes...' :
                                            postType === 'Assignment' ? 'Enter assignment instructions here...' :
                                                postType === 'Quiz' ? 'Enter rules or instructions for this quiz...' :
                                                    'Write announcements or general instructions for students...'
                                    }
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    required
                                ></textarea>
                            </div>

                            <div className="mt-4">
                                {postType === 'Live' ? (
                                    <button
                                        type="button"
                                        className="btn btn-danger w-100 py-3 rounded-3 fw-bold d-flex align-items-center justify-content-center shadow-sm"
                                        onClick={handleLiveClassSubmitWithGoogle}
                                        disabled={actionLoading || !selectedCourseId}
                                        style={{ transition: 'all 0.2s ease-in-out' }}
                                    >
                                        <span className="me-2">🌐</span> Connect Google & Create Live Class
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        className="btn btn-primary w-100 py-3 rounded-3 fw-bold d-flex align-items-center justify-content-center shadow-sm"
                                        onClick={handleCreatePost}
                                        disabled={actionLoading || !selectedCourseId}
                                        style={{ transition: 'all 0.2s ease-in-out' }}
                                    >
                                        {actionLoading ? 'Publishing...' : 'Publish Post'}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>
                </div>

                <div className="col-12 col-lg-8">
                    {/* Filters */}
                    <div className="card border-0 shadow-sm p-3 rounded-4 bg-white mb-4">
                        <div className="row g-2 align-items-center">
                            <div className="col-12 col-md-4">
                                <h5 className="fw-bold text-dark m-0 ps-1">Posts Feed</h5>
                            </div>
                            <div className="col-6 col-md-4">
                                <select
                                    className="form-select border-0 bg-light p-2.5 shadow-none small fw-semibold text-secondary"
                                    style={{ borderRadius: '10px', fontSize: '13px' }}
                                    value={filterCourseId}
                                    onChange={(e) => setFilterCourseId(e.target.value)}
                                >
                                    <option value="All">🌐 All Courses</option>
                                    {courses?.map((course, idx) => (
                                        <option key={`course-filter-${course.id || idx}`} value={course.id}>📖 {course.title}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="col-6 col-md-4">
                                <select
                                    className="form-select border-0 bg-light p-2.5 shadow-none small fw-semibold text-secondary"
                                    style={{ borderRadius: '10px', fontSize: '13px' }}
                                    value={filterPostType}
                                    onChange={(e) => setFilterPostType(e.target.value)}
                                >
                                    <option value="All">🗂 All Post Types</option>
                                    <option value="Announcement">📢 Announcements</option>
                                    <option value="Assignment">📝 Assignments</option>
                                    <option value="Live">🔴 Live Stream Links</option>
                                    <option value="Quiz">Quiz Links</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {loading ? (
                        <div className="text-center py-5 bg-white rounded-4 shadow-sm">
                            <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
                            <p className="text-muted mt-2 small">Loading posts...</p>
                        </div>
                    ) : filteredPosts.length > 0 ? (
                        <div className="d-flex flex-column gap-3">
                            {filteredPosts.map((post) => {
                                let badgeStyle = { backgroundColor: '#cfe2ff', color: '#084298' };
                                if (post.type === 'Live') badgeStyle = { backgroundColor: '#f8d7da', color: '#842029' };
                                if (post.type === 'Assignment') badgeStyle = { backgroundColor: '#fff3cd', color: '#664d03' };
                                if (post.type === 'Quiz') badgeStyle = { backgroundColor: '#e8dbfc', color: '#6b21a8' };

                                return (
                                    <div key={post.id} className="card border-0 shadow-sm p-4 rounded-4 bg-white">
                                        {editingPostId === post.id ? (
                                            <div>
                                                <div className="mb-3">
                                                    <label className="form-label text-muted small fw-bold">Edit Post Type</label>
                                                    <select className="form-select border-0 bg-light p-2 rounded-3 small fw-bold" value={editPostType} onChange={(e) => setEditPostType(e.target.value)}>
                                                        <option value="Announcement">Announcement</option>
                                                        <option value="Assignment">Assignment</option>
                                                        <option value="Live">Live</option>
                                                        <option value="Quiz">Quiz</option>
                                                    </select>
                                                </div>

                                                {/* Assignment during Edit */}
                                                {editPostType === 'Assignment' && (
                                                    <div className="p-3 mb-3 rounded-3 bg-light border-start border-warning border-3">
                                                        <div className="mb-2">
                                                            <label className="form-label small fw-bold text-muted">Assignment Title</label>
                                                            <input type="text" className="form-control form-control-sm" value={editAssignmentTitle} onChange={(e) => setEditAssignmentTitle(e.target.value)} required />
                                                        </div>
                                                        <div className="mb-2">
                                                            <label className="form-label small fw-bold text-muted">Deadline</label>
                                                            <input type="datetime-local" className="form-control form-control-sm" value={editDeadline} onChange={(e) => setEditDeadline(e.target.value)} required />
                                                        </div>
                                                        <div className="mb-2">
                                                            <label className="form-label small fw-bold text-muted">Total Marks</label>
                                                            <input type="number" className="form-control form-control-sm" value={editTotalMarks} onChange={(e) => setEditTotalMarks(e.target.value)} required />
                                                        </div>
                                                        <div className="form-check form-switch m-0 pt-1">
                                                            <input className="form-check-input" type="checkbox" id="editFileToggle" checked={editAllowFileUpload} onChange={(e) => setEditAllowFileUpload(e.target.checked)} />
                                                            <label className="form-check-label small fw-semibold text-dark" htmlFor="editFileToggle">Allow File Upload</label>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Live Class during Edit */}
                                                {editPostType === 'Live' && (
                                                    <div className="p-4 mb-3 rounded-4 bg-white border border-light shadow-sm" style={{ borderLeft: '5px solid #dc3545 !important' }}>
                                                        <div className="d-flex align-items-center mb-3">
                                                            <span className="fs-5 me-2">✏️</span>
                                                            <h6 className="m-0 fw-bold text-dark">Edit Live Class Details</h6>
                                                        </div>

                                                        <div className="mb-3">
                                                            <label className="form-label small fw-bold text-secondary">Meeting URL (Google Meet / Zoom)</label>
                                                            <div className="input-group">
                                                                <span className="input-group-text bg-light border-end-0 text-danger small">🔗</span>
                                                                <input type="url" className="form-control form-control-sm border-start-0 p-2" value={editMeetingLink} onChange={(e) => setEditMeetingLink(e.target.value)} required placeholder="https://meet.google.com/..." />
                                                            </div>
                                                        </div>

                                                        <div className="row">
                                                            <div className="col-md-6 mb-2">
                                                                <label className="form-label small fw-bold text-secondary">Start Time</label>
                                                                <input type="datetime-local" className="form-control form-control-sm p-2" value={editStartTime} onChange={(e) => setEditStartTime(e.target.value)} required />
                                                            </div>
                                                            <div className="col-md-6 mb-2">
                                                                <label className="form-label small fw-bold text-secondary">End Time</label>
                                                                <input type="datetime-local" className="form-control form-control-sm p-2" value={editEndTime} onChange={(e) => setEditEndTime(e.target.value)} required />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Quiz during Edit */}
                                                {editPostType === 'Quiz' && (
                                                    <div className="p-3 bg-light rounded-3 mb-3 border">
                                                        <select className="form-select form-select-sm" value={editSelectedQuizId} onChange={(e) => setEditSelectedQuizId(e.target.value)}>
                                                            <option value="">-- Choose Quiz Form --</option>
                                                            {quizzes?.map(q => <option key={q.id} value={q.id}>{q.title}</option>)}
                                                        </select>
                                                    </div>
                                                )}

                                                <div className="mb-3">
                                                    <label className="form-label text-muted small fw-bold">Post Instructions / Description</label>
                                                    <textarea className="form-control border-0 bg-light p-3 rounded-3" rows="3" value={editContent} onChange={(e) => setEditContent(e.target.value)} />
                                                </div>

                                                <div className="d-flex gap-2">
                                                    <button onClick={() => handleUpdatePost(post)} disabled={actionLoading} className="btn btn-success btn-sm px-3 rounded-3 fw-bold">Save Changes</button>
                                                    <button onClick={() => setEditingPostId(null)} className="btn btn-light btn-sm px-3 rounded-3 fw-bold">Cancel</button>
                                                </div>
                                            </div>
                                        ) : (

                                            <div>
                                                <div className="d-flex justify-content-between align-items-start mb-3">
                                                    <div className="d-flex align-items-center gap-2">
                                                        <span className="badge rounded-pill px-3 py-1.5 fw-bold" style={badgeStyle}>
                                                            {post.type}
                                                        </span>
                                                        <small className="text-muted">{post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Just now'}</small>
                                                    </div>
                                                    <div className="d-flex gap-1">
                                                        <button onClick={() => startEditing(post)} className="btn btn-light btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>✏️</button>
                                                        <button onClick={() => { if (window.confirm('Are you sure to delete this post?')) dispatch(deletePost(post.id)) }} className="btn btn-light text-danger btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>🗑️</button>
                                                    </div>
                                                </div>

                                                {/* Post Content View */}
                                                <p className="text-dark mb-3" style={{ fontSize: '15px', whiteSpace: 'pre-line' }}>{post.content}</p>

                                                {/* Assignment View Details */}
                                                {post.type === 'Assignment' && (post.assignment || post.assignmentTitle) && (
                                                    <div className="p-3 rounded-3 mb-2" style={{ backgroundColor: '#fff9e6', borderLeft: '4px solid #ffc107' }}>
                                                        <h6 className="fw-bold text-dark mb-1">📋 {post.assignment?.title || post.assignmentTitle}</h6>
                                                        <div className="text-muted small">
                                                            <span className="me-3">📅 Due: {post.assignment?.deadline ? new Date(post.assignment.deadline).toLocaleString() : 'No deadline'}</span>
                                                            <span>💯 Marks: {post.assignment?.totalMarks || post.assignment?.total_marks || 'N/A'}</span>
                                                        </div>
                                                        {(post.assignment?.allowFileUpload || post.assignment?.allow_file_upload) && (
                                                            <span className="badge bg-white text-success border border-success mt-2 small">📁 File Upload Allowed</span>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Live View Details */}
                                                {post.type === 'Live' && post.liveClass && (() => {
                                                    const isEnded = new Date() > new Date(post.liveClass.endTime);

                                                    return (
                                                        <div className="p-4 rounded-4 mb-3 shadow-sm border-0 position-relative overflow-hidden"
                                                            style={{
                                                                backgroundColor: isEnded ? '#f8f9fa' : '#fffaf0',
                                                                background: isEnded
                                                                    ? 'linear-gradient(145deg, #f1f3f5 0%, #f8f9fa 100%)'
                                                                    : 'linear-gradient(145deg, #fff5f5 0%, #fffbfb 100%)',
                                                                borderLeft: isEnded ? '5px solid #6c757d' : '5px solid #e53e3e'
                                                            }}
                                                        >
                                                            <div className="d-flex justify-content-between align-items-start mb-2">
                                                                <div className="d-flex align-items-center">
                                                                    {!isEnded ? (
                                                                        <>
                                                                            <span className="spinner-grow spinner-grow-sm text-danger me-2" role="status" style={{ animationDuration: '1.2s' }}></span>
                                                                            <h6 className="fw-bold text-danger m-0 uppercase tracking-wide small" style={{ fontSize: '0.9rem' }}>🔴 UPCOMING LIVE CLASS</h6>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <span className="badge bg-secondary me-2">Closed</span>
                                                                            <h6 className="fw-bold text-muted m-0 uppercase tracking-wide small" style={{ fontSize: '0.9rem' }}>⚪ LIVE CLASS ENDED</h6>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="card border-0 bg-transparent my-3">
                                                                <div className="d-flex flex-wrap gap-3 text-dark small fw-medium">
                                                                    <div className="d-flex align-items-center bg-white px-3 py-2 rounded-3 shadow-2xs border border-light">
                                                                        <span className={`me-2 ${isEnded ? 'text-muted' : 'text-danger'}`}>📅</span>
                                                                        <span className={isEnded ? 'text-muted' : ''}>
                                                                            {new Date(post.liveClass.startTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                                                        </span>
                                                                    </div>
                                                                    <div className="d-flex align-items-center bg-white px-3 py-2 rounded-3 shadow-2xs border border-light">
                                                                        <span className="me-2 text-muted">⏰</span>
                                                                        <span className={isEnded ? 'text-muted' : ''}>
                                                                            {new Date(post.liveClass.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(post.liveClass.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="d-flex align-items-center justify-content-between mt-3 pt-2 border-top border-light">
                                                                {!isEnded ? (
                                                                    <>
                                                                        <span className="text-muted small">Click button to join the session instantly</span>
                                                                        <a
                                                                            href={post.liveClass.meetingLink}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="btn btn-danger btn-sm rounded-3 px-4 py-2 fw-bold shadow-sm hover-scale transition-all"
                                                                            style={{ letterSpacing: '0.5px' }}
                                                                        >
                                                                            🚀 Join Meeting Now
                                                                        </a>
                                                                    </>
                                                                ) : (
                                                                    <span className="text-muted small fst-italic">This live session has ended and is no longer accessible.</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })()}

                                                {/* Quiz View Details */}
                                                {post.type === 'Quiz' && (post.quiz || post.quizId) && (
                                                    <div className="p-3 border rounded-3 bg-light-info">
                                                        <h6 className="fw-bold text-purple mb-1">📝 Attached Quiz Template</h6>
                                                        <p className="small text-muted m-0">Quiz Template ID: {post.quizId || post.quiz?.id}</p>
                                                    </div>
                                                )}

                                                <div className="mt-3 pt-2 border-top d-flex justify-content-between align-items-center">
                                                    <span className="text-muted small fw-medium">
                                                        📖 Course: {post.course?.title || `ID: ${post.course?.id || 'General'}`}
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-5 bg-white rounded-4 shadow-sm border border-dashed">
                            <p className="text-muted m-0">No posts found matching the criteria.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PostManagementPage;