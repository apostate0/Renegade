import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

// Async thunk for generating content
export const generateContent = createAsyncThunk(
  'write/generateContent',
  async (formData, { rejectWithValue }) => {
    try {
      const response = await axios.post('http://localhost:5000/api/write', formData, {
        headers: {
          'Content-Type': 'application/json'
        }
      })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to generate content')
    }
  }
)

const writeSlice = createSlice({
  name: 'write',
  initialState: {
    formData: {
      topic: '',
      academic_level: 'Undergraduate',
      assignment_type: 'Essay',
      word_count: 1000,
      style: 'Academic',
      citation_style: 'APA',
      notes: ''
    },
    generatedContent: '',
    downloadUrls: null,
    loading: false,
    error: null
  },
  reducers: {
    updateFormData: (state, action) => {
      state.formData = { ...state.formData, ...action.payload }
    },
    clearContent: (state) => {
      state.generatedContent = ''
      state.downloadUrls = null
      state.error = null
    },
    clearError: (state) => {
      state.error = null
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(generateContent.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(generateContent.fulfilled, (state, action) => {
        state.loading = false
        state.generatedContent = action.payload.generated_text
        state.downloadUrls = action.payload.download_urls
      })
      .addCase(generateContent.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  }
})

export const { updateFormData, clearContent, clearError } = writeSlice.actions
export default writeSlice.reducer
