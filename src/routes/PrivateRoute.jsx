import { Navigate, useParams, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const PrivateRoute = ({ children }) => {
    const { user } = useSelector((state) => state.auth);
    const { orgSlug } = useParams();
    const location = useLocation();

    if (!user) {
        let redirectPath = `/${orgSlug}/login`;

        if (location.pathname.includes('/student/')) {
            redirectPath = `/${orgSlug}/student/login`;
        } else if (location.pathname.includes('/teacher/')) {
            redirectPath = `/${orgSlug}/teacher/login`;
        }

        return <Navigate to={redirectPath} replace />;
    }

    return children;
};

export default PrivateRoute;