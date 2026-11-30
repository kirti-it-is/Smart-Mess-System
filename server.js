const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname)); // Serve static files from current directory

// DB Connection
let db;
(async () => {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });
    console.log("Connected to SQLite database.");
})();

// API Endpoints for Students

// GET all students
app.get('/api/students', async (req, res) => {
    try {
        const rows = await db.all("SELECT * FROM students");
        // Parse the history JSON string back to an array
        const students = rows.map(r => ({
            ...r,
            history: r.history ? JSON.parse(r.history) : []
        }));
        res.json(students);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch students" });
    }
});

// POST a new student (handling face profile pics too)
app.post('/api/students', async (req, res) => {
    const s = req.body;
    try {
        const historyStr = JSON.stringify(s.history || []);
        await db.run(
            `INSERT INTO students (rollNo, name, password, catererAssigned, messType, profilePic, history, attendanceCount) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [s.rollNo, s.name, s.password, s.catererAssigned, s.messType, s.profilePic || '', historyStr, s.attendanceCount || 0]
        );
        res.status(201).json({ message: "Student added successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to create student. Note: rollNo must be unique." });
    }
});

// PUT (update) an existing student
app.put('/api/students/:rollNo', async (req, res) => {
    const s = req.body;
    const rollNoParam = req.params.rollNo;
    try {
        const historyStr = JSON.stringify(s.history || []);
        await db.run(
            `UPDATE students 
             SET name=?, password=?, catererAssigned=?, messType=?, profilePic=?, history=?, attendanceCount=?
             WHERE rollNo=?`,
            [s.name, s.password, s.catererAssigned, s.messType, s.profilePic || '', historyStr, s.attendanceCount || 0, rollNoParam]
        );
        res.json({ message: "Student updated successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to update student." });
    }
});

// DELETE a student profile
app.delete('/api/students/:rollNo', async (req, res) => {
    const rollNoParam = req.params.rollNo;
    try {
        await db.run('DELETE FROM students WHERE rollNo=?', [rollNoParam]);
        res.json({ message: "Student deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to delete student." });
    }
});

// HARDWARE PIPELINE (Arduino Bridge)
let currentHardwareWeight = null;

// Python Script posts here
app.post('/api/hardware/weight', (req, res) => {
    if (req.body.weight !== undefined) {
        currentHardwareWeight = req.body.weight;
        res.json({ success: true, logged: currentHardwareWeight });
    } else {
        res.status(400).json({ error: "No weight provided constraint." });
    }
});

// FrontEnd Dashboard connects via SSE here
app.get('/api/hardware/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    // Broadcast loop every 400ms to keep frontend synchronized
    const hwInterval = setInterval(() => {
        if (currentHardwareWeight !== null) {
            res.write(`data: ${JSON.stringify({ weight: currentHardwareWeight })}\n\n`);
        }
    }, 400);

    req.on('close', () => clearInterval(hwInterval));
});

// AI Model Integration Stream
app.get('/api/run-model', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const { spawn } = require('child_process');
    const scriptPath = path.join(__dirname, '../MODEL/generate_menu_with_kaggle.py');
    const cwdPath = path.join(__dirname, '../MODEL');
    
    const py = spawn('python', [scriptPath], { cwd: cwdPath });

    py.stdout.on('data', (data) => {
        const text = data.toString();
        // Since we are sending text stream, wrap it in JSON so frontend can easily parse it
        res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
    });

    py.stderr.on('data', (data) => {
        const text = data.toString();
        res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
    });

    py.on('close', (code) => {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
    });

    req.on('close', () => {
        py.kill();
    });
});


app.listen(port, () => {
    console.log(`Smart Mess System running on http://localhost:${port}`);
});
