import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

const getUserEmail = () => {
    try {
        const savedUser = JSON.parse(localStorage.getItem('user'));
        return savedUser?.email || localStorage.getItem('userEmail') || '';
    } catch (e) {
        return localStorage.getItem('userEmail') || '';
    }
};

export const fetchEnrollmentsByCourse = createAsyncThunk('enrollment/fetchByCourse', async ({ orgSlug, courseId }, { rejectWithValue }) => {
    try {
        const response = await API.get(`/enrollments/course/${courseId}`);

        return response.data || [];
    } catch (err) {
        return rejectWithValue(err.response?.data?.message || "Failed to fetch enrollments.");
    }
}
);

export const fetchEnrollmentsByBatch = createAsyncThunk('enrollment/fetchByBatch', async ({ orgSlug, batchId }, { rejectWithValue }) => {
    try {
        const token = localStorage.getItem('token');

        const response = await API.get(`/enrollments/batch/${batchId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        return response.data || [];
    } catch (err) {
        console.error('Fetch enrollments error:', err);
        console.error('Status:', err.response?.status);
        console.error('Data:', err.response?.data);
        return rejectWithValue(err.response?.data?.message || "Failed to fetch enrollments.");
    }
}
);

export const updateEnrollmentStatus = createAsyncThunk('enrollment/updateStatus', async ({ orgSlug, enrollmentId, action, courseId, batchId }, { dispatch, rejectWithValue }) => {
    try {
        const token = localStorage.getItem('token');

        let response;
        let endpoint;

        if (action === 'APPROVE') {
            endpoint = `/enrollments/approve/${enrollmentId}`;
            response = await API.put(endpoint, {}, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
        } else if (action === 'REJECT') {
            endpoint = `/enrollments/reject/${enrollmentId}`;
            response = await API.put(endpoint, {}, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
        } else if (action === 'REMOVE') {
            endpoint = `/enrollments/delete/${enrollmentId}`;
            response = await API.delete(endpoint, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
        } else {
            throw new Error(`Unknown action: ${action}`);
        }

        if (courseId) {
            await dispatch(fetchEnrollmentsByCourse({ orgSlug, courseId }));
        } else if (batchId) {
            await dispatch(fetchEnrollmentsByBatch({ orgSlug, batchId }));
        }

        return {
            success: true,
            message: `Student has been ${action === 'APPROVE' ? 'Approved' : action === 'REJECT' ? 'Rejected' : 'Removed'} successfully.`,
            data: response.data
        };
    } catch (err) {
        console.error(`${action} enrollment error:`, err);
        console.error('Status:', err.response?.status);
        console.error('Data:', err.response?.data);
        return rejectWithValue(err.response?.data?.message || "Action failed.");
    }
}
);

const initialState = {
    enrollments: [],
    isLoading: false,
    error: null,
    notification: { message: '', type: '' }
};

const enrollmentSlice = createSlice({
    name: 'enrollment',
    initialState,
    reducers: {
        clearNotification: (state) => {
            state.notification = { message: '', type: '' };
        },
        clearError: (state) => {
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchEnrollmentsByCourse.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchEnrollmentsByCourse.fulfilled, (state, action) => {
                state.isLoading = false;
                state.enrollments = action.payload;
            })
            .addCase(fetchEnrollmentsByCourse.rejected, (state, action) => {
                state.isLoading = false;
                state.enrollments = [];
                state.error = action.payload;
            })

            .addCase(fetchEnrollmentsByBatch.pending, (state) => {
                state.isLoading = true;
                state.error = null;
                state.notification = { message: '', type: '' };
            })
            .addCase(fetchEnrollmentsByBatch.fulfilled, (state, action) => {
                state.isLoading = false;
                state.enrollments = action.payload || [];
                state.error = null;
            })
            .addCase(fetchEnrollmentsByBatch.rejected, (state, action) => {
                state.isLoading = false;
                state.enrollments = [];
                state.error = action.payload || 'Failed to fetch enrollments';
            })

            .addCase(updateEnrollmentStatus.pending, (state) => {
                state.error = null;
                state.notification = { message: '', type: '' };
            })
            .addCase(updateEnrollmentStatus.fulfilled, (state, action) => {
                state.notification = {
                    message: action.payload.message,
                    type: 'success'
                };
            })
            .addCase(updateEnrollmentStatus.rejected, (state, action) => {
                state.notification = {
                    message: action.payload,
                    type: 'danger'
                };
            });
    }
});

export const { clearNotification, clearError } = enrollmentSlice.actions;
export default enrollmentSlice.reducer;