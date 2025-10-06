import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

// Async thunk for humanizing content
export const humanizeContent = createAsyncThunk(
  'humanize/humanizeContent',
  async (text, { rejectWithValue }) => {
    try {
      const response = await axios.post('http://localhost:5000/api/humanize', { text }, {
        headers: {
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
    originalAiScore: null,
    finalAiScore: null,
    improvement: null,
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
      state.originalAiScore = null
      state.finalAiScore = null
      state.improvement = null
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
        state.originalAiScore = action.payload.original_ai_score
        state.finalAiScore = action.payload.final_ai_score
        state.improvement = action.payload.improvement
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
