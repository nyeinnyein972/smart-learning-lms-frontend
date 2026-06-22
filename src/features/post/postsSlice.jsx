import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../services/api';

export const fetchPostsByOrganization = createAsyncThunk('posts/fetchByOrganization', async (orgId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/posts/organization/${orgId}`);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch organization posts');
    }
}
);

export const fetchPostsByTeacherAndOrgSlug = createAsyncThunk('posts/fetchByTeacher', async ({ orgSlug, email }, { rejectWithValue }) => {
    try {
        const response = await API.get(`/posts/teacher/${orgSlug}/posts`, {
            params: { email }
        });
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch teacher posts');
    }
}
);

export const fetchPostsByCourse = createAsyncThunk('posts/fetchByCourse', async (courseId, { rejectWithValue }) => {
    try {
        const response = await API.get(`/posts/course/${courseId}`);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to fetch posts');
    }
}
);

export const createPost = createAsyncThunk('posts/createPost', async (postData, { rejectWithValue }) => {
    try {
        const response = await API.post('/posts/create', postData);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to create post');
    }
}
);

export const updatePost = createAsyncThunk('posts/updatePost', async ({ id, postData }, { rejectWithValue }) => {
    try {
        const response = await API.put(`/posts/update/${id}`, postData);
        return response.data;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to update post');
    }
}
);

export const deletePost = createAsyncThunk('posts/deletePost', async (postId, { rejectWithValue }) => {
    try {
        await API.delete(`/posts/delete/${postId}`);
        return postId;
    } catch (error) {
        return rejectWithValue(error.response?.data || 'Failed to delete post');
    }
}
);

const postsSlice = createSlice({
    name: 'posts',
    initialState: {
        posts: [],
        loading: false,
        actionLoading: false,
        error: null,
    },
    reducers: {
        clearPostError: (state) => {
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder

            .addCase(fetchPostsByOrganization.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchPostsByOrganization.fulfilled, (state, action) => {
                state.loading = false;
                if (Array.isArray(action.payload)) {
                    state.posts = action.payload;
                } else if (action.payload && Array.isArray(action.payload.posts)) {
                    state.posts = action.payload.posts;
                } else if (action.payload && Array.isArray(action.payload.data)) {
                    state.posts = action.payload.data;
                } else {
                    state.posts = [];
                }
            })
            .addCase(fetchPostsByOrganization.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(fetchPostsByTeacherAndOrgSlug.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchPostsByTeacherAndOrgSlug.fulfilled, (state, action) => {
                state.loading = false;
                if (Array.isArray(action.payload)) {
                    state.posts = action.payload;
                } else if (action.payload && Array.isArray(action.payload.posts)) {
                    state.posts = action.payload.posts;
                } else if (action.payload && Array.isArray(action.payload.data)) {
                    state.posts = action.payload.data;
                } else {
                    state.posts = [];
                }
            })
            .addCase(fetchPostsByTeacherAndOrgSlug.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(fetchPostsByCourse.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchPostsByCourse.fulfilled, (state, action) => {
                state.loading = false;
                state.posts = action.payload;
            })
            .addCase(fetchPostsByCourse.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(createPost.pending, (state) => {
                state.actionLoading = true;
            })
            .addCase(createPost.fulfilled, (state, action) => {
                state.actionLoading = false;

                if (!Array.isArray(state.posts)) {
                    state.posts = [];
                }

                if (action.payload && typeof action.payload === 'object') {
                    state.posts = [action.payload, ...state.posts];
                }
            })
            .addCase(createPost.rejected, (state, action) => {
                state.actionLoading = false;
                state.error = action.payload;
            })

            .addCase(updatePost.pending, (state) => {
                state.actionLoading = true;
            })
            .addCase(updatePost.fulfilled, (state, action) => {
                state.actionLoading = false;
                const index = state.posts.findIndex(post => post.id === action.payload.id);
                if (index !== -1) {
                    const existingPost = state.posts[index];

                    state.posts[index] = {
                        ...existingPost,
                        ...action.payload,
                        liveClass: action.payload.liveClass || existingPost.liveClass
                    };
                }
            })
            .addCase(updatePost.rejected, (state, action) => {
                state.actionLoading = false;
                state.error = action.payload;
            })

            .addCase(deletePost.pending, (state) => {
                state.actionLoading = true;
            })
            .addCase(deletePost.fulfilled, (state, action) => {
                state.actionLoading = false;
                state.posts = state.posts.filter(post => post.id !== action.payload);
            })
            .addCase(deletePost.rejected, (state, action) => {
                state.actionLoading = false;
                state.error = action.payload;
            });
    },
});

export const { clearPostError } = postsSlice.actions;
export default postsSlice.reducer;