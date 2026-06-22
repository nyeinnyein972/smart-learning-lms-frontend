import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchAssignmentsByCourse = createAsyncThunk('submission/fetchAssignmentsByCourse', async (courseId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/posts/course/${courseId}`);
        const postsList = response.data || [];

        const assignmentsOnly = postsList
            .filter(post => post.type === 'Assignment' && post.assignment)
            .map(post => post.assignment);

        return assignmentsOnly;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch assignments');
    }
}
);

export const fetchSubmissionsByAssignment = createAsyncThunk('submission/fetchSubmissionsByAssignment', async (assignmentId, { rejectWithValue }) => {
    try {
        const response = await API.get(
            `/submissions/assignment/${assignmentId}/overview`
        );
        return response.data;
    } catch (error) {
        return rejectWithValue(
            error.response?.data ||
            'Failed to fetch submissions'
        );
    }
}
);

export const gradeSubmission = createAsyncThunk('submission/gradeSubmission', async ({ submissionId, marks, feedback }, { rejectWithValue }) => {
    try {
        const response = await API.put(`/submissions/grade/${submissionId}?marks=${marks}&feedback=${encodeURIComponent(feedback)}`);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to grade submission');
    }
}
);

const submissionSlice = createSlice({
    name: 'submission',

    initialState: {
        assignments: [],
        submissions: [],
        loading: false,
        error: null,
        selectedAssignment: null
    },
    reducers: {
        clearSubmissionState: (state) => {
            state.submissions = [];
            state.assignments = [];
            state.error = null;
        },
        setSelectedAssignment: (state, action) => {
            state.selectedAssignment = action.payload;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchAssignmentsByCourse.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.assignments = [];
                state.submissions = [];
            })
            .addCase(fetchAssignmentsByCourse.fulfilled, (state, action) => {
                state.loading = false;
                state.assignments = action.payload;
            })
            .addCase(fetchAssignmentsByCourse.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(fetchSubmissionsByAssignment.pending, (state) => {
                state.loading = true;
                state.error = null;
                state.submissions = [];
            })
            .addCase(fetchSubmissionsByAssignment.fulfilled, (state, action) => {
                state.loading = false;
                state.submissions = action.payload;
            })
            .addCase(fetchSubmissionsByAssignment.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(gradeSubmission.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(gradeSubmission.fulfilled, (state, action) => {
                state.loading = false;
                const updatedSubmission = action.payload;
                state.submissions = state.submissions.map((sub) => {
                    if (sub.submissionId === updatedSubmission.id) {
                        return {
                            ...sub,
                            marks: updatedSubmission.marks,
                            feedback: updatedSubmission.feedback,
                            gradedAt: updatedSubmission.gradedAt,
                            status: 'Graded'
                        };
                    }
                    return sub;
                });
            })
            .addCase(gradeSubmission.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || 'Failed to grade submission';
            });
    }
});

export const { clearSubmissionState } = submissionSlice.actions;
export default submissionSlice.reducer;