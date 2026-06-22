import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const BASE_URL = 'http://localhost:8080/api/sections';

export const getSectionsByCourse = createAsyncThunk('section/getByCourse', async (courseId, thunkAPI) => {
    try {
        const response = await axios.get(`${BASE_URL}/course/${courseId}`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const createSection = createAsyncThunk('section/create', async (sectionData, thunkAPI) => {
    try {
        const response = await axios.post(`${BASE_URL}/create`, sectionData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const updateSection = createAsyncThunk('section/update', async ({ id, sectionData }, thunkAPI) => {
    try {
        const response = await axios.put(`${BASE_URL}/update/${id}`, sectionData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const deleteSection = createAsyncThunk('section/delete', async (id, thunkAPI) => {
    try {
        await axios.delete(`${BASE_URL}/delete/${id}`);
        return id;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

const initialState = {
    sections: [],
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const sectionSlice = createSlice({
    name: 'section',
    initialState,
    reducers: {
        sectionReset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        },
        clearSections: (state) => {
            state.sections = [];
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getSectionsByCourse.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getSectionsByCourse.fulfilled, (state, action) => {
                state.isLoading = false;
                state.sections = action.payload;
            })
            .addCase(getSectionsByCourse.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createSection.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(createSection.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.sections.push(action.payload);
            })
            .addCase(createSection.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateSection.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(updateSection.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.sections = state.sections.map((sec) =>
                    sec.id === action.payload.id ? action.payload : sec
                );
            })
            .addCase(updateSection.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteSection.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteSection.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.sections = state.sections.filter((sec) => sec.id !== action.payload);
            })
            .addCase(deleteSection.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { sectionReset, clearSections } = sectionSlice.actions;
export default sectionSlice.reducer;