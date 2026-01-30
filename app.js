const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const path = require('path');
const os = require('os');

const app = express();
const PORT = 3000;

// --- CONFIGURACIÓN DE MONGODB ---
const url = 'mongodb://mongodb:27017';
const client = new MongoClient(url);
const dbName = 'mydatabase';

app.use(express.json());
app.use(express.static('public'));

async function startServer() {
    try {
        await client.connect();
        console.log("✅ Conexión establecida con MongoDB");
        
        const db = client.db(dbName);
        const usersCol = db.collection('users');
        const notesCol = db.collection('notes');

        // --- RUTAS DE AUTENTICACIÓN ---
        app.post('/api/register', async (req, res) => {
            const { username, password } = req.body;
            const existingUser = await usersCol.findOne({ username });
            if (existingUser) return res.status(400).json({ message: "El usuario ya existe" });
            await usersCol.insertOne({ username, password });
            res.status(201).json({ message: "Usuario creado" });
        });

        app.post('/api/login', async (req, res) => {
            const { username, password } = req.body;
            const user = await usersCol.findOne({ username, password });
            if (user) res.json({ message: "Login correcto", user: user.username });
            else res.status(401).json({ message: "Credenciales incorrectas" });
        });

        // --- CRUD DE NOTAS FILTRADO ---
        app.get('/api/notes', async (req, res) => {
            const username = req.query.user;
            const notes = await notesCol.find({ author: username }).sort({ date: -1 }).toArray();
            res.json(notes);
        });

        app.post('/api/notes', async (req, res) => {
            const { title, content, author } = req.body;
            await notesCol.insertOne({ title, content, author, date: new Date() });
            res.status(201).json({ message: "Nota guardada" });
        });

        app.delete('/api/notes/:id', async (req, res) => {
            await notesCol.deleteOne({ _id: new ObjectId(req.params.id) });
            res.json({ message: "Nota eliminada" });
        });

        // --- VISUALIZADOR DE BASE DE DATOS (Página aparte) ---
        app.get('/admin/db', async (req, res) => {
            const allUsers = await usersCol.find().toArray();
            const allNotes = await notesCol.find().toArray();
            
            // Generamos un HTML rápido para ver los datos
            let html = `<h1>Visualizador de Base de Datos</h1>`;
            html += `<h2>Usuarios registrados:</h2><pre>${JSON.stringify(allUsers, null, 2)}</pre>`;
            html += `<h2>Todas las notas en el sistema:</h2><pre>${JSON.stringify(allNotes, null, 2)}</pre>`;
            html += `<br><a href="/">Volver al Inicio</a>`;
            res.send(html);
        });

        // --- DETECCIÓN DINÁMICA DE IP Y ARRANQUE ---
        app.listen(PORT, '0.0.0.0', () => {
            const interfaces = os.networkInterfaces();
            let serverIP = 'localhost';

            for (const name in interfaces) {
                for (const iface of interfaces[name]) {
                    if (iface.family === 'IPv4' && !iface.internal) {
                        serverIP = iface.address;
                    }
                }
            }

            console.log(`\n🚀 SERVIDOR ACTIVO`);
            console.log(`------------------------------------------`);
            console.log(`🏠 Local:   http://localhost:${PORT}`);
            console.log(`🌐 Red:     http://${serverIP}`);
            console.log(`📊 DB View: http://${serverIP}/admin/db`);
            console.log(`------------------------------------------\n`);
        });

    } catch (err) {
        console.error("❌ Error:", err);
    }
}

startServer();
