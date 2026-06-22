import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { login, reset } from '../features/auth/authSlice';

const StudentLoginPage = () => {
    const { orgSlug } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const { user, isLoading, isSuccess, isError, message } = useSelector((state) => state.auth);

    useEffect(() => {
        if (isSuccess || user) {
            dispatch(reset());
            navigate(`/${orgSlug}/student/dashboard`);
        }
    }, [isSuccess, user, navigate, orgSlug, dispatch]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const credentials = { email, password };
        dispatch(login({ orgSlug, credentials }));
    };

    return (
        <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#f1f5f9' }}>
            <div className="card p-5 shadow-sm border-0" style={{ width: '420px', backgroundColor: '#ffffff', borderRadius: '16px' }}>
                <div className="text-center mb-4">
                    <span className="badge px-3 py-2 mb-2 text-uppercase font-monospace fw-bold" style={{ backgroundColor: '#d1fae5', color: '#065f46' }}>
                        {orgSlug}
                    </span>
                    <h2 className="fw-bold text-dark">Student Sign In</h2>
                    <p className="text-muted small">Sign in to access your courses and dashboard</p>
                </div>

                {isError && (
                    <div className="alert border-0 text-center mb-4" style={{ backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '8px' }}>
                        {message || "Invalid email or password!"}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">STUDENT EMAIL</label>
                        <input
                            type="email"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }}
                            placeholder="student@domain.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mb-4">
                        <label className="form-label text-secondary fw-semibold small">PASSWORD</label>
                        <input
                            type="password"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }}
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-lg w-100 text-white fw-bold mb-3"
                        style={{ backgroundColor: '#0284c7', borderRadius: '8px', boxShadow: '0 4px 12px rgba(2,132,199,0.2)' }}
                        disabled={isLoading}
                    >
                        {isLoading ? <span className="spinner-border spinner-border-sm me-2"></span> : "Login"}
                    </button>

                    <div className="text-center mt-3">
                        <p className="text-secondary small mb-0">
                            Don't have an account?{' '}
                            <Link to={`/${orgSlug}/student/register`} className="fw-bold text-decoration-none" style={{ color: '#0284c7' }}>
                                Sign Up Right Now
                            </Link>
                        </p>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StudentLoginPage;