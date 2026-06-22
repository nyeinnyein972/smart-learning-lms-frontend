import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { register, reset } from '../features/auth/authSlice';

const StudentRegisterPage = () => {
    const { orgSlug } = useParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const { isLoading, isSuccess, isError, message } = useSelector((state) => state.auth);

    useEffect(() => {
        if (isSuccess) {
            dispatch(reset());
            alert("Registration successful! Please check your email to verify your account.");
            navigate(`/${orgSlug}/student/login`);
        }
    }, [isSuccess, navigate, orgSlug, dispatch]);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImage(file);
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const userData = {
            name,
            email,
            password,
            role: 'Student',
            image
        };

        dispatch(register({ orgSlug, orgId: 0, userData }));
    };

    return (
        <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center py-5" style={{ backgroundColor: '#f1f5f9' }}>
            <div className="card p-5 shadow-sm border-0" style={{ width: '450px', backgroundColor: '#ffffff', borderRadius: '16px' }}>
                <div className="text-center mb-4">
                    <span className="badge px-3 py-2 mb-2 text-uppercase font-monospace fw-bold" style={{ backgroundColor: '#d1fae5', color: '#065f46' }}>
                        {orgSlug}
                    </span>
                    <h2 className="fw-bold text-dark">Student Sign Up</h2>
                    <p className="text-muted small">Create your student account to get started</p>
                </div>

                {isError && (
                    <div className="alert border-0 text-center mb-4" style={{ backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '8px' }}>
                        {message || "Registration failed! Please try again."}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="text-center mb-4">
                        <div className="position-relative d-inline-block">
                            <div className="rounded-circle overflow-hidden border" style={{ width: '90px', height: '90px', backgroundColor: '#f8fafc', borderColor: '#cbd5e1' }}>
                                {imagePreview ? (
                                    <img src={imagePreview} alt="Preview" className="w-100 h-100 object-fit-cover" />
                                ) : (
                                    <div className="w-100 h-100 d-flex align-items-center justify-content-center text-secondary small">
                                        No Image
                                    </div>
                                )}
                            </div>
                            <label htmlFor="student-image" className="position-absolute bottom-0 end-0 bg-primary text-white rounded-circle d-flex align-items-center justify-content-center shadow" style={{ width: '28px', height: '28px', cursor: 'pointer', backgroundColor: '#0284c7' }}>
                                <span style={{ fontSize: '14px', fontWeight: 'bold' }}>+</span>
                            </label>
                            <input
                                type="file"
                                id="student-image"
                                accept="image/*"
                                className="d-none"
                                onChange={handleImageChange}
                            />
                        </div>
                        <div className="text-secondary fw-semibold small mt-1">PROFILE PICTURE</div>
                    </div>

                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">FULL NAME</label>
                        <input
                            type="text"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }}
                            placeholder="John Doe"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">EMAIL ADDRESS</label>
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
                        {isLoading ? <span className="spinner-border spinner-border-sm me-2"></span> : "Register Now"}
                    </button>

                    <div className="text-center mt-3">
                        <p className="text-secondary small mb-0">
                            Already have an account?{' '}
                            <Link to={`/${orgSlug}/student/login`} className="fw-bold text-decoration-none" style={{ color: '#0284c7' }}>
                                Sign In
                            </Link>
                        </p>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StudentRegisterPage;