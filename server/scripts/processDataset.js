import XLSX from 'xlsx'
import axios from 'axios'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

async function processDatasetFile() {
  try {
    console.log('📊 Processing Dataset.xlsx...')
    
    // Read the Excel file
    const filePath = path.join(__dirname, '../datasets/Dataset.xlsx')
    const workbook = XLSX.readFile(filePath)
    
    console.log('📋 Available sheets:', workbook.SheetNames)
    
    const allSamples = []
    
    // Process all sheets
    workbook.SheetNames.forEach(sheetName => {
      console.log(`\n🔍 Processing sheet: ${sheetName}`)
      const sheet = workbook.Sheets[sheetName]
      
      // Convert to JSON with first row as headers
      const data = XLSX.utils.sheet_to_json(sheet)
      console.log(`   Found ${data.length} rows`)
      
      // Show column headers for debugging
      if (data.length > 0) {
        console.log(`   📋 Columns found:`, Object.keys(data[0]))
      }
      
      // Process each row
      data.forEach((row, index) => {
        try {
          // Try to identify text and label columns
          const possibleTextColumns = ['text', 'content', 'sample', 'essay', 'article', 'passage']
          const possibleLabelColumns = ['label', 'type', 'class', 'category', 'human_ai', 'ai_human']
          const possibleScoreColumns = ['score', 'probability', 'ai_score', 'confidence']
          
          let text = null
          let label = null
          let score = null
          
          // Find text column
          for (const col of possibleTextColumns) {
            if (row[col] || row[col.toUpperCase()]) {
              text = row[col] || row[col.toUpperCase()]
              break
            }
          }
          
          // If no standard column found, use the longest text field
          if (!text) {
            const textFields = Object.entries(row).filter(([key, value]) => 
              typeof value === 'string' && value.length > 50
            )
            if (textFields.length > 0) {
              text = textFields.reduce((longest, current) => 
                current[1].length > longest[1].length ? current : longest
              )[1]
            }
          }
          
          // Find label column - prioritize label_name column first
          if (row['label_name']) {
            const labelValue = row['label_name'].toString().toLowerCase()
            if (labelValue === 'human-written' || labelValue.includes('human')) {
              label = 'human'
              if (index < 3) console.log(`   🏷️  Found label in 'label_name': ${row['label_name']} -> human`)
            } else if (labelValue === 'ai-generated' || labelValue.includes('generated') || labelValue.includes('ai')) {
              label = 'ai'
              if (index < 3) console.log(`   🏷️  Found label in 'label_name': ${row['label_name']} -> ai`)
            }
          } else {
            // Fallback: check other columns
            const allColumns = Object.keys(row)
            for (const col of allColumns) {
              if (row[col] !== null && row[col] !== undefined && col !== 'sr.no') {
                const labelValue = row[col].toString().toLowerCase()
                
                if (labelValue === 'human-written' || labelValue.includes('human-written') || labelValue.includes('human')) {
                  label = 'human'
                  if (index < 3) console.log(`   🏷️  Found label in column '${col}': ${row[col]} -> human`)
                  break
                } else if (labelValue === 'ai-generated' || labelValue.includes('ai-generated') || labelValue.includes('generated')) {
                  label = 'ai'
                  if (index < 3) console.log(`   🏷️  Found label in column '${col}': ${row[col]} -> ai`)
                  break
                }
              }
            }
          }
          
          // Find score column
          for (const col of possibleScoreColumns) {
            if (row[col] || row[col.toUpperCase()]) {
              const scoreValue = parseFloat(row[col] || row[col.toUpperCase()])
              if (!isNaN(scoreValue)) {
                score = Math.round(scoreValue)
              }
              break
            }
          }
          
          // If we have text, add it to samples
          if (text && text.length > 20) {
            // Default label if not found
            if (!label) {
              label = 'human' // Default assumption
            }
            
            // Default score if not found
            if (!score) {
              score = label === 'ai' ? 85 : 15
            }
            
            allSamples.push({
              text: text.trim(),
              label,
              score,
              source: `${sheetName}_row_${index + 1}`
            })
          }
        } catch (rowError) {
          console.error(`   Error processing row ${index + 1}:`, rowError.message)
        }
      })
    })
    
    console.log(`\n✅ Processed ${allSamples.length} samples total`)
    
    // Show sample breakdown
    const humanSamples = allSamples.filter(s => s.label === 'human').length
    const aiSamples = allSamples.filter(s => s.label === 'ai').length
    console.log(`   📊 Human samples: ${humanSamples}`)
    console.log(`   🤖 AI samples: ${aiSamples}`)
    
    if (allSamples.length === 0) {
      console.log('❌ No valid samples found. Please check the Excel file format.')
      console.log('Expected columns: text/content + label/type (human/ai) + optional score')
      return
    }
    
    // Send to training API in batches
    const batchSize = 100
    let totalAdded = 0
    
    for (let i = 0; i < allSamples.length; i += batchSize) {
      const batch = allSamples.slice(i, i + batchSize)
      
      try {
        console.log(`\n📤 Sending batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(allSamples.length/batchSize)} (${batch.length} samples)...`)
        
        const response = await axios.post('http://localhost:5000/api/training/manual-samples', {
          dataset_name: 'Dataset.xlsx',
          samples: batch
        })
        
        if (response.data.success) {
          totalAdded += response.data.results.successful
          console.log(`   ✅ Added ${response.data.results.successful} samples`)
        } else {
          console.log(`   ❌ Batch failed`)
        }
        
        // Small delay between batches
        await new Promise(resolve => setTimeout(resolve, 100))
        
      } catch (error) {
        console.error(`   ❌ Error sending batch:`, error.message)
      }
    }
    
    console.log(`\n🎉 Training complete! Added ${totalAdded}/${allSamples.length} samples to training data`)
    
    // Show first few samples as preview
    console.log('\n📝 Sample preview:')
    allSamples.slice(0, 3).forEach((sample, i) => {
      console.log(`\n${i + 1}. [${sample.label.toUpperCase()}] (Score: ${sample.score})`)
      console.log(`   Text: ${sample.text.substring(0, 100)}...`)
      console.log(`   Source: ${sample.source}`)
    })
    
  } catch (error) {
    console.error('❌ Error processing dataset:', error)
  }
}

// Run the processing
processDatasetFile()
