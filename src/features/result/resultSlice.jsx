import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchQuizResults = createAsyncThunk('result/fetchQuizResults', async (quizId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/quiz-attempts/results/${quizId}`);
        return response.data; // List<QuizResultDetailDTO>
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch quiz results');
    }
}
);

export const fetchStudentAttempts = createAsyncThunk('result/fetchStudentAttempts', async (studentId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/quiz-attempts/student/${studentId}`);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch student attempts');
    }
}
);

export const fetchAttemptReview = createAsyncThunk('result/fetchAttemptReview', async (attemptId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/quiz-attempts/${attemptId}/review`);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch review');
    }
}
);

const resultSlice = createSlice({
    name: 'result',
    initialState: {
        results: [],
        studentAttempts: [],
        currentReview: null,
        loading: false,
        error: null
    },
    reducers: {
        clearResultState: (state) => {
            state.results = [];
            state.currentReview = null;
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchQuizResults.pending, (state) => { state.loading = true; })
            .addCase(fetchQuizResults.fulfilled, (state, action) => {
                state.loading = false;
                state.results = action.payload;
            })
            .addCase(fetchQuizResults.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(fetchAttemptReview.fulfilled, (state, action) => {
                state.currentReview = action.payload;
            });
    }
});

export const { clearResultState } = resultSlice.actions;
export default resultSlice.reducer;