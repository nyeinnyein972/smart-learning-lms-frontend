import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const BASE_URL = 'http://localhost:8080/api/materials';

export const getMaterialsByLesson = createAsyncThunk('material/getByLesson', async (lessonId, thunkAPI) => {
    try {
        const response = await axios.get(`${BASE_URL}/lesson/${lessonId}`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const uploadMaterial = createAsyncThunk('material/upload', async ({ lessonId, formData }, thunkAPI) => {
    try {
        const response = await axios.post(`${BASE_URL}/upload/${lessonId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const deleteMaterial = createAsyncThunk('material/delete', async (id, thunkAPI) => {
    try {
        await axios.delete(`${BASE_URL}/delete/${id}`);
        return id;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

const initialState = {
    materials: [],
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const materialSlice = createSlice({
    name: 'material',
    initialState,
    reducers: {
        materialReset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        },
        clearMaterials: (state) => {
            state.materials = [];
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getMaterialsByLesson.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getMaterialsByLesson.fulfilled, (state, action) => {
                state.isLoading = false;
                state.materials = action.payload;
            })
            .addCase(getMaterialsByLesson.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(uploadMaterial.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(uploadMaterial.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.materials.push(action.payload);
            })
            .addCase(uploadMaterial.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteMaterial.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteMaterial.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.materials = state.materials.filter((mat) => mat.id !== action.payload);
            })
            .addCase(deleteMaterial.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { materialReset, clearMaterials } = materialSlice.actions;
export default materialSlice.reducer;