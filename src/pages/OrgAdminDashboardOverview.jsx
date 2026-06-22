import React, { useState, useEffect } from 'react';

const OrgDashboardOverview = ({ stats }) => {
    const [displayStats, setDisplayStats] = useState(stats);

    useEffect(() => {
        setDisplayStats(stats);
    }, [stats]);

    useEffect(() => {
        const handleRefresh = () => {
            console.log("Overview received refresh event");
            setDisplayStats(stats);
        };

        window.addEventListener('refreshDashboard', handleRefresh);

        return () => {
            window.removeEventListener('refreshDashboard', handleRefresh);
        };
    }, [stats]);

    const getCount = (value) => {
        if (value === undefined || value === null) return 0;
        if (Array.isArray(value)) return value.length;
        if (typeof value === 'number') return value;
        if (typeof value === 'object') {
            if (value.length) return value.length;
            if (value.count) return value.count;
        }
        return Number(value) || 0;
    };

    const totalTeachers = getCount(displayStats?.totalTeachers);
    const totalCourses = getCount(displayStats?.totalCourses);
    const totalBatches = getCount(displayStats?.totalBatches);

    const statCards = [
        { title: 'Total Teachers', value: totalTeachers, icon: '👨‍🏫', bg: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)' },
        { title: 'Total Courses', value: totalCourses, icon: '📚', bg: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' },
        { title: 'Total Batches', value: totalBatches, icon: '📋', bg: 'linear-gradient(135deg, #ea580c 0%, #f97316 100%)' }
    ];

    return (
        <div className="row g-4">
            {statCards.map((card, idx) => (
                <div key={idx} className="col-md-4">
                    <div className="card border-0 shadow-lg rounded-4 overflow-hidden h-100">
                        <div className="card-body p-4">
                            <div className="d-flex justify-content-between align-items-start mb-3">
                                <div className="rounded-3 d-flex align-items-center justify-content-center text-white"
                                    style={{ width: '56px', height: '56px', fontSize: '28px', background: card.bg }}>
                                    {card.icon}
                                </div>
                                <span className="badge bg-light text-dark px-3 py-2 rounded-pill">Total</span>
                            </div>
                            <h2 className="fw-bold mb-1 display-6">{card.value.toLocaleString()}</h2>
                            <p className="text-muted small mb-0">{card.title}</p>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default OrgDashboardOverview;