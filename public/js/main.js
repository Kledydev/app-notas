// --- 1. GESTIÓN DE SESIÓN ---
// Recuperamos el usuario que inició sesión desde el almacenamiento del navegador
const currentUser = localStorage.getItem('currentUser');

// --- 2. LÓGICA DE AUTENTICACIÓN (LOGIN/REGISTRO) ---
let authMode = 'login';

// Cambia el texto del botón entre Login y Registro
function showAuth(mode) {
    authMode = mode;
    const btn = document.getElementById('auth-btn');
    const title = document.getElementById('auth-title');
    if (btn) btn.innerText = mode === 'login' ? 'Login' : 'Registrarse';
    if (title) title.innerText = mode === 'login' ? 'Bienvenido' : 'Crear Cuenta';
}

const authForm = document.getElementById('auth-form');
if (authForm) {
    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        try {
            const res = await fetch(`/api/${authMode}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            const data = await res.json();
            if (res.ok) {
                // GUARDAMOS EL USUARIO EN EL NAVEGADOR
                localStorage.setItem('currentUser', username);
                window.location.href = 'dashboard.html';
            } else {
                alert(data.message);
            }
        } catch (err) {
            alert("Error de conexión con el servidor");
        }
    });
}

// --- 3. GESTIÓN DE NOTAS (DASHBOARD) ---

// Función para cargar las notas filtradas por el autor actual
async function loadNotes() {
    const list = document.getElementById('notes-list');
    if (!list || !currentUser) return;

    try {
        // ENVIAMOS EL USUARIO COMO PARÁMETRO PARA QUE NO SE MEZCLEN
        const res = await fetch(`/api/notes?user=${currentUser}`);
        const notes = await res.json();
        
        list.innerHTML = notes.map(n => `
            <div class="note-card">
                <button class="delete-btn" onclick="deleteNote('${n._id}')">×</button>
                <div class="note-content">
                    <h3>${n.title}</h3>
                    <p>${n.content}</p>
                    <hr style="border:0; border-top:1px dashed rgba(255,255,255,0.2); margin:10px 0;">
                    <small style="opacity:0.6">Autor: ${n.author}</small>
                </div>
            </div>
        `).join('');
    } catch (err) {
        console.error("Error al cargar notas:", err);
    }
}

// Evento para guardar una nueva nota
const noteForm = document.getElementById('note-form');
if (noteForm) {
    noteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('note-title').value;
        const content = document.getElementById('note-content').value;

        try {
            await fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    title, 
                    content, 
                    author: currentUser // VINCULAMOS LA NOTA AL USUARIO ACTUAL
                })
            });
            noteForm.reset();
            loadNotes();
        } catch (err) {
            alert("No se pudo guardar la nota");
        }
    });
}

// Función para eliminar nota por ID
async function deleteNote(id) {
    if (confirm("¿Estás seguro de eliminar esta nota?")) {
        await fetch(`/api/notes/${id}`, { method: 'DELETE' });
        loadNotes();
    }
}

// --- 4. CONTROL DE ACCESO Y CIERRE DE SESIÓN ---
function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}
