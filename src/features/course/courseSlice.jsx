import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import API from '../../services/api';

const BASE_URL = '/courses';

export const getAllCourses = createAsyncThunk('course/getAll', async (_, thunkAPI) => {
    try {
        const response = await API.get(`${BASE_URL}/all`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const getAllSchoolCourses = createAsyncThunk('course/school/getAll', async (_, thunkAPI) => {
    try {
        const response = await API.get(`${BASE_URL}/school/${orgSlug}/all`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const getCoursesByOrgSlug = createAsyncThunk('course/getByOrgSlug', async (slug, thunkAPI) => {
    try {
        const response = await API.get(`${BASE_URL}/organization/slug/${slug}`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const getCoursesByTeacherEmail = createAsyncThunk('course/getByTeacherEmail', async ({ orgSlug, teacherEmail }, thunkAPI) => {
    try {
        const response = await API.get(`${BASE_URL}/teacher/${orgSlug}/courses`, {
            params: { email: teacherEmail }
        });
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const getCourseById = createAsyncThunk('course/getById', async (id, thunkAPI) => {
    try {
        const response = await API.get(`${BASE_URL}/${id}`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const createCourse = createAsyncThunk('course/create', async (courseData, thunkAPI) => {
    try {
        const response = await API.post(`${BASE_URL}/create`, courseData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const createSchoolCourse = createAsyncThunk('course/school/create', async (courseData, thunkAPI) => {
    try {
        const response = await API.post(`${BASE_URL}/school/${orgSlug}/create`, courseData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const updateCourse = createAsyncThunk('course/update', async ({ id, courseData }, thunkAPI) => {
    try {
        const response = await API.put(`${BASE_URL}/update/${id}`, courseData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const deleteCourse = createAsyncThunk('course/delete', async (id, thunkAPI) => {
    try {
        await API.delete(`${BASE_URL}/delete/${id}`);
        return id;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const getCourseContents = createAsyncThunk('course/getContents', async (courseId, thunkAPI) => {
    try {
        const response = await API.get(`${BASE_URL}/${courseId}/contents`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

const initialState = {
    courses: [],
    currentCourse: null,
    courseContents: [],
    teacherCourses: [],
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const courseSlice = createSlice({
    name: 'course',
    initialState,
    reducers: {
        courseReset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        },
        clearCurrentCourse: (state) => {
            state.currentCourse = null;
            state.courseContents = [];
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getAllCourses.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getAllCourses.fulfilled, (state, action) => {
                state.isLoading = false;
                state.courses = action.payload;
            })
            .addCase(getAllCourses.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(getCoursesByTeacherEmail.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getCoursesByTeacherEmail.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.teacherCourses = action.payload;
                state.isError = false;
                state.message = '';
            })
            .addCase(getCoursesByTeacherEmail.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
                state.teacherCourses = [];
            })

            .addCase(getCoursesByOrgSlug.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getCoursesByOrgSlug.fulfilled, (state, action) => {
                state.isLoading = false;
                state.courses = action.payload;
            })
            .addCase(getCoursesByOrgSlug.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(getCourseById.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getCourseById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.currentCourse = action.payload;
            })
            .addCase(getCourseById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createCourse.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(createCourse.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.courses.push(action.payload);
            })
            .addCase(createCourse.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateCourse.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(updateCourse.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.courses = state.courses.map((c) =>
                    c.id === action.payload.id ? action.payload : c
                );
                if (state.currentCourse && state.currentCourse.id === action.payload.id) {
                    state.currentCourse = action.payload;
                }
            })
            .addCase(updateCourse.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteCourse.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteCourse.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.courses = state.courses.filter((c) => c.id !== action.payload);
            })
            .addCase(deleteCourse.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(getCourseContents.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getCourseContents.fulfilled, (state, action) => {
                state.isLoading = false;
                state.courseContents = action.payload;
            })
            .addCase(getCourseContents.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { courseReset, clearCurrentCourse } = courseSlice.actions;
export default courseSlice.reducer;