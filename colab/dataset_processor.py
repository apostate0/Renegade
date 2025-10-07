# 🚀 Renegade Dataset Training Processor for Google Colab
# Copy and paste this entire code into a Google Colab notebook

# Step 1: Install required packages
!pip install pandas openpyxl requests tqdm

import pandas as pd
import requests
import json
from tqdm import tqdm
import time
from google.colab import files
import io

# Step 2: Configuration - UPDATE THIS URL WITH YOUR NGROK URL
SERVER_URL = "https://91afb8eee33b.ngrok-free.app"  # Your ngrok URL
BATCH_SIZE = 50  # Process in smaller batches
DELAY_BETWEEN_BATCHES = 0.5  # Seconds between batches

print(f"🔗 Server URL: {SERVER_URL}")
print(f"📦 Batch size: {BATCH_SIZE}")

# Step 3: Upload your Dataset.xlsx file
print("📁 Please upload your Dataset.xlsx file:")
uploaded = files.upload()

# Get the uploaded file
filename = list(uploaded.keys())[0]
print(f"✅ Uploaded: {filename}")

# Step 4: Load and process the Excel file
print("📊 Processing Excel file...")

# Read the Excel file
df = pd.read_excel(filename)

print(f"📋 Dataset shape: {df.shape}")
print(f"📋 Columns: {list(df.columns)}")
print(f"📋 First few rows:")
print(df.head())

# Check label distribution
if 'label_name' in df.columns:
    label_counts = df['label_name'].value_counts()
    print(f"\n📊 Label distribution:")
    for label, count in label_counts.items():
        print(f"   {label}: {count}")
else:
    print("❌ 'label_name' column not found!")
    print("Available columns:", list(df.columns))

# Step 5: Prepare training samples
print("🔄 Preparing training samples...")

samples = []
skipped = 0

for index, row in df.iterrows():
    try:
        # Extract text (assuming 'text' column)
        text = str(row.get('text', '')).strip()
        
        # Extract label
        label_name = str(row.get('label_name', '')).lower()
        
        # Skip if no text or too short
        if not text or len(text) < 20:
            skipped += 1
            continue
            
        # Convert label
        if 'human' in label_name:
            label = 'human'
            score = 15
        elif 'ai' in label_name or 'generated' in label_name:
            label = 'ai'
            score = 85
        else:
            print(f"⚠️  Unknown label at row {index}: {label_name}")
            skipped += 1
            continue
            
        samples.append({
            'text': text,
            'label': label,
            'score': score
        })
        
    except Exception as e:
        print(f"❌ Error processing row {index}: {e}")
        skipped += 1

print(f"\n✅ Prepared {len(samples)} samples")
print(f"⚠️  Skipped {skipped} samples")

# Show distribution
human_count = sum(1 for s in samples if s['label'] == 'human')
ai_count = sum(1 for s in samples if s['label'] == 'ai')
print(f"\n📊 Final distribution:")
print(f"   👤 Human: {human_count}")
print(f"   🤖 AI: {ai_count}")
print(f"   📈 Total: {len(samples)}")

# Step 6: Send samples to server in batches
print(f"📤 Sending {len(samples)} samples to server in batches of {BATCH_SIZE}...")

total_batches = (len(samples) + BATCH_SIZE - 1) // BATCH_SIZE
successful_samples = 0
failed_samples = 0

# Progress bar
pbar = tqdm(total=len(samples), desc="Processing samples")

for i in range(0, len(samples), BATCH_SIZE):
    batch = samples[i:i + BATCH_SIZE]
    batch_num = (i // BATCH_SIZE) + 1
    
    try:
        # Prepare request
        payload = {
            'dataset_name': 'Dataset.xlsx',
            'samples': batch
        }
        
        # Send to server
        response = requests.post(
            f"{SERVER_URL}/api/training/manual-samples",
            json=payload,
            headers={
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true'  # Skip ngrok browser warning
            },
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            if result.get('success'):
                batch_successful = result['results']['successful']
                batch_failed = result['results']['failed']
                successful_samples += batch_successful
                failed_samples += batch_failed
                
                pbar.set_description(f"Batch {batch_num}/{total_batches} ✅ ({batch_successful}/{len(batch)})")
            else:
                print(f"\n❌ Batch {batch_num} failed: {result.get('message', 'Unknown error')}")
                failed_samples += len(batch)
        else:
            print(f"\n❌ Batch {batch_num} HTTP error: {response.status_code}")
            print(f"Response: {response.text[:200]}...")
            failed_samples += len(batch)
            
    except requests.exceptions.RequestException as e:
        print(f"\n❌ Batch {batch_num} network error: {e}")
        failed_samples += len(batch)
    
    # Update progress
    pbar.update(len(batch))
    
    # Small delay between batches
    if i + BATCH_SIZE < len(samples):
        time.sleep(DELAY_BETWEEN_BATCHES)

pbar.close()

# Final results
print(f"\n🎉 Processing Complete!")
print(f"✅ Successfully added: {successful_samples} samples")
print(f"❌ Failed: {failed_samples} samples")
print(f"📊 Success rate: {(successful_samples / len(samples) * 100):.1f}%")

# Step 7: Verify training data was added
print("🔍 Verifying training data...")

try:
    response = requests.get(
        f"{SERVER_URL}/api/training/statistics",
        headers={'ngrok-skip-browser-warning': 'true'}
    )
    if response.status_code == 200:
        stats = response.json()
        print("\n📊 Current Training Statistics:")
        print(json.dumps(stats, indent=2))
    else:
        print(f"❌ Failed to get statistics: {response.status_code}")
except Exception as e:
    print(f"❌ Error getting statistics: {e}")

print("\n🎯 Training complete! Your Renegade AI model now has the new training data.")
