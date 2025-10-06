import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

// Async thunk for humanizing content
export const humanizeContent = createAsyncThunk(
  'humanize/humanizeContent',
  async (text, { rejectWithValue }) => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL
      const response = await axios.post(`${supabaseUrl}/functions/v1/humanize`, { text }, {
        headers: {
          'Authorization': `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json'
        }
      })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to humanize content')
    }
  }
)

const humanizeSlice = createSlice({
  name: 'humanize',
  initialState: {
    inputText: '',
    humanizedText: '',
    metricImprovements: null,
    downloadUrls: null,
    loading: false,
    error: null
  },
  reducers: {
    updateInputText: (state, action) => {
      state.inputText = action.payload
    },
    clearResults: (state) => {
      state.humanizedText = ''
      state.metricImprovements = null
      state.downloadUrls = null
      state.error = null
    },
    clearError: (state) => {
      state.error = null
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(humanizeContent.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(humanizeContent.fulfilled, (state, action) => {
        state.loading = false
        state.humanizedText = action.payload.humanized_text
        state.metricImprovements = action.payload.metric_improvements
        state.downloadUrls = action.payload.download_urls
      })
      .addCase(humanizeContent.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export const { updateInputText, clearResults, clearError } = humanizeSlice.actions
export default humanizeSlice.reducer
