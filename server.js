const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '.')));

// In-memory history storage (for simplicity, could be a DB)
let history = [];

// Routes
app.get('/api/history', (req, res) => {
    res.json(history);
});

app.post('/api/history', (req, res) => {
    const entry = req.body;
    if (entry && entry.expression && entry.result) {
        history.unshift(entry); // Add to beginning
        if (history.length > 10) history.pop(); // Keep last 10
        res.status(201).json(entry);
    } else {
        res.status(400).json({ error: 'Invalid entry' });
    }
});

app.delete('/api/history', (req, res) => {
    history = [];
    res.status(200).json({ message: 'History cleared' });
});

// Serve index.html for root
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
