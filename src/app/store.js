import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import orgReducer from '../features/org/orgSlice';
import courseReducer from '../features/course/courseSlice';
import sectionReducer from '../features/section/sectionSlice';
import lessonReducer from '../features/lesson/lessonSlice';
import materialReducer from '../features/material/materialSlice';
import postReducer from '../features/post/postsSlice';
import quizReducer from '../features/quiz/quizSlice';
import enrollmentReducer from '../features/enrollment/enrollmentSlice';
import progressReducer from '../features/progress/progressSlice';
import resultReducer from '../features/result/resultSlice';
import submissionReducer from '../features/submission/submissionSlice';
import batchReducer from '../features/batch/batchSlice';

export const store = configureStore({
    reducer: {
        auth: authReducer,
        org: orgReducer,
        batch: batchReducer,
        course: courseReducer,
        section: sectionReducer,
        lesson: lessonReducer,
        material: materialReducer,
        post: postReducer,
        quiz: quizReducer,
        enrollment: enrollmentReducer,
        progress: progressReducer,
        result: resultReducer,
        submission: submissionReducer
    },
});