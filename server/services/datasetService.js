import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { supabase } from './supabaseService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Dataset storage path
const datasetsPath = path.join(__dirname, '../datasets')

// Ensure datasets directory exists
const ensureDatasetsDir = async () => {
  try {
    await fs.access(datasetsPath)
  } catch {
    await fs.mkdir(datasetsPath, { recursive: true })
  }
}

/**
 * Get all available datasets
 */
export const getAllDatasets = async () => {
  try {
    await ensureDatasetsDir()
    
    // Try to get from Supabase first
    const { data: supabaseDatasets, error } = await supabase
      .from('training_datasets')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && supabaseDatasets) {
      return supabaseDatasets
    }

    // Fallback to local files
    const files = await fs.readdir(datasetsPath)
    const datasets = []

    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const filePath = path.join(datasetsPath, file)
          const content = await fs.readFile(filePath, 'utf8')
          const dataset = JSON.parse(content)
          datasets.push({
            id: file.replace('.json', ''),
            name: dataset.name || file.replace('.json', ''),
            description: dataset.description || 'No description',
            samples: dataset.samples || [],
            created_at: dataset.created_at || new Date().toISOString(),
            updated_at: dataset.updated_at || new Date().toISOString()
          })
        } catch (error) {
          console.error(`Error reading dataset file ${file}:`, error)
        }
      }
    }

    return datasets
  } catch (error) {
    console.error('Error getting datasets:', error)
    return []
  }
}

/**
 * Get a specific dataset by ID
 */
export const getDatasetById = async (datasetId) => {
  try {
    // Try Supabase first
    const { data, error } = await supabase
      .from('training_datasets')
      .select('*')
      .eq('id', datasetId)
      .single()

    if (!error && data) {
      return data
    }

    // Fallback to local file
    await ensureDatasetsDir()
    const filePath = path.join(datasetsPath, `${datasetId}.json`)
    
    try {
      const content = await fs.readFile(filePath, 'utf8')
      const dataset = JSON.parse(content)
      return {
        id: datasetId,
        name: dataset.name || datasetId,
        description: dataset.description || 'No description',
        samples: dataset.samples || [],
        created_at: dataset.created_at || new Date().toISOString(),
        updated_at: dataset.updated_at || new Date().toISOString()
      }
    } catch (fileError) {
      return null
    }
  } catch (error) {
    console.error('Error getting dataset:', error)
    return null
  }
}

/**
 * Create a new dataset
 */
export const createDataset = async (datasetData) => {
  try {
    const { name, description, samples = [] } = datasetData
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-')
    
    const dataset = {
      id,
      name,
      description,
      samples,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    // Try to save to Supabase
    const { data, error } = await supabase
      .from('training_datasets')
      .insert([dataset])
      .select()
      .single()

    if (!error && data) {
      return data
    }

    // Fallback to local file
    await ensureDatasetsDir()
    const filePath = path.join(datasetsPath, `${id}.json`)
    await fs.writeFile(filePath, JSON.stringify(dataset, null, 2))
    
    return dataset
  } catch (error) {
    console.error('Error creating dataset:', error)
    throw error
  }
}

/**
 * Update an existing dataset
 */
export const updateDataset = async (datasetId, updates) => {
  try {
    const existingDataset = await getDatasetById(datasetId)
    if (!existingDataset) {
      throw new Error('Dataset not found')
    }

    const updatedDataset = {
      ...existingDataset,
      ...updates,
      updated_at: new Date().toISOString()
    }

    // Try to update in Supabase
    const { data, error } = await supabase
      .from('training_datasets')
      .update(updatedDataset)
      .eq('id', datasetId)
      .select()
      .single()

    if (!error && data) {
      return data
    }

    // Fallback to local file
    await ensureDatasetsDir()
    const filePath = path.join(datasetsPath, `${datasetId}.json`)
    await fs.writeFile(filePath, JSON.stringify(updatedDataset, null, 2))
    
    return updatedDataset
  } catch (error) {
    console.error('Error updating dataset:', error)
    throw error
  }
}

/**
 * Delete a dataset
 */
export const deleteDataset = async (datasetId) => {
  try {
    // Try to delete from Supabase
    const { error } = await supabase
      .from('training_datasets')
      .delete()
      .eq('id', datasetId)

    if (!error) {
      return true
    }

    // Fallback to local file deletion
    await ensureDatasetsDir()
    const filePath = path.join(datasetsPath, `${datasetId}.json`)
    
    try {
      await fs.unlink(filePath)
      return true
    } catch (fileError) {
      return false
    }
  } catch (error) {
    console.error('Error deleting dataset:', error)
    return false
  }
}

/**
 * Add samples to a dataset
 */
export const addSamplesToDataset = async (datasetId, newSamples) => {
  try {
    const dataset = await getDatasetById(datasetId)
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    const updatedSamples = [...dataset.samples, ...newSamples]
    return await updateDataset(datasetId, { samples: updatedSamples })
  } catch (error) {
    console.error('Error adding samples to dataset:', error)
    throw error
  }
}

/**
 * Remove samples from a dataset
 */
export const removeSamplesFromDataset = async (datasetId, sampleIndices) => {
  try {
    const dataset = await getDatasetById(datasetId)
    if (!dataset) {
      throw new Error('Dataset not found')
    }

    const updatedSamples = dataset.samples.filter((_, index) => !sampleIndices.includes(index))
    return await updateDataset(datasetId, { samples: updatedSamples })
  } catch (error) {
    console.error('Error removing samples from dataset:', error)
    throw error
  }
}

/**
 * Initialize default datasets
 */
export const initializeDefaultDatasets = async () => {
  try {
    const existingDatasets = await getAllDatasets()
    
    // Only create defaults if no datasets exist
    if (existingDatasets.length > 0) {
      return existingDatasets
    }

    const defaultDatasets = [
      {
        name: 'Academic Essays',
        description: 'Collection of human-written and AI-generated academic essays',
        samples: [
          {
            text: "The impact of artificial intelligence on modern education represents a paradigm shift that requires careful consideration of both opportunities and challenges. As educational institutions increasingly integrate AI technologies into their curricula and administrative processes, we must examine the multifaceted implications of this technological revolution.",
            label: 'ai',
            score: 85,
            source: 'generated'
          },
          {
            text: "I remember the first time I walked into my college chemistry lab. The smell of various chemicals mixed together created this unique atmosphere that I'll never forget. My lab partner, Sarah, was already there organizing our equipment. She had this methodical way of arranging everything that made me feel more confident about the experiments we were about to conduct.",
            label: 'human',
            score: 15,
            source: 'human_written'
          }
        ]
      },
      {
        name: 'News Articles',
        description: 'Mix of human journalism and AI-generated news content',
        samples: [
          {
            text: "Recent developments in renewable energy technology have demonstrated significant potential for addressing climate change concerns. Solar panel efficiency has improved by 23% over the past year, while wind turbine installations have increased substantially across multiple geographic regions.",
            label: 'ai',
            score: 78,
            source: 'generated'
          },
          {
            text: "The local coffee shop on Main Street closed down last week, and honestly, it's hit the community harder than anyone expected. Mrs. Peterson, who ran it for fifteen years, said she just couldn't keep up with the rising rent costs. Now there's this empty storefront that feels like a missing tooth in our neighborhood's smile.",
            label: 'human',
            score: 12,
            source: 'human_written'
          }
        ]
      },
      {
        name: 'Creative Writing',
        description: 'Stories, poems, and creative content samples',
        samples: [
          {
            text: "The moonlight danced across the water's surface, creating patterns that seemed to tell ancient stories. Each ripple carried whispers of forgotten dreams, while the gentle breeze orchestrated a symphony of rustling leaves and distant night sounds.",
            label: 'ai',
            score: 72,
            source: 'generated'
          },
          {
            text: "My grandmother's hands were like roadmaps of her life. Every wrinkle told a story - the deep lines from years of gardening, the small scar from when she accidentally cut herself making my birthday cake, the way her wedding ring had worn a permanent groove on her finger.",
            label: 'human',
            score: 18,
            source: 'human_written'
          }
        ]
      }
    ]

    const createdDatasets = []
    for (const datasetData of defaultDatasets) {
      try {
        const created = await createDataset(datasetData)
        createdDatasets.push(created)
      } catch (error) {
        console.error('Error creating default dataset:', error)
      }
    }

    return createdDatasets
  } catch (error) {
    console.error('Error initializing default datasets:', error)
    return []
  }
}
