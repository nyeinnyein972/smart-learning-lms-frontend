import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import API from '../services/api';

const StudentQuizPage = () => {
    const { quizId } = useParams();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);

    const [quiz, setQuiz] = useState(null);
    const [attempt, setAttempt] = useState(null);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const [isReviewed, setIsReviewed] = useState(false);
    const [quizResult, setQuizResult] = useState(null);

    const timerRef = useRef(null);
    const isSubmittingRef = useRef(false);

    useEffect(() => {
        const startQuizAttempt = async () => {
            try {
                const quizRes = await API.get(`/quizzes/${quizId}`);
                setQuiz(quizRes.data);

                const attemptRes = await API.post(`/quiz-attempts/start?quizId=${quizId}&studentId=${user.id}`);
                const attemptData = attemptRes.data;
                setAttempt(attemptData);

                if (attemptData.status === 'SUBMITTED' || attemptData.status === 'TIME_UP') {
                    fetchExistingResult(attemptData.id);
                } else {
                    const endTime = new Date(attemptData.endTime).getTime();
                    const now = new Date().getTime();
                    const remaining = Math.max(0, Math.floor((endTime - now) / 1000));
                    setTimeLeft(remaining);
                }
                setLoading(false);
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to initialize quiz.');
                setLoading(false);
            }
        };

        startQuizAttempt();
    }, [quizId, user.id]);

    const fetchExistingResult = async (attemptId) => {
        try {
            const res = await API.get(`/results/attempt/${attemptId}`);
            setQuizResult(res.data);
            setIsReviewed(true);
        } catch (err) {
            console.error("Failed to load result", err);
        }
    };

    // Countdown Timer
    useEffect(() => {
        if (timeLeft > 0 && !isReviewed) {
            timerRef.current = setInterval(() => {
                setTimeLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current);
                        handleAutoSubmit();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timerRef.current);
    }, [timeLeft, isReviewed]);

    const handleOptionSelect = (questionId, optionId) => {
        if (isReviewed) return;
        setAnswers({ ...answers, [questionId]: optionId });
    };

    const submitAllAnswers = async () => {
        if (isSubmittingRef.current) return;
        isSubmittingRef.current = true;
        setSubmitting(true);

        try {
            for (const [qId, optId] of Object.entries(answers)) {
                await API.post('/answers/submit', {
                    student: { id: user.id },
                    question: { id: parseInt(qId) },
                    selectedOption: { id: optId },
                    quizAttempt: { id: attempt.id }
                });
            }

            const res = await API.post(`/quiz-attempts/submit?attemptId=${attempt.id}`);
            setQuizResult(res.data);
            setIsReviewed(true);
        } catch (err) {
            setError('Error submitting quiz answers.');
        } finally {
            setSubmitting(false);
        }
    };

    const handleManualSubmit = () => {
        if (window.confirm("Are you sure you want to submit your quiz?")) {
            submitAllAnswers();
        }
    };

    const handleAutoSubmit = () => {
        alert("Time is up! Your quiz will be automatically submitted.");
        submitAllAnswers();
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    if (loading) return (
        <div className="d-flex justify-content-center align-items-center min-vh-100">
            <div className="spinner-border text-skyblue" style={{ width: '3rem', height: '3rem' }}></div>
        </div>
    );

    if (error) return (
        <div className="container mt-5" style={{ maxWidth: '600px' }}>
            <div className="alert alert-danger shadow-sm border-start border-danger border-3 rounded-3" role="alert">
                <i className="bi bi-exclamation-triangle-fill me-2"></i> {error}
            </div>
        </div>
    );

    return (
        <div className="container my-5 animate-fade-in" style={{ maxWidth: '850px' }}>

            {isReviewed && quizResult && (
                <div className="card shadow-lg border-0 rounded-4 text-center p-5 mb-5 bg-gradient-skyblue-light position-relative overflow-hidden">
                    <h2 className="fw-bold text-skyblue mb-2">Your Results</h2>

                    <div className="d-flex justify-content-center gap-4 flex-wrap my-3">
                        <div className="p-3 bg-white rounded-3 shadow-sm border border-skyblue-light min-w-140">
                            <span className="text-muted fw-semibold">{quizResult.score}</span>
                            <span className="text-muted fw-semibold"> / {quizResult.totalQuestions}</span>
                            <div className="small text-muted text-uppercase fw-bold mt-1 tracking-wider" style={{ fontSize: '10px' }}>Score Points</div>
                        </div>

                        <div className="p-3 bg-white rounded-3 shadow-sm border border-skyblue-light min-w-140 d-flex flex-column justify-content-center">
                            <span className="text-muted fw-semibold">
                                {quizResult.totalQuestions > 0 ? ((quizResult.score / quizResult.totalQuestions) * 100).toFixed(0) : 0}%
                            </span>
                            <div className="small text-muted text-uppercase fw-bold mt-1 tracking-wider" style={{ fontSize: '10px' }}>Percentage</div>
                        </div>
                    </div>

                    <div className="mt-4">
                        <button className="btn btn-skyblue shadow-sm px-5 py-2.5 rounded-3 fw-bold tracking-wide" onClick={() => navigate(-1)}>
                            ⬅️ Return to Course
                        </button>
                    </div>
                </div>
            )}

            <div className="card shadow-sm border-0 border-start border-skyblue border-4 rounded-3 p-4 mb-4 bg-white">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                    <div className="text-start">
                        <span className="badge bg-skyblue-light text-skyblue mb-2 px-3 py-1.5 rounded-pill uppercase font-monospace fw-bold" style={{ fontSize: '11px' }}>
                            🎓 Active Assessment
                        </span>
                        <h3 className="fw-bold text-dark m-0">{quiz?.title || 'Weekly Test Quiz'}</h3>
                        <div className="text-muted small mt-1 d-flex align-items-center gap-3">
                            <span>⏱️ <b>Duration:</b> {quiz?.duration || 30} Mins</span>
                            <span>📊 <b>Total Marks:</b> {quiz?.totalMarks || 0} Pts ({quiz?.questions?.length || 0} Qs)</span>
                        </div>
                    </div>

                    {!isReviewed && (
                        <div className={`px-4 py-2.5 rounded-3 text-white fw-mono shadow-sm border-0 d-flex align-items-center gap-2 ${timeLeft < 60 ? 'bg-danger animate-pulse' : 'bg-dark-skyblue'}`}>
                            <span className="fs-5">⏱️</span>
                            <span className="fs-5 fw-bold tracking-wider">{formatTime(timeLeft)}</span>
                        </div>
                    )}
                </div>
            </div>

            {quiz?.questions?.map((question, index) => {
                const selectedOptId = answers[question.id];
                const correctOption = question.options?.find(o => o.isCorrect);

                return (
                    <div key={question.id} className="card shadow-sm border-0 rounded-3 p-4 mb-4 bg-white text-start transition-all border-light">
                        <div className="d-flex align-items-start gap-3">
                            <div className="d-flex flex-column gap-2 align-items-center">
                                <span className="badge bg-skyblue text-white px-3 py-2 rounded-3 font-monospace fw-bold shadow-sm" style={{ fontSize: '13px', minWidth: '55px' }}>
                                    Q-{index + 1}
                                </span>
                                <span className="badge bg-light text-secondary border px-2 py-1 rounded-2 fw-semibold" style={{ fontSize: '11px' }}>
                                    {question.marks || 0} Pts
                                </span>
                            </div>

                            <div className="w-100">
                                <h5 className="fw-bold text-dark mb-4 lh-base" style={{ fontSize: '17px' }}>
                                    {question.questionText}
                                </h5>

                                {/* Options */}
                                <div className="d-flex flex-column gap-3">
                                    {question.options?.map((option) => {
                                        const isSelected = selectedOptId === option.id;

                                        let customClass = "quiz-option-card border";
                                        let prefixStatus = "";

                                        if (isReviewed) {
                                            if (option.isCorrect) {
                                                customClass = "border-success bg-success-light text-success fw-bold border-2 shadow-sm animate-pop";
                                                prefixStatus = "✅ ";
                                            } else if (isSelected && !option.isCorrect) {
                                                customClass = "border-danger bg-danger-light text-danger border-2";
                                                prefixStatus = "❌ ";
                                            } else {
                                                customClass = "border-light bg-light-muted text-muted opacity-60";
                                            }
                                        } else if (isSelected) {
                                            customClass = "border-skyblue bg-skyblue-light fw-bold text-skyblue border-2 shadow-inner-skyblue";
                                        }

                                        return (
                                            <label
                                                key={option.id}
                                                className={`d-flex align-items-center p-3 rounded-3 cursor-pointer transition-all ${customClass}`}
                                                onClick={() => handleOptionSelect(question.id, option.id)}
                                            >
                                                {!isReviewed && (
                                                    <input
                                                        type="radio"
                                                        name={`question-${question.id}`}
                                                        className="form-check-input custom-skyblue-radio me-3 mt-0"
                                                        checked={isSelected}
                                                        onChange={() => { }}
                                                    />
                                                )}
                                                <span className="fs-6 fw-normal">{prefixStatus}{option.optionText}</span>
                                            </label>
                                        );
                                    })}
                                </div>

                                {isReviewed && (
                                    <div className="mt-3 p-2.5 rounded-3 bg-light border-start border-success border-3 small text-muted d-flex align-items-center gap-1.5 animate-fade-in">
                                        💡 <b>Correct Answer Key:</b> <span className="text-success fw-bold ms-1">{correctOption?.optionText}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );
            })}

            {!isReviewed && (
                <div className="d-grid mt-5">
                    <button
                        className="btn btn-skyblue btn-lg shadow p-3 text-uppercase tracking-wider fw-bold rounded-3 transition-all transform-hover"
                        onClick={handleManualSubmit}
                        disabled={submitting}
                    >
                        {submitting ? (
                            <div className="d-flex align-items-center justify-content-center gap-2">
                                <span className="spinner-border spinner-border-sm"></span> Submitting Scripts...
                            </div>
                        ) : (
                            'Submit'
                        )}
                    </button>
                </div>
            )}

            <style>{`
                /* Sky Blue Colors Palette */
                .btn-skyblue { background-color: #0ea5e9; color: #fff; border: none; }
                .btn-skyblue:hover { background-color: #0284c7; color: #fff; transform: translateY(-1px); }
                .text-skyblue { color: #0ea5e9 !important; }
                .bg-skyblue { background-color: #0ea5e9 !important; }
                .bg-skyblue-light { background-color: #f0f9ff !important; }
                .bg-dark-skyblue { background-color: #0c4a6e !important; }
                .border-skyblue { border-color: #0ea5e9 !important; }
                .border-skyblue-light { border-color: #e0f2fe !important; }
                .bg-gradient-skyblue-light { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); }
                
                /* Option Cards Design */
                .quiz-option-card { background-color: #ffffff; border-color: #e9ecef; cursor: pointer; }
                .quiz-option-card:hover { background-color: #f8fafc; border-color: #bae6fd; transform: translateX(2px); }
                .bg-success-light { background-color: #eaf7ed !important; }
                .bg-danger-light { background-color: #fdf2f2 !important; }
                .bg-light-muted { background-color: #f8f9fa !important; }
                .opacity-60 { opacity: 0.65; }
                .min-w-140 { min-width: 140px; }
                .cursor-pointer { cursor: pointer; }
                .font-huge { font-size: 5rem; line-height: 1; }
                
                /* Form Control Radio */
                .custom-skyblue-radio:checked { background-color: #0ea5e9; border-color: #0ea5e9; }
                .shadow-inner-skyblue { box-shadow: inset 0 0 4px rgba(14, 165, 233, 0.05); }

                /* Smooth Micro-interactions & Animations */
                .transition-all { transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
                .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
                .animate-pop { animation: popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
                
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(8px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes popIn {
                    0% { transform: scale(0.98); opacity: 0.8; }
                    100% { transform: scale(1); opacity: 1; }
                }
                @keyframes pulseGlow {
                    0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.4); }
                    70% { transform: scale(1.02); box-shadow: 0 0 0 10px rgba(220, 53, 69, 0); }
                    100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(220, 53, 69, 0); }
                }
                .animate-pulse { animation: pulseGlow 1.5s infinite; }
                .transform-hover:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 15px rgba(14,165,233,0.25) !important; }
            `}</style>
        </div>
    );
};

export default StudentQuizPage;