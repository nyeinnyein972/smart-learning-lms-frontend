import React from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CreateOrgPage from './pages/CreateOrgPage';
import PrivateRoute from './routes/PrivateRoute';
import { useSelector } from 'react-redux';
import SingleClassDashboard from './pages/SingleClassDashboard';
import CourseStructurePage from './pages/CourseStructurePage';
import NotificationHandler from './components/NotificationHandler';
import StudentDashboard from './pages/StudentDashboard';
import StudentLoginPage from './pages/StudentLoginPage';
import StudentRegisterPage from './pages/StudentRegisterPage';
import StudentCourseView from './pages/StudentCourseView';
import StudentQuizPage from './pages/StudentQuizPage';
import OrgAdminDashboard from './pages/OrgAdminDashboard';
import TeacherLoginPage from './pages/TeacherLoginPage';
import TeacherDashboard from './pages/TeacherDashboard';
import OrgCourseStructurePage from './pages/OrgCourseStructurePage';

const AdminGateway = () => {
    const { orgSlug } = useParams();
    const { user } = useSelector((state) => state.auth);

    if (!user) {
        return <Navigate to={`/${orgSlug}/login`} replace />;
    }

    if (user.role === 'STUDENT') {
        return <Navigate to={`/${orgSlug}/student/dashboard`} replace />;
    }

    const currentOrgType = (user.orgType || user.org_type || '').toString().trim();
    console.log("Current User OrgType is:", currentOrgType);

    switch (currentOrgType) {
        case 'SingleClass':
            return <SingleClassDashboard />;
        case 'School':
            return <OrgAdminDashboard />;
        default:
            return (
                <div style={{ padding: '50px', textAlign: 'center' }}>
                    <h2 className="text-warning">⚠️ Organization Type Mismatch</h2>
                </div>
            );
    }
};

const StudentGateway = () => {
    const { orgSlug } = useParams();
    const { user } = useSelector((state) => state.auth);

    if (!user) {
        return <Navigate to={`/${orgSlug}/student/login`} replace />;
    }

    if (user.role === 'Org_Admin' || user.role === 'Teacher') {
        return <Navigate to={`/${orgSlug}/admin`} replace />;
    }

    return <StudentDashboard />;
};

function App() {
    return (
        <>

            <NotificationHandler />

            <Routes>
                {/* default path */}
                <Route path="/" element={<Navigate to="/admin/org/create" />} />
                <Route path="/admin/org/create" element={<CreateOrgPage />} />

                <Route path="/:orgSlug/login" element={<LoginPage />} />
                <Route path="/:orgSlug/register" element={<RegisterPage />} />
                <Route path="/:orgSlug/student/register" element={<StudentRegisterPage />} />
                <Route path="/:orgSlug/student/login" element={<StudentLoginPage />} />
                <Route path="/:orgSlug/teacher/login" element={<TeacherLoginPage />} />

                <Route
                    path="/:orgSlug/admin"
                    element={
                        <PrivateRoute>
                            <AdminGateway />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="/:orgSlug/teacher/dashboard"
                    element={
                        <PrivateRoute>
                            <TeacherDashboard />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="/:orgSlug/student/dashboard"
                    element={
                        <PrivateRoute>
                            <StudentGateway />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="/:orgSlug/courses/:courseId/contents"
                    element={
                        <PrivateRoute>
                            <CourseStructurePage />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="/:orgSlug/org/courses/:courseId/contents"
                    element={
                        <PrivateRoute>
                            <OrgCourseStructurePage />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="/:orgSlug/student/courses/:courseId/learn"
                    element={
                        <StudentCourseView />
                    }
                />

                <Route
                    path="/student/quiz/:quizId"
                    element={
                        <StudentQuizPage />
                    }
                />


                <Route path="*" element={
                    <div style={{ padding: '50px', textAlign: 'center' }}>
                        <h2 className="text-danger">404 - Page Not Found</h2>
                        <p>The requested organization page does not exist or the path is incorrect.</p>
                    </div>
                } />
            </Routes>

        </>
    );
}

export default App;