import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createOrganization, orgReset } from '../features/org/orgSlice';
import { Link } from 'react-router-dom';

const CreateOrgPage = () => {
    const [orgName, setOrgName] = useState('');
    const [orgType, setOrgType] = useState('School');
    const [adminEmail, setAdminEmail] = useState('');
    const [submittedEmail, setSubmittedEmail] = useState('');

    const dispatch = useDispatch();
    const { isLoading, isSuccess, isError, message } = useSelector((state) => state.org);

    useEffect(() => {
        if (isSuccess) {
            setOrgName('');
        }
        return () => {
            if (isSuccess) dispatch(orgReset());
        };
    }, [isSuccess, dispatch]);

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmittedEmail(adminEmail);
        const orgData = { name: orgName, type: orgType };
        dispatch(createOrganization({ orgData, adminEmail }));
    };

    return (
        <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#f1f5f9' }}>
            <div className="card p-5 shadow-sm border-0" style={{ width: '450px', backgroundColor: '#ffffff', borderRadius: '16px' }}>
                <div className="text-center mb-4">
                    <h2 className="fw-bold text-dark mb-2" style={{ color: '#0f172a' }}>Setup Organization</h2>
                </div>

                {isSuccess && (
                    <div className="alert border-0 text-center mb-4" style={{ backgroundColor: '#d1fae5', color: '#065f46', borderRadius: '8px' }}>
                        🎉 Organization created! Please check <strong>{submittedEmail}</strong> for your registration link.
                    </div>
                )}

                {isError && (
                    <div className="alert alert-danger">
                        {message && message.includes("allowCredentials") ? "Organization ဆောက်လုပ်ခြင်း မအောင်မြင်ပါ!" : message}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">ORGANIZATION NAME</label>
                        <input
                            type="text"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }}
                            placeholder="e.g. HMI"
                            value={orgName}
                            onChange={(e) => setOrgName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label text-secondary fw-semibold small">ORGANIZATION TYPE</label>
                        <select
                            className="form-select form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }}
                            value={orgType}
                            onChange={(e) => setOrgType(e.target.value)}
                        >
                            <option value="School">School</option>
                            <option value="SingleClass">Single Class</option>
                        </select>
                    </div>

                    <div className="mb-4">
                        <label className="form-label text-secondary fw-semibold small">ADMIN EMAIL ADDRESS</label>
                        <input
                            type="email"
                            className="form-control form-control-lg border shadow-none"
                            style={{ backgroundColor: '#f8fafc', borderColor: '#cbd5e1', borderRadius: '8px', color: '#334155' }}
                            placeholder="admin@example.com"
                            value={adminEmail}
                            onChange={(e) => setAdminEmail(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-lg w-100 text-white fw-bold"
                        style={{ backgroundColor: '#0284c7', borderRadius: '8px', boxShadow: '0 4px 12px rgba(2,132,199,0.2)' }}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <span className="spinner-border spinner-border-sm me-2"></span>
                        ) : "Create Organization"}
                    </button>
                </form>

                <hr className="text-muted opacity-25" />

            </div>
        </div>
    );
};

export default CreateOrgPage;