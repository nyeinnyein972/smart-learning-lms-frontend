import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchQuizzes, createQuiz, deleteQuiz, updateQuiz, clearQuizStatus } from '../features/quiz/quizSlice';

const QuizManagementPage = () => {
    const dispatch = useDispatch();

    const { user } = useSelector((state) => state.auth);
    const { quizzes, loading, actionLoading, error, successMessage } = useSelector((state) => state.quiz);

    const [title, setTitle] = useState('');
    const [duration, setDuration] = useState('30'); //30 mins
    const [questions, setQuestions] = useState([]);
    const [editingQuizId, setEditingQuizId] = useState(null);

    useEffect(() => {
        if (user && user.id) {
            dispatch(fetchQuizzes(user.id));
        }
    }, [dispatch, user]);

    useEffect(() => {
        if (successMessage || error) {
            const timer = setTimeout(() => dispatch(clearQuizStatus()), 5000);
            return () => clearTimeout(timer);
        }
    }, [successMessage, error, dispatch]);

    const calculateTotalMarks = () => {
        return questions.reduce((sum, q) => sum + (parseInt(q.marks) || 0), 0);
    };

    const handleResetForm = () => {
        setTitle('');
        setDuration('30');
        setQuestions([]);
        setEditingQuizId(null);
    };

    const handleEditClick = (quizItem) => {
        setEditingQuizId(quizItem.id);
        setTitle(quizItem.title);
        setDuration(quizItem.duration.toString());

        if (quizItem.questions) {
            const formattedQuestions = quizItem.questions.map(q => ({
                id: q.id,
                questionText: q.questionText || '',
                questionType: q.questionType || 'MCQ',
                marks: q.marks || 1,
                options: q.options ? q.options.map(opt => ({
                    id: opt.id,
                    optionText: opt.optionText || '',
                    isCorrect: Boolean(opt.isCorrect)
                })) : []
            }));
            setQuestions(formattedQuestions);
        } else {
            setQuestions([]);
        }
    };

    const handleAddQuestion = () => {
        const newQuestion = {
            questionText: '',
            questionType: 'MCQ',
            marks: 1,
            options: [
                { optionText: '', isCorrect: true },
                { optionText: '', isCorrect: false }
            ]
        };
        setQuestions([...questions, newQuestion]);
    };

    const handleRemoveQuestion = (qIndex) => {
        const updated = questions.filter((_, idx) => idx !== qIndex);
        setQuestions(updated);
    };

    const handleQuestionChange = (qIndex, field, value) => {
        const updatedQuestions = [...questions];
        updatedQuestions[qIndex][field] = value;

        if (field === 'questionType' && value === 'TRUE_FALSE') {
            updatedQuestions[qIndex].options = [
                { optionText: 'True', isCorrect: true },
                { optionText: 'False', isCorrect: false }
            ];
        } else if (field === 'questionType' && value === 'MCQ') {
            updatedQuestions[qIndex].options = [
                { optionText: '', isCorrect: true },
                { optionText: '', isCorrect: false }
            ];
        }
        setQuestions(updatedQuestions);
    };

    const handleAddOption = (qIndex) => {
        const updatedQuestions = [...questions];
        updatedQuestions[qIndex].options.push({ optionText: '', isCorrect: false });
        setQuestions(updatedQuestions);
    };

    const handleRemoveOption = (qIndex, oIndex) => {
        const updatedQuestions = [...questions];
        if (updatedQuestions[qIndex].options.length > 2) {
            updatedQuestions[qIndex].options = updatedQuestions[qIndex].options.filter((_, idx) => idx !== oIndex);
            setQuestions(updatedQuestions);
        }
    };

    const handleOptionTextChange = (qIndex, oIndex, textValue) => {
        const updatedQuestions = [...questions];
        updatedQuestions[qIndex].options[oIndex].optionText = textValue;
        setQuestions(updatedQuestions);
    };

    const handleSelectCorrectOption = (qIndex, oIndex) => {
        const updatedQuestions = [...questions];
        updatedQuestions[qIndex].options = updatedQuestions[qIndex].options.map((opt, idx) => ({
            ...opt,
            isCorrect: idx === oIndex
        }));
        setQuestions(updatedQuestions);
    };

    const handleSubmitQuizTemplate = (e) => {
        e.preventDefault();

        if (!title.trim()) {
            alert("Please enter a Quiz Title.");
            return;
        }

        if (questions.length === 0) {
            alert("Please add at least one question to this quiz.");
            return;
        }

        for (let i = 0; i < questions.length; i++) {
            const q = questions[i];
            if (!q.questionText.trim()) {
                alert(`Question ${i + 1} text cannot be empty!`);
                return;
            }

            let hasCorrectAnswer = false;
            for (let j = 0; j < q.options.length; j++) {
                const opt = q.options[j];
                if (!opt.optionText.trim()) {
                    alert(`Option ${j + 1} in Question ${i + 1} cannot be empty!`);
                    return;
                }
                if (opt.isCorrect) hasCorrectAnswer = true;
            }

            if (!hasCorrectAnswer) {
                alert(`Please select a correct answer for Question ${i + 1}.`);
                return;
            }
        }

        const fullQuizPayload = {
            title: title.trim(),
            duration: Number(duration) || 0,
            totalMarks: Number(calculateTotalMarks()),
            createdBy: user && user.id ? { id: user.id } : null,
            questions: questions.map(q => ({
                id: q.id || null,
                questionText: q.questionText.trim(),
                questionType: q.questionType,
                marks: Number(q.marks) || 1,
                options: q.options.map(opt => ({
                    id: opt.id || null,
                    optionText: opt.optionText.trim(),
                    isCorrect: Boolean(opt.isCorrect)
                }))
            }))
        };

        if (editingQuizId) {
            dispatch(updateQuiz({ quizId: editingQuizId, quizData: fullQuizPayload })).then((res) => {
                if (!res.error) {
                    alert("Quiz Template updated successfully!");
                    handleResetForm();
                } else {
                    alert(`Error: ${res.payload || "Forbidden or Server Error (403/500)"}`);
                }
            });
        } else {
            dispatch(createQuiz(fullQuizPayload)).then((res) => {
                if (!res.error) {
                    alert("Quiz Template created successfully!");
                    handleResetForm();
                } else {
                    alert(`Error: ${res.payload || "Forbidden or Server Error (403/500)"}`);
                }
            });
        }
    };

    return (
        <div className="container-fluid py-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>

            <div className="row g-4">
                <div className="col-lg-8">
                    <div className="card border-0 rounded-4 shadow-sm bg-white overflow-hidden mb-4">
                        <div className="p-4 text-white d-flex justify-content-between align-items-center"
                            style={{ background: editingQuizId ? 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)' : 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' }}>
                            <div>
                                <h4 className="fw-bold m-0">
                                    {editingQuizId ? 'Edit Quiz Template' : 'Create Quiz Template'}
                                </h4>
                                <p className="small text-white-50 m-0 mt-1">
                                    {editingQuizId ? `Modifying Quiz template ID: ${editingQuizId}` : 'Design quiz forms to be published into Course Feeds anytime.'}
                                </p>
                            </div>
                            {editingQuizId && (
                                <button
                                    type="button"
                                    className="btn btn-sm btn-light fw-bold text-dark rounded-3 px-3"
                                    onClick={handleResetForm}
                                >
                                    Cancel Edit
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSubmitQuizTemplate} className="card-body p-4">
                            <div className="bg-light p-3 rounded-4 border border-light mb-4 row g-3">
                                <div className="col-md-6">
                                    <label className="form-label fw-bold text-dark small">Quiz Form Title</label>
                                    <input
                                        type="text"
                                        className="form-content form-control border-0 p-3 shadow-none bg-white"
                                        style={{ borderRadius: '12px', fontSize: '14px' }}
                                        placeholder="e.g., Quiz 1: Java OOP Fundamentals"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="col-md-3">
                                    <label className="form-label fw-bold text-dark small">Duration (Minutes)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="form-content form-control border-0 p-3 shadow-none bg-white"
                                        style={{ borderRadius: '12px', fontSize: '14px' }}
                                        placeholder="e.g., 30 (0 = No Limit)"
                                        value={duration}
                                        onChange={(e) => setDuration(e.target.value)}
                                    />
                                    <div className="form-text small text-muted px-1 mt-1">
                                        {duration === '0' || duration === '' ? '⏳ No Time Limit' : `⏱️ Ends in ${duration} mins`}
                                    </div>
                                </div>
                                <div className="col-md-3 text-center d-flex flex-column justify-content-center">
                                    <span className="fw-bold text-muted small uppercase tracking-wide">Total Marks</span>
                                    <h2 className="fw-extrabold m-0 mt-1" style={{ color: '#0284c7' }}>
                                        {calculateTotalMarks()}
                                    </h2>
                                </div>
                            </div>

                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h5 className="fw-bold text-dark m-0">✏️ Questions List</h5>
                                <button
                                    type="button"
                                    className="btn text-white px-3 py-2 fw-bold d-flex align-items-center gap-2"
                                    style={{ backgroundColor: '#0284c7', borderRadius: '10px', fontSize: '14px', boxShadow: '0 4px 12px rgba(2,132,199,0.15)' }}
                                    onClick={handleAddQuestion}
                                >
                                    ➕ Add Question
                                </button>
                            </div>

                            {questions.length === 0 ? (
                                <div className="text-center py-5 border border-dashed rounded-4 bg-light mb-4">
                                    <p className="text-muted m-0">No questions added yet. Click "+ Add Question" to start building your quiz structure.</p>
                                </div>
                            ) : (
                                questions.map((q, qIndex) => (
                                    <div key={qIndex} className="card border rounded-4 shadow-none p-3 mb-4 bg-white position-relative hover-shadow"
                                        style={{ transition: 'all 0.2s ease' }}>

                                        <button
                                            type="button"
                                            className="btn-close position-absolute top-0 end-0 m-3 shadow-none"
                                            style={{ fontSize: '12px' }}
                                            onClick={() => handleRemoveQuestion(qIndex)}
                                        ></button>

                                        <span className="badge position-absolute top-0 start-0 m-3 fw-bold px-2 py-1"
                                            style={{ backgroundColor: '#d1fae5', color: '#065f46', borderRadius: '6px', fontSize: '11px' }}>
                                            Q - {qIndex + 1}
                                        </span>

                                        <div className="row g-3 mt-2">
                                            <div className="col-12">
                                                <label className="form-label fw-semibold text-muted small">Question Text</label>
                                                <textarea
                                                    rows="2"
                                                    className="form-control border-0 p-3 shadow-none"
                                                    style={{ backgroundColor: '#f8fafc', borderRadius: '12px', fontSize: '14px' }}
                                                    placeholder="Type question content here..."
                                                    value={q.questionText}
                                                    onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)}
                                                />
                                            </div>

                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted small">Question Format Type</label>
                                                <select
                                                    className="form-select border-0 p-3 shadow-none"
                                                    style={{ backgroundColor: '#f8fafc', borderRadius: '12px', fontSize: '14px' }}
                                                    value={q.questionType}
                                                    onChange={(e) => handleQuestionChange(qIndex, 'questionType', e.target.value)}
                                                >
                                                    <option value="MCQ">Multiple Choice (MCQ)</option>
                                                    <option value="TRUE_FALSE">True / False</option>
                                                </select>
                                            </div>
                                            <div className="col-md-6">
                                                <label className="form-label fw-semibold text-muted small">Points / Marks</label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    className="form-control border-0 p-3 shadow-none"
                                                    style={{ backgroundColor: '#f8fafc', borderRadius: '12px', fontSize: '14px' }}
                                                    value={q.marks}
                                                    onChange={(e) => handleQuestionChange(qIndex, 'marks', e.target.value)}
                                                />
                                            </div>

                                            <div className="col-12 mt-3 pt-2 border-top border-light">
                                                <div className="d-flex justify-content-between align-items-center mb-2">
                                                    <span className="small text-dark fw-bold">💡 Options Setup:</span>
                                                    {q.questionType === 'MCQ' && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm border-0 fw-bold p-0 px-2"
                                                            style={{ color: '#0284c7', fontSize: '12px' }}
                                                            onClick={() => handleAddOption(qIndex)}
                                                        >
                                                            ➕ Add Option
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="row g-2">
                                                    {q.options.map((opt, oIndex) => (
                                                        <div key={oIndex} className="col-12 d-flex align-items-center gap-2">
                                                            <div className="form-check m-0 px-2">
                                                                <input
                                                                    className="form-check-input shadow-none cursor-pointer"
                                                                    type="radio"
                                                                    style={{ transform: 'scale(1.25)', accentColor: '#0284c7' }}
                                                                    name={`correct-radio-q-${qIndex}`}
                                                                    checked={opt.isCorrect}
                                                                    onChange={() => handleSelectCorrectOption(qIndex, oIndex)}
                                                                />
                                                            </div>

                                                            <input
                                                                type="text"
                                                                className="form-control border-0 px-3 py-2 shadow-none"
                                                                style={{
                                                                    backgroundColor: '#f1f5f9',
                                                                    borderRadius: '10px',
                                                                    fontSize: '13px',
                                                                    border: opt.isCorrect ? '1.5px solid #7dd3fc' : 'none'
                                                                }}
                                                                disabled={q.questionType === 'TRUE_FALSE'}
                                                                placeholder={`Alternative ${oIndex + 1} text string`}
                                                                value={opt.optionText}
                                                                onChange={(e) => handleOptionTextChange(qIndex, oIndex, e.target.value)}
                                                            />

                                                            {q.questionType === 'MCQ' && q.options.length > 2 && (
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm text-danger border-0 p-1 px-2"
                                                                    onClick={() => handleRemoveOption(qIndex, oIndex)}
                                                                >
                                                                    🗑️
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}

                            <div className="pt-3 border-top d-flex justify-content-end gap-2">
                                <button
                                    type="submit"
                                    className="btn text-white px-5 py-3 fw-bold shadow-sm"
                                    style={{
                                        backgroundColor: editingQuizId ? '#0ea5e9' : '#0284c7',
                                        borderRadius: '12px',
                                        fontSize: '15px',
                                        boxShadow: '0 4px 12px rgba(2,132,199,0.2)'
                                    }}
                                    disabled={actionLoading}
                                >
                                    {actionLoading ? (
                                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                    ) : editingQuizId ? '💾 Update Quiz Template' : '💾 Save Quiz Template'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="col-lg-4">
                    <div className="card border-0 rounded-4 shadow-sm bg-white overflow-hidden p-4">
                        <h5 className="fw-bold mb-3 text-dark">📋 All Quiz Templates</h5>

                        {loading ? (
                            <div className="text-center py-4">
                                <div className="spinner-border" style={{ color: '#0284c7' }} role="status"></div>
                            </div>
                        ) : quizzes.length === 0 ? (
                            <div className="text-center py-4 rounded-4 bg-light border">
                                <p className="small text-muted m-0">No saved drafts yet.</p>
                            </div>
                        ) : (
                            <div className="d-flex flex-column gap-2" style={{ maxHeight: '550px', overflowY: 'auto' }}>
                                {quizzes.map((quizItem) => (
                                    <div
                                        key={quizItem.id}
                                        className={`p-3 border rounded-4 d-flex justify-content-between align-items-center bg-light ${editingQuizId === quizItem.id ? 'border-primary shadow-sm bg-white' : ''}`}
                                        style={editingQuizId === quizItem.id ? { borderLeft: '5px solid #0284c7' } : {}}
                                    >
                                        <div style={{ maxWidth: '70%' }}>
                                            <h6 className="fw-bold m-0 text-truncate" style={{ fontSize: '14px', color: '#1e293b' }}>
                                                {quizItem.title}
                                            </h6>
                                            <div className="d-flex gap-2 mt-1 align-items-center flex-wrap" style={{ fontSize: '11px' }}>
                                                <span className="text-muted">⏱️ {quizItem.duration === 0 ? 'No Limit' : `${quizItem.duration}m`}</span>
                                                <span className="fw-bold" style={{ color: '#0284c7' }}>🎯 Marks: {quizItem.totalMarks}</span>
                                                <span className="badge bg-secondary rounded-pill">ID: {quizItem.id}</span>
                                            </div>
                                        </div>

                                        <div className="d-flex gap-1">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary border-0 p-2"
                                                style={{ borderRadius: '8px' }}
                                                title="Edit Template"
                                                onClick={() => handleEditClick(quizItem)}
                                            >
                                                ✏️
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-danger border-0 p-2"
                                                style={{ borderRadius: '8px' }}
                                                title="Delete Template"
                                                onClick={() => {
                                                    if (window.confirm(`Are you sure you want to delete template "${quizItem.title}"?`)) {
                                                        dispatch(deleteQuiz(quizItem.id));
                                                    }
                                                }}
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuizManagementPage;