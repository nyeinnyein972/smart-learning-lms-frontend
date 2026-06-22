import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { register, reset } from '../features/auth/authSlice';

const RegisterPage = () => {
    const { orgSlug } = useParams();
    const [searchParams] = useSearchParams();
    const orgId = searchParams.get('orgId');

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('Org_Admin');
    const [image, setImage] = useState(null);

    const { isLoading, isSuccess, isError, message } = useSelector((state) => state.auth);

    useEffect(() => {
        if (isSuccess) {
            setName('');
            setEmail('');
            setPassword('');
            setImage(null)
        }
    }, [isSuccess, navigate, orgSlug, dispatch]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const userData = { name, email, password, role, image };
        dispatch(register({ orgSlug, orgId, userData }));
    };

    return (
        <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#f1f5f9' }}>
            <div className="card p-5 shadow-sm border-0" style={{ width: '480px', backgroundColor: '#ffffff', borderRadius: '16px' }}>
                <div className="text-center mb-4">
                    <span className="badge px-3 py-2 mb-2 text-uppercase font-monospace fw-bold" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>
                        {orgSlug}
                    </span>
                    <h2 className="fw-bold text-dark">Create Admin Account</h2>
                </div>

                {isSuccess && (
                    <div className="alert border-0 text-center mb-4" style={{ backgroundColor: '#d1fae5', color: '#065f46', borderRadius: '8px' }}>
                        🎉 Account Registered Successfully! <br />
                        We have sent a <strong>Workspace Login Link</strong> to your email. Please check your inbox to log in.
                    </div>
                )}

                {isError && (
                    <div className="alert border-0 text-center mb-4" style={{ backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '8px' }}>
                        {message || "Registration failed!"}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">FULL NAME</label>
                        <input type="text" className="form-control border shadow-none" style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', padding: '10px 15px', color: '#334155' }} placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">EMAIL ADDRESS</label>
                        <input type="email" className="form-control border shadow-none" style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', padding: '10px 15px', color: '#334155' }} placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">PASSWORD</label>
                        <input type="password" className="form-control border shadow-none" style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', padding: '10px 15px', color: '#334155' }} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                    </div>

                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">PROFILE IMAGE</label>
                        <input type="file" className="form-control border shadow-none" style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }} accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
                    </div>

                    <button type="submit" className="btn btn-lg w-100 text-white fw-bold mt-3" style={{ backgroundColor: '#0284c7', borderRadius: '8px', boxShadow: '0 4px 12px rgba(2,132,199,0.2)' }} disabled={isLoading}>
                        {isLoading ? <span className="spinner-border spinner-border-sm me-2"></span> : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default RegisterPage;