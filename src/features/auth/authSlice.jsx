import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

const storedUserData = JSON.parse(localStorage.getItem('user'));
const storedToken = localStorage.getItem('token');

const initialState = {
    user: storedUserData ? storedUserData : null,
    token: storedToken ? storedToken : null,
    isLoading: false,
    isSuccess: false,
    isError: false,
    message: ''
};

export const register = createAsyncThunk('auth/register', async ({ orgSlug, orgId, userData }, thunkAPI) => {
    try {
        const formData = new FormData();
        formData.append('name', userData.name);
        formData.append('email', userData.email);
        formData.append('password', userData.password);
        formData.append('role', userData.role);

        if (userData.image) {
            formData.append('image', userData.image);
        }

        const response = await API.post(`/${orgSlug}/users/register?orgId=${orgId}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
});

export const login = createAsyncThunk('auth/login', async ({ orgSlug, credentials }, thunkAPI) => {
    try {
        const response = await API.post(`/${orgSlug}/users/login`, credentials);

        if (response.data && response.data.token) {
            localStorage.setItem('token', response.data.token);

            const userProfile = {
                id: response.data.id,
                name: response.data.name,
                email: response.data.email,
                role: response.data.role,
                profileImg: response.data.profileImg,
                org_id: response.data.orgId,
                orgId: response.data.orgId,
                orgSlug: orgSlug,
                orgType: response.data.orgType || response.data.org_type
            };
            localStorage.setItem('user', JSON.stringify(userProfile));
        }
        return { ...response.data, orgSlug };
    } catch (error) {
        return thunkAPI.rejectWithValue(error.response?.data?.message || error.message);
    }
});

export const logout = createAsyncThunk('auth/logout', async () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('google_access_token');
});

export const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        reset: (state) => {
            state.isLoading = false;
            state.isSuccess = false;
            state.isError = false;
            state.message = '';
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(register.pending, (state) => { state.isLoading = true; })
            .addCase(register.fulfilled, (state) => {
                state.isLoading = false;
                state.isSuccess = true;
            })
            .addCase(register.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(login.pending, (state) => { state.isLoading = true; })
            .addCase(login.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.token = action.payload.token;

                const resolvedOrgId = action.payload.orgId ||
                    action.payload.org_id ||
                    action.payload.organization?.id;

                state.user = {
                    id: action.payload.id,
                    name: action.payload.name,
                    email: action.payload.email,
                    role: action.payload.role,
                    profileImg: action.payload.profileImg,
                    orgId: resolvedOrgId,
                    org_id: resolvedOrgId,
                    orgSlug: action.payload.orgSlug,
                    orgType: action.payload.orgType || action.payload.org_type
                };
            })
            .addCase(login.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
                state.user = null;
                state.token = null;
            })

            .addCase(logout.fulfilled, (state) => {
                state.user = null;
                state.token = null;
                state.isError = false;
                state.isSuccess = false;
                state.message = '';
            });
    }
});

export const { reset } = authSlice.actions;
export default authSlice.reducer;