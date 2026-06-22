import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchStudentProgress = createAsyncThunk('progress/fetchStudentProgress', async (studentId, { rejectWithValue }) => {
  try {
    const response = await API.get(`/progress/student/${studentId}`);
    return response.data || [];
  } catch (error) {
    return rejectWithValue(error.response?.data || 'Failed to load progress matrix.');
  }
}
);

export const markLessonComplete = createAsyncThunk('progress/markLessonComplete', async ({ studentId, lessonId }, { rejectWithValue }) => {
  try {
    await API.post(`/progress/complete?studentId=${studentId}&lessonId=${lessonId}`);
    return { lessonId };
  } catch (error) {
    return rejectWithValue(error.response?.data || 'Failed to log your progress.');
  }
}
);

const progressSlice = createSlice({
  name: 'progress',
  initialState: {
    completedLessonIds: [],
    loading: false,
    completeLoading: false,
    error: null,
  },
  reducers: {
    clearProgressState: (state) => {
      state.completedLessonIds = [];
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStudentProgress.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudentProgress.fulfilled, (state, action) => {
        state.loading = false;
        state.completedLessonIds = action.payload
          .filter(p => p.completed)
          .map(p => p.lesson.id);
      })
      .addCase(fetchStudentProgress.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(markLessonComplete.pending, (state) => {
        state.completeLoading = true;
      })
      .addCase(markLessonComplete.fulfilled, (state, action) => {
        state.completeLoading = false;
        if (!state.completedLessonIds.includes(action.payload.lessonId)) {
          state.completedLessonIds.push(action.payload.lessonId);
        }
      })
      .addCase(markLessonComplete.rejected, (state, action) => {
        state.completeLoading = false;
        alert(action.payload);
      });
  },
});

export const { clearProgressState } = progressSlice.actions;
export default progressSlice.reducer;