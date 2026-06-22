import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../services/api';

const QuizResultsPage = () => {
    const { orgSlug } = useParams();

    const [courses, setCourses] = useState([]);
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [quizzes, setQuizzes] = useState([]);
    const [selectedQuizId, setSelectedQuizId] = useState('');

    const [results, setResults] = useState([]);
    const [selectedAttempt, setSelectedAttempt] = useState(null);
    const [detailedReview, setDetailedReview] = useState([]);

    const [loading, setLoading] = useState(false);
    const [modalLoading, setModalLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [modalErrorMsg, setModalErrorMsg] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    useEffect(() => {
        const fetchCourses = async () => {
            setErrorMsg('');
            try {
                const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                const role = storedUser?.role;
                const email = storedUser?.email;

                let response;

                if (role === 'Teacher') {
                    if (orgSlug && email) {
                        response = await API.get(`/courses/teacher/${orgSlug}/courses`, {
                            params: { email: email }
                        });
                    } else {
                        console.warn("Missing orgSlug or email for Teacher course fetching.");
                        setErrorMsg("User email or Organization Slug is missing.");
                        return;
                    }
                } else {
                    response = await API.get(`/courses/organization/slug/${orgSlug}`);
                }

                const courseData = response?.data || [];
                setCourses(courseData);

                if (courseData.length > 0) {
                    setSelectedCourseId(courseData[0].id);
                }
            } catch (err) {
                console.error("Error fetching courses:", err);
                setErrorMsg("Failed to load courses.");
            }
        };

        fetchCourses();
    }, [orgSlug]);

    useEffect(() => {
        if (!selectedCourseId) return;

        const fetchQuizzesByCourseFlow = async () => {
            setErrorMsg('');
            try {
                const res = await API.get(`/posts/course/${selectedCourseId}`);
                const postsList = res.data || [];

                const extractedQuizzes = postsList
                    .filter(post => post.type === 'Quiz' && (post.quiz || post.quizId))
                    .map(post => post.quiz ? post.quiz : { id: post.quizId, title: `Quiz (ID: ${post.quizId})` });

                const uniqueQuizzes = Array.from(new Set(extractedQuizzes.map(q => q.id)))
                    .map(id => extractedQuizzes.find(q => q.id === id));

                setQuizzes(uniqueQuizzes);

                if (uniqueQuizzes.length > 0) {
                    setSelectedQuizId(uniqueQuizzes[0].id);
                } else {
                    setSelectedQuizId('');
                    setResults([]);
                }
            } catch (err) {
                setErrorMsg("Failed to load quizzes.");
                setQuizzes([]);
                setSelectedQuizId('');
                setResults([]);
            }
        };

        fetchQuizzesByCourseFlow();
    }, [selectedCourseId]);

    useEffect(() => {
        if (!selectedQuizId) return;

        const fetchQuizResults = async () => {
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await API.get(`/results/quiz/${selectedQuizId}`);
                setResults(res.data || []);
            } catch (err) {
                setErrorMsg("Failed to fetch student results.");
                setResults([]);
            } finally {
                setLoading(false);
            }
        };
        fetchQuizResults();
    }, [selectedQuizId]);

    const handleViewStudentAnswers = async (resultItem) => {
        setSelectedAttempt(resultItem);
        setShowModal(true);
        setModalLoading(true);
        setModalErrorMsg('');
        setDetailedReview([]);

        const attemptId = resultItem.attempt?.id || resultItem.quizAttempt?.id || resultItem.id;

        try {
            const res = await API.get(`/answers/attempt/${attemptId}`);

            const answersList = res.data || [];

            setDetailedReview(answersList);
        } catch (err) {
            setModalErrorMsg("Failed to load student's answer sheet.");
        } finally {
            setModalLoading(false);
        }
    };


    const filteredResults = results.filter(item => {
        const studentName = item.student?.name || '';
        const studentEmail = item.student?.email || '';
        const matchesSearch = studentName.toLowerCase().includes(searchQuery.toLowerCase()) || studentEmail.toLowerCase().includes(searchQuery.toLowerCase());
        const totalQs = item.totalQuestions || 1;
        const percentage = (item.score / totalQs) * 100;

        return matchesSearch;
    });

    return (
        <div className="container-fluid p-0 animate-fade-in">
            {/*Selector */}
            <div className="card border-0 shadow-sm rounded-4 p-4 mb-4 bg-white">
                <div className="row g-3 align-items-center">
                    <div className="col-12 col-lg-5">
                        <h4 className="fw-bold text-dark m-0 d-flex align-items-center gap-2">
                            Student's Quiz Results
                        </h4>
                    </div>
                    <div className="col-12 col-sm-6 col-lg-3">
                        <label className="form-label text-xs fw-bold text-muted mb-1">Filter Course</label>
                        <select className="form-select rounded-3 border-light" value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)}>
                            {courses.length === 0 && <option value="">No courses available</option>}
                            {courses.map(c => <option key={c.id} value={c.id}>📖 {c.title}</option>)}
                        </select>
                    </div>
                    <div className="col-12 col-sm-6 col-lg-4">
                        <label className="form-label text-xs fw-bold text-muted mb-1">Select Quiz Template</label>
                        <select className="form-select rounded-3 border-light fw-semibold text-skyblue" value={selectedQuizId} onChange={(e) => setSelectedQuizId(e.target.value)}>
                            {quizzes.length > 0 ? quizzes.map(q => <option key={q.id} value={q.id}>📝 {q.title}</option>) : <option value="">No attached quizzes found</option>}
                        </select>
                    </div>
                </div>
            </div>

            {errorMsg && <div className="alert alert-danger border-0 rounded-3 mb-4 small">⚠️ {errorMsg}</div>}


            <div className="card border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                <div className="p-3 bg-light border-bottom d-flex flex-wrap align-items-center justify-content-between gap-3">
                    <div className="d-flex align-items-center gap-2 bg-white px-3 py-1.5 rounded-3 border" style={{ maxWidth: '350px', width: '100%' }}>
                        <span>🔍</span>
                        <input type="text" className="form-control border-0 p-0 text-sm shadow-none bg-transparent" placeholder="Search student name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                    </div>

                </div>

                {loading ? (
                    <div className="text-center py-5"><div className="spinner-border text-skyblue" role="status"></div></div>
                ) : filteredResults.length > 0 ? (
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead className="bg-light border-bottom text-muted" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                <tr>
                                    <th className="px-4 py-3 fw-bold">Student Profile</th>
                                    <th className="px-4 py-3 fw-bold">Obtained Score</th>
                                    <th className="px-4 py-3 fw-bold text-center px-4">Action</th>
                                </tr>
                            </thead>
                            <tbody className="small fw-medium">
                                {filteredResults.map((item) => {

                                    return (
                                        <tr key={item.id}>
                                            <td className="px-4 py-3">
                                                <div className="d-flex align-items-center gap-2">
                                                    <div className="rounded-circle bg-light d-flex align-items-center justify-content-center text-secondary fw-bold" style={{ width: '36px', height: '36px' }}>
                                                        {item.student?.name ? item.student.name.charAt(0).toUpperCase() : 'S'}
                                                    </div>
                                                    <div className="text-start">
                                                        <div className="fw-bold text-dark">{item.student?.name || 'Unknown Student'}</div>
                                                        <div className="text-muted text-xs fw-normal">{item.student?.email || 'N/A'}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td><span className="fs-6 fw-bold text-dark">{item.score}</span><span className="text-muted text-xs"> / {item.totalQuestions || 0}</span></td>
                                            <td className="text-center px-4">
                                                <button className="btn btn-sm btn-outline-primary text-center rounded-3 px-3 fw-bold" onClick={() => handleViewStudentAnswers(item)}>
                                                    🔍 View Answers Sheet
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-5 text-muted">No records found.</div>
                )}
            </div>

            {showModal && (
                <div
                    className="modal d-block animate-pop"
                    style={{
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        zIndex: 1050,
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: '80vw',
                        height: '100vh'
                    }}
                >
                    <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable" style={{ maxWidth: '92%', width: '1000px' }}>
                        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                            <div className="modal-header bg-light border-bottom-0 p-4 pb-3">
                                <div>
                                    <h5 className="modal-title fw-bold text-dark mb-1">
                                        Student Answers Review
                                    </h5>
                                    <div className="text-muted text-sm">
                                        {selectedAttempt?.student?.name}'s Answer Sheet
                                    </div>
                                </div>
                                <button type="button" className="btn-close shadow-none" onClick={() => setShowModal(false)}></button>
                            </div>

                            <div className="modal-body p-4 bg-white">
                                {modalLoading ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border text-skyblue" role="status"></div>
                                        <div className="mt-2 text-muted small">Loading...</div>
                                    </div>
                                ) : modalErrorMsg ? (
                                    <div className="alert alert-danger">{modalErrorMsg}</div>
                                ) : detailedReview && detailedReview.length > 0 ? (
                                    detailedReview.map((answerObj, idx) => {
                                        const q = answerObj.question;
                                        const selectedOptionId = answerObj.selectedOption?.id;

                                        if (!q) return null;

                                        return (
                                            <div key={answerObj.id || idx} className="mb-4 p-3 border rounded-3 bg-light">
                                                <div className="d-flex justify-content-between align-items-start mb-3">
                                                    <h6 className="fw-bold m-0 pe-3">
                                                        <span className="text-skyblue me-2">Q{idx + 1}.</span>
                                                        {q.questionText}
                                                    </h6>
                                                    <span className="badge bg-light text-secondary border px-2 py-1 text-nowrap shadow-sm">
                                                        {q.marks || 1} {q.marks > 1 ? 'pts' : 'pt'}
                                                    </span>
                                                </div>
                                                <div className="d-flex flex-column gap-2 ps-4">
                                                    {q.options?.map(opt => {
                                                        const isCorrect = String(opt.isCorrect) === 'true';
                                                        const isSelected = String(opt.id) === String(selectedOptionId);

                                                        let baseStyle = "p-2 rounded-2 border text-sm d-flex justify-content-between align-items-center ";
                                                        let stateStyle = "bg-white text-dark";
                                                        let icon = "";

                                                        if (isSelected && isCorrect) {
                                                            stateStyle = "bg-success text-white border-success";
                                                            icon = "✅ correct answer";
                                                        } else if (isSelected && !isCorrect) {
                                                            stateStyle = "bg-danger text-white border-danger";
                                                            icon = "❌ wrong answer";
                                                        } else if (!isSelected && isCorrect) {
                                                            stateStyle = "bg-success-subtle text-success border-success";
                                                            icon = "👈 correct answer";
                                                        }

                                                        return (
                                                            <div key={opt.id} className={baseStyle + stateStyle}>
                                                                <span>{opt.optionText}</span>
                                                                {icon && <span className="small fw-bold">{icon}</span>}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="text-center py-5 text-muted">Answers not found!</div>
                                )}
                            </div>

                            <div className="modal-footer bg-light border-top-0 p-3">
                                <button className="btn btn-secondary rounded-3 px-4" onClick={() => setShowModal(false)}>
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .btn-skyblue { background-color: #0ea5e9; color: #fff; border: none; }
                .btn-skyblue:hover { background-color: #0284c7; color: #fff; }
                .text-skyblue { color: #0ea5e9 !important; }
                .bg-skyblue { background-color: #0ea5e9 !important; }
                .bg-skyblue-light { background-color: #f0f9ff !important; }
                .bg-dark-skyblue { background-color: #0c4a6e !important; }
                .border-skyblue { border-color: #0ea5e9 !important; }
                .border-skyblue-light { border-color: #e0f2fe !important; }
                .bg-gradient-skyblue-light { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); }
                .opacity-60 { opacity: 0.65; }
                .modal { overflow-y: auto; }
                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
                .animate-pop { animation: popIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes popIn { 0% { transform: scale(0.99); opacity: 0.9; } 100% { transform: scale(1); opacity: 1; } }
            `}</style>
        </div>
    );
};

export default QuizResultsPage;