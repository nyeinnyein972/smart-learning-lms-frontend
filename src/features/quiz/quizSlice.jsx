import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchQuizzes = createAsyncThunk('quiz/fetchQuizzesByUser', async (userId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/quizzes/user/${userId}`);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch quizzes');
    }
}
);

export const createQuiz = createAsyncThunk('quiz/createQuiz', async (quizData, { rejectWithValue }) => {
    try {
        const response = await API.post('/quizzes/create', quizData);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to create quiz');
    }
}
);

export const updateQuiz = createAsyncThunk('quiz/updateQuiz', async ({ quizData, quizId }, { rejectWithValue }) => {
    try {
        const response = await API.put(`/quizzes/update/${quizId}`, quizData);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to update quiz');
    }
}
);

export const deleteQuiz = createAsyncThunk('quiz/deleteQuiz', async (quizId, { rejectWithValue }) => {
    try {
        await API.delete(`/quizzes/delete/${quizId}`);
        return quizId;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to delete quiz');
    }
}
);

const quizSlice = createSlice({
    name: 'quiz',
    initialState: {
        quizzes: [],
        loading: false,
        actionLoading: false,
        error: null,
        successMessage: null
    },
    reducers: {
        clearQuizStatus: (state) => {
            state.error = null;
            state.successMessage = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchQuizzes.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchQuizzes.fulfilled, (state, action) => {
                state.loading = false;
                state.quizzes = action.payload;
            })
            .addCase(fetchQuizzes.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(createQuiz.pending, (state) => {
                state.actionLoading = true;
                state.error = null;
                state.successMessage = null;
            })
            .addCase(createQuiz.fulfilled, (state, action) => {
                state.actionLoading = false;
                state.quizzes = [action.payload, ...state.quizzes];
                state.successMessage = 'Quiz template created successfully!';
            })
            .addCase(createQuiz.rejected, (state, action) => {
                state.actionLoading = false;
                state.error = action.payload;
            })

            .addCase(updateQuiz.pending, (state) => {
                state.actionLoading = true;
                state.error = null;
                state.successMessage = null;
            })
            .addCase(updateQuiz.fulfilled, (state, action) => {
                state.actionLoading = false;
                state.quizzes = state.quizzes.map((q) =>
                    q.id === action.payload.id ? action.payload : q
                );
                state.successMessage = 'Quiz template updated successfully!';
            })
            .addCase(updateQuiz.rejected, (state, action) => {
                state.actionLoading = false;
                state.error = action.payload;
            })

            .addCase(deleteQuiz.pending, (state) => {
                state.actionLoading = true;
            })
            .addCase(deleteQuiz.fulfilled, (state, action) => {
                state.actionLoading = false;
                state.quizzes = state.quizzes.filter(q => q.id !== action.payload);
                state.successMessage = 'Quiz template deleted successfully!';
            })
            .addCase(deleteQuiz.rejected, (state, action) => {
                state.actionLoading = false;
                state.error = action.payload;
            });
    }
});

export const { clearQuizStatus } = quizSlice.actions;
export default quizSlice.reducer;