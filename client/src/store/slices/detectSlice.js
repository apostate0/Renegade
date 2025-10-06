import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

// Async thunk for detecting AI content
export const detectContent = createAsyncThunk(
  'detect/detectContent',
  async (text, { rejectWithValue }) => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL
      const response = await axios.post(`${supabaseUrl}/functions/v1/detect`, { text }, {
        headers: {
          'Authorization': `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        }
      })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to analyze content')
    }
  }
)

const detectSlice = createSlice({
  name: 'detect',
  initialState: {
    inputText: '',
    results: null,
    loading: false,
    error: null
  },
  reducers: {
    updateInputText: (state, action) => {
      state.inputText = action.payload
    },
    clearResults: (state) => {
      state.results = null
      state.error = null
    },
    clearError: (state) => {
      state.error = null
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(detectContent.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(detectContent.fulfilled, (state, action) => {
        state.loading = false
        state.results = action.payload
      })
      .addCase(detectContent.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export const { updateInputText, clearResults, clearError } = detectSlice.actions
export default detectSlice.reducer
