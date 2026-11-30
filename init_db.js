const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');
const fs = require('fs');

async function initialize() {
    // Delete old database if exists to start fresh on init
    if (fs.existsSync('./database.sqlite')) {
        fs.unlinkSync('./database.sqlite');
    }

    const db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    console.log("Database opened.");

    await db.exec(`
        CREATE TABLE students (
            rollNo TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            password TEXT NOT NULL,
            catererAssigned TEXT,
            messType TEXT,
            profilePic TEXT,
            history TEXT,
            attendanceCount INTEGER DEFAULT 0
        );
    `);

    console.log("Students table created.");

    // Seed data
    const dummyHistory = JSON.stringify([
      { id: "h1", date: new Date().toISOString().split('T')[0], meal: "Lunch", items: "Paneer & Salad", wastage: 0.1, feedback: null }
    ]);

    const initialStudents = [
        { rollNo: 'CS100', name: 'Rahul Sharma', password: 'password', catererAssigned: 'caterer1', messType: 'Veg', profilePic: '', history: dummyHistory, attendanceCount: 1 },
        { rollNo: 'CS101', name: 'Aditi Verma', password: 'password', catererAssigned: 'caterer2', messType: 'Non-Veg', profilePic: '', history: dummyHistory, attendanceCount: 1 }
    ];

    const stmt = await db.prepare(`INSERT INTO students (rollNo, name, password, catererAssigned, messType, profilePic, history, attendanceCount) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

    for (const s of initialStudents) {
        await stmt.run(s.rollNo, s.name, s.password, s.catererAssigned, s.messType, s.profilePic, s.history, s.attendanceCount);
    }
    await stmt.finalize();

    console.log("Database seeded successfully with dummy students!");
    await db.close();
}

initialize().catch(err => {
    console.error("Error initializing DB:", err);
});
