import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const getAllBatches = createAsyncThunk('batch/getAll', async (orgSlug, thunkAPI) => {
    try {
        const response = await API.get(`/${orgSlug}/admin/batches/all`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const getBatchById = createAsyncThunk('batch/getById', async ({ orgSlug, batchId }, thunkAPI) => {
    try {
        const response = await API.get(`/${orgSlug}/admin/batches/${batchId}`);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const createBatch = createAsyncThunk('batch/create', async ({ orgSlug, batchData }, thunkAPI) => {
    try {
        const response = await API.post(`/${orgSlug}/admin/batches/create`, batchData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const updateBatch = createAsyncThunk('batch/update', async ({ orgSlug, batchId, batchData }, thunkAPI) => {
    try {
        const response = await API.put(`/${orgSlug}/admin/batches/update/${batchId}`, batchData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const deleteBatch = createAsyncThunk('batch/delete', async ({ orgSlug, batchId }, thunkAPI) => {
    try {
        await API.delete(`/${orgSlug}/admin/batches/delete/${batchId}`);
        return batchId;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

export const assignTeacherToBatch = createAsyncThunk('batch/assignTeacher', async ({ orgSlug, batchId, teacherId }, thunkAPI) => {
    try {
        const response = await API.post(`/${orgSlug}/admin/batches/${batchId}/assign-teacher`, {
            teacherId: teacherId
        });
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
}
);

const initialState = {
    batches: [],
    currentBatch: null,
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const batchSlice = createSlice({
    name: 'batch',
    initialState,
    reducers: {
        batchReset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        },
        clearCurrentBatch: (state) => {
            state.currentBatch = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(getAllBatches.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getAllBatches.fulfilled, (state, action) => {
                state.isLoading = false;
                state.batches = action.payload;
            })
            .addCase(getAllBatches.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(getBatchById.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(getBatchById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.currentBatch = action.payload;
            })
            .addCase(getBatchById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createBatch.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(createBatch.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.batches.push(action.payload);
            })
            .addCase(createBatch.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateBatch.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(updateBatch.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;

                state.batches = state.batches.map((b) =>
                    b.id === action.payload.id ? action.payload : b
                );

                if (state.currentBatch && state.currentBatch.id === action.payload.id) {
                    state.currentBatch = action.payload;
                }
            })
            .addCase(updateBatch.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteBatch.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(deleteBatch.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.batches = state.batches.filter((b) => b.id !== action.payload);
            })
            .addCase(deleteBatch.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(assignTeacherToBatch.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(assignTeacherToBatch.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;

                if (action.payload && action.payload.id) {
                    state.batches = state.batches.map((b) =>
                        b.id === action.payload.id ? action.payload : b
                    );
                }
            })
            .addCase(assignTeacherToBatch.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { batchReset, clearCurrentBatch } = batchSlice.actions;
export default batchSlice.reducer;