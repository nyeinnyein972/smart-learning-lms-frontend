import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const BASE_API_URL = 'http://localhost:8080/api/organizations';

export const createOrganization = createAsyncThunk('org/create', async ({ orgData, adminEmail }, thunkAPI) => {
    try {
        const response = await axios.post(`${BASE_API_URL}/setup?adminEmail=${adminEmail}`, orgData);
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
});

const initialState = {
    org: null,
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const orgSlice = createSlice({
    name: 'org',
    initialState,
    reducers: {
        orgReset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(createOrganization.pending, (state) => { state.isLoading = true; })
            .addCase(createOrganization.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.org = action.payload;
            })
            .addCase(createOrganization.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const { orgReset } = orgSlice.actions;
export default orgSlice.reducer;