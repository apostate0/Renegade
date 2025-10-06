import { configureStore } from '@reduxjs/toolkit'
import writeSlice from './slices/writeSlice'
import detectSlice from './slices/detectSlice'
import humanizeSlice from './slices/humanizeSlice'

export const store = configureStore({
  reducer: {
    write: writeSlice,
    detect: detectSlice,
    humanize: humanizeSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
})
