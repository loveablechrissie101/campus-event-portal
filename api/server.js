const express = require('express');
const cors = require('cors');
const { randomUUID } = require('crypto');

const app = express();
app.use(cors());
app.use(express.json());

const events = [
  { id: 1, name: 'Career Fair', date: '2026-12-10' },
  { id: 2, name: 'Tech Talk', date: '2026-12-15' },
  { id: 3, name: 'Campus Movie Night', date: '2026-12-18' }
];

const TABLE = process.env.TABLE_NAME;
const memory = [];
let db = null;
if (TABLE) {
  const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
  const { DynamoDBDocumentClient, PutCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
  db = {
    client: DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' })),
    PutCommand,
    ScanCommand
  };
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/events', (req, res) => res.json(events));

app.post('/register', async (req, res) => {
  const { name, email, eventId } = req.body;
  if (!name || !email || !eventId) return res.status(400).json({ error: 'Missing fields' });
  const item = { id: randomUUID(), name, email, eventId: Number(eventId), createdAt: new Date().toISOString() };
  try {
    if (db) await db.client.send(new db.PutCommand({ TableName: TABLE, Item: item }));
    else memory.push(item);
    res.status(201).json({ message: 'Registered!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/registrations', async (req, res) => {
  if (process.env.ADMIN_KEY && req.get('x-admin-key') !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    if (db) {
      const out = await db.client.send(new db.ScanCommand({ TableName: TABLE }));
      return res.json(out.Items);
    }
    res.json(memory);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

if (require.main === module) {
  app.listen(3000, () => console.log('API running on port 3000'));
}
module.exports = app;
