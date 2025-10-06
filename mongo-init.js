// MongoDB initialization script
db = db.getSiblingDB('renegade');

// Create collections
db.createCollection('sessions');

// Create indexes for better performance
db.sessions.createIndex({ "type": 1, "timestamp": -1 });
db.sessions.createIndex({ "timestamp": -1 });

// Insert sample data (optional)
db.sessions.insertOne({
  type: 'system',
  input: { message: 'Database initialized' },
  output: { status: 'success' },
  timestamp: new Date(),
  success: true
});

print('Renegade database initialized successfully!');
