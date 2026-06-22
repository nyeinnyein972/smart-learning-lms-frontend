import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { login, reset } from '../features/auth/authSlice';

const TeacherLoginPage = () => {
    const { orgSlug } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const { user, isLoading, isSuccess, isError, message } = useSelector((state) => state.auth);

    useEffect(() => {
        if (isSuccess || user) {
            dispatch(reset());
            navigate(`/${orgSlug}/teacher/dashboard`);
        }
    }, [isSuccess, user, navigate, orgSlug, dispatch]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const credentials = { email, password };
        dispatch(login({ orgSlug, credentials }));
    };

    return (
        <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#f8fafc' }}>
            <div className="card p-5 shadow-sm border-0" style={{ width: '420px', backgroundColor: '#ffffff', borderRadius: '16px' }}>

                <div className="text-center mb-4">
                    <span className="badge px-3 py-2 mb-2 text-uppercase font-monospace fw-bold" style={{ backgroundColor: '#d1fae5', color: '#065f46' }}>
                        {orgSlug}
                    </span>
                    <h2 className="fw-bold text-dark mt-2">Teacher Sign In</h2>
                    <p className="text-muted small">Sign in to manage your classes, posts, and monitor student results.</p>
                </div>

                {isError && (
                    <div className="alert border-0 text-center mb-4 fw-medium small" style={{ backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '8px' }}>
                        {message || "Invalid email or password!"}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">EMAIL ADDRESS</label>
                        <input
                            type="email"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155', fontSize: '15px' }}
                            placeholder="teacher@domain.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            autoFocus
                        />
                    </div>

                    <div className="mb-4">
                        <label className="form-label text-secondary fw-bold small tracking-wide">PASSWORD</label>
                        <input
                            type="password"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155', fontSize: '15px' }}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-lg w-100 text-white fw-bold mb-3 transition-all"
                        style={{ backgroundColor: '#0284c7', borderRadius: '8px', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)', fontSize: '16px' }}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span> Sing In...
                            </>
                        ) : (
                            "Sign In"
                        )}
                    </button>

                    <div className="text-center mt-3 pt-2 border-top border-light">
                        <p className="text-secondary small mb-0 mt-2">
                            <span className="fw-bold" style={{ color: '#0284c7' }}>
                                Contact your Org Admin.
                            </span>
                        </p>
                    </div>
                </form>
            </div>

            <style>{`
                .btn:hover:not(:disabled) {
                    transform: translateY(-1px);
                    background-color: #0284c7 !important;
                }
            `}</style>
        </div>
    );
};

export default TeacherLoginPage;