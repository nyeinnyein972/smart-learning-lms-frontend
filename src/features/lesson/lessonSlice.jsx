import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const BASE_URL = 'http://localhost:8080/api/lessons';

export const getLessonsBySection = createAsyncThunk('lesson/getBySection', async (sectionId, thunkAPI) => {
    try {
        const response = await axios.get(`${BASE_URL}/section/${sectionId}`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const createLesson = createAsyncThunk('lesson/create', async (lessonData, thunkAPI) => {
    try {
        const response = await axios.post(`${BASE_URL}/create`, lessonData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const updateLesson = createAsyncThunk('lesson/update', async ({ id, lessonData }, thunkAPI) => {
    try {
        const response = await axios.put(`${BASE_URL}/update/${id}`, lessonData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const deleteLesson = createAsyncThunk('lesson/delete', async (id, thunkAPI) => {
    try {
        await axios.delete(`${BASE_URL}/delete/${id}`);
        return id;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

const initialState = {
    lessons: [],
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const lessonSlice = createSlice({
    name: 'lesson',
    initialState,
    reducers: {
        lessonReset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        },
        clearLessons: (state) => {
            state.lessons = [];
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getLessonsBySection.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getLessonsBySection.fulfilled, (state, action) => {
                state.isLoading = false;
                state.lessons = action.payload;
            })
            .addCase(getLessonsBySection.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createLesson.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(createLesson.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.lessons.push(action.payload);
            })
            .addCase(createLesson.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateLesson.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(updateLesson.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.lessons = state.lessons.map((les) =>
                    les.id === action.payload.id ? action.payload : les
                );
            })
            .addCase(updateLesson.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteLesson.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteLesson.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.lessons = state.lessons.filter((les) => les.id !== action.payload);
            })
            .addCase(deleteLesson.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { lessonReset, clearLessons } = lessonSlice.actions;
export default lessonSlice.reducer;