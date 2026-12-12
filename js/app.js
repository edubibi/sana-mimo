// Main App Entry Point
// Modules are now loaded globally via script tags

const ROUTES = {
    home: 'home',
    appointments: 'appointments',
    medications: 'medications',
    vitals: 'vitals'
};

document.addEventListener('DOMContentLoaded', () => {
    console.log('SANA App Initialized');
    handleRoute();

    window.addEventListener('hashchange', handleRoute);

    // Force date picker on click (since icon is hidden)
    document.addEventListener('click', (e) => {
        if (e.target && e.target.tagName === 'INPUT' && e.target.type === 'date') {
            if ('showPicker' in HTMLInputElement.prototype) {
                try {
                    e.target.showPicker();
                } catch (err) {
                    console.log('Picker already open or not allowed', err);
                }
            }
        }
    });

    // Splash Screen Logic
    setTimeout(() => {
        const splash = document.getElementById('splash-screen');
        if (splash) {
            splash.classList.add('hidden');
            setTimeout(() => {
                splash.style.display = 'none';
            }, 800);
        }
    }, 2500);

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW Registered!', reg))
            .catch(err => console.log('SW Failed', err));
    }
});

function handleRoute() {
    const hash = window.location.hash.slice(1) || 'home';
    console.log(`Navigating to: ${hash}`);

    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));

    const main = document.getElementById('content-area');

    switch (hash) {
        case ROUTES.home:
            renderHome(main);
            break;
        case ROUTES.appointments:
            window.AppointmentsModule.init();
            window.AppointmentsModule.renderList(main);
            break;
        case 'appointments/new':
            window.AppointmentsModule.init();
            window.AppointmentsModule.renderForm(main);
            break;
        default:
            if (hash.startsWith('appointments/edit/')) {
                const id = hash.split('/').pop();
                window.AppointmentsModule.init();
                window.AppointmentsModule.renderForm(main, id);
                break;
            }
            renderHome(main);
        case ROUTES.medications:
            window.MedicationsModule.init();
            window.MedicationsModule.renderList(main);
            break;
        case 'medications/new':
            window.MedicationsModule.init();
            window.MedicationsModule.renderForm(main);
            break;
        case ROUTES.vitals:
            window.VitalsModule.init();
            window.VitalsModule.renderSelection(main);
            break;
        case 'vitals/new':
            window.VitalsModule.init();
            window.VitalsModule.renderForm(main);
            break;
        case 'settings':
            renderSettings(main);
            break;
        case 'stats_bp':
            window.VitalsModule.init();
            window.VitalsModule.renderGraph(main, 'blood_pressure');
            break;
        case 'stats_heart':
            window.VitalsModule.init();
            window.VitalsModule.renderGraph(main, 'heart_rate');
            break;
        case 'stats_oxygen':
            window.VitalsModule.init();
            window.VitalsModule.renderGraph(main, 'oxygen');
            break;
        case 'stats_temp':
            window.VitalsModule.init();
            window.VitalsModule.renderGraph(main, 'temperature');
            break;
        case 'stats_weight':
            window.VitalsModule.init();
            window.VitalsModule.renderGraph(main, 'weight');
            break;
    }
}

function renderHome(container) {
    const appointments = storage.load('appointments') || [];
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    const upcoming = appointments
        .filter(a => a.date >= todayStr)
        .sort((a, b) => new Date(a.date + 'T' + (a.time || '00:00')) - new Date(b.date + 'T' + (b.time || '00:00')));

    const nextAppt = upcoming.length > 0 ? upcoming[0] : null;

    let appointmentHtml = '';
    if (nextAppt) {
        const dateObj = new Date(nextAppt.date + 'T00:00:00');
        const day = dateObj.getDate();
        const month = dateObj.toLocaleString('es-ES', { month: 'short' }).toUpperCase().replace('.', '');

        appointmentHtml = `
            <div class="dashboard-card" onclick="window.location.hash='appointments'" style="cursor:pointer; text-align:left;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <h3 style="margin:0; font-size:1rem; color:#555;">📅 Próxima cita</h3>
                    <span style="font-size:0.8rem; color:var(--color-sana-blue);">Ver todas →</span>
                </div>
                <div style="display:flex; gap:15px; align-items:center;">
                    <div style="background:#e3f2fd; color:var(--color-sana-blue); padding:8px 12px; border-radius:10px; text-align:center; min-width:60px;">
                        <span style="display:block; font-size:1.2rem; font-weight:700; line-height:1;">${day}</span>
                        <span style="display:block; font-size:0.7rem; font-weight:600;">${month}</span>
                    </div>
                    <div>
                        <div style="font-weight:700; color:#333; font-size:1.1rem;">${nextAppt.title}</div>
                        <div style="font-size:0.9rem; color:#666;">${nextAppt.time || '--:--'} h</div>
                    </div>
                </div>
            </div>
        `;
    } else {
        appointmentHtml = `
            <div class="dashboard-card" onclick="window.location.hash='appointments/new'" style="cursor:pointer; border: 2px dashed #ddd; background:#f9f9f9; box-shadow:none;">
                <div style="text-align:center; padding:10px;">
                    <span style="font-size:2rem; display:block; margin-bottom:5px; opacity:0.5;">📅</span>
                    <h3 style="margin:0; font-size:1rem; color:#888;">No tienes citas pendientes</h3>
                    <p style="margin:5px 0 0 0; font-size:0.8rem; color:var(--color-sana-blue);">+ Añadir cita</p>
                </div>
            </div>
        `;
    }

    container.innerHTML = `
        <section id="home-screen" class="screen active">
            <div class="hero-container" style="margin-bottom: 20px;">
                <img src="assets/images/sana_character.jpg" alt="SANA" class="hero-image">
                <div class="speech-bubble">
                    <h2>¡Hola! Soy SANA</h2>
                    <p>Estoy aquí para cuidar de ti.</p>
                </div>
            </div>
            
            <div style="margin-bottom: 20px;">
                ${appointmentHtml}
            </div>

            <div class="dashboard-grid">
                <div class="dashboard-card" onclick="window.location.hash='appointments'">
                    <span class="card-icon">📅</span>
                    <h3>Citas</h3>
                </div>
                <div class="dashboard-card" onclick="window.location.hash='medications'">
                    <span class="card-icon">💊</span>
                    <h3>Medicación</h3>
                </div>
                <div class="dashboard-card" onclick="window.location.hash='vitals'">
                    <span class="card-icon">❤️</span>
                    <h3>Mis datos</h3>
                </div>
            </div>

            <div style="margin-top: 20px; text-align: center;">
                <button onclick="window.App.showHelp()" style="background:none; border:none; color:#999; text-decoration:underline; cursor:pointer; font-size:0.85rem; padding:10px;">
                    ¿Cómo se usa esta app?
                </button>
            </div>

             <div style="margin-top: 10px; text-align: center; padding-bottom: 20px;">
                <button onclick="window.location.hash='settings'" style="background:none; border:none; color:#ccc; font-size:0.8rem; cursor:pointer;">
                    ⚙️ Configuración
                </button>
            </div>
        </section>
    `;
}

window.App = {
    showToast(message, type = 'error') {
        const existing = document.querySelector('.error-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `error-toast ${type}`;
        toast.innerHTML = `<span>${message}</span>`;

        document.body.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('visible'));

        setTimeout(() => {
            toast.classList.remove('visible');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    showConfirm(message, onConfirm) {
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.innerHTML = `
            <div class="confirm-box">
                <p class="confirm-message">${message}</p>
                <div class="confirm-actions">
                    <button id="confirm-yes" class="btn-danger">Sí, borrar</button>
                    <button id="confirm-no" class="btn-secondary">Cancelar</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        overlay.querySelector('#confirm-yes').onclick = () => {
            overlay.remove();
            onConfirm();
        };
        overlay.querySelector('#confirm-no').onclick = () => {
            overlay.remove();
        };
    },

    shareWhatsApp(title, date, time, location) {
        if (!date) return;
        const d = date.split('-');
        const dateFormatted = `${d[2]}-${d[1]}-${d[0]}`;
        const text = `CITA MÉDICA\n\nAsunto: ${title}\nCuándo: ${dateFormatted} a las ${time || '--:--'}\nDónde: ${location || 'Sin ubicación'}\n\n(Apuntado en mi app SANA)`;
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    },

    showInstallHelp() {
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.style.display = 'flex';

        let instructions = '';
        let title = '📲 Instalar SANA & MIMO';

        if (isIOS) {
            instructions = `
                <p style="margin-bottom:10px;">Para instalar en tu iPhone/iPad:</p>
                <ol style="text-align:left; margin-left:20px; line-height:1.6;">
                    <li>Pulsa el botón <strong>Compartir</strong> <img src="assets/icons/ios-share.png" style="height:20px; vertical-align:middle;" alt="compartir"> (abajo).</li>
                    <li>Baja y pulsa <strong>"Añadir a pantalla de inicio"</strong>.</li>
                    <li>Pulsa <strong>Añadir</strong> (arriba a la derecha).</li>
                </ol>
            `;
        } else {
            title = '📲 Instalar en Android';
            instructions = `
                <p style="margin-bottom:10px;">Para instalar en Android:</p>
                <ol style="text-align:left; margin-left:20px; line-height:1.6;">
                    <li>Pulsa los <strong>3 puntos</strong> ⋮ (arriba a la derecha en Chrome).</li>
                    <li>Pulsa <strong>"Instalar aplicación"</strong> o <strong>"Añadir a pantalla de inicio"</strong>.</li>
                    <li>Confirma pulsando <strong>Instalar</strong>.</li>
                </ol>
                <p style="margin-top:10px; font-size:0.8rem; color:#666;">Si no te aparece, abre esta página en Google Chrome.</p>
            `;
        }

        overlay.innerHTML = `
            <div class="confirm-box" style="max-width:350px;">
                <h3 style="margin-top:0; color:var(--color-primary);">${title}</h3>
                <div class="confirm-message" style="font-size:0.95rem;">${instructions}</div>
                <button id="close-help" class="btn-primary" style="margin-top:15px; width:100%;">Entendido</button>
            </div>
        `;

        document.body.appendChild(overlay);
        overlay.querySelector('#close-help').onclick = () => overlay.remove();
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    },

    showHelp() {
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.style.display = 'flex';

        overlay.innerHTML = `
            <div class="confirm-box" style="max-width:350px; text-align:left;">
                <h3 style="margin-top:0; color:var(--color-primary); text-align:center;">👵 ¿Cómo funciona SANA?</h3>
                <div class="confirm-message" style="font-size:0.95rem; line-height:1.6;">
                    <p style="margin-bottom:10px;"><strong>1. 📅 Citas:</strong> Apunta tus visitas al médico para no olvidarlas. Puedes avisar a tu familia por WhatsApp.</p>
                    <p style="margin-bottom:10px;"><strong>2. 💊 Medicación:</strong> Anota tus pastillas y marca cuando te las tomes.</p>
                    <p style="margin-bottom:10px;"><strong>3. ❤️ Mis datos:</strong> Guarda tu tensión, azúcar o peso y mira tu progreso.</p>
                    <hr style="border:0; border-top:1px solid #eee; margin:15px 0;">
                    <p style="font-size:0.9rem; color:#555;"><em>Consejo: Pulsa el botón <strong>"Añadir a inicio"</strong> o usa "Configurar en este móvil" para tener la app a mano.</em></p>
                </div>
                <button id="close-app-help" class="btn-primary" style="margin-top:15px; width:100%;">¡Entendido!</button>
            </div>
        `;

        document.body.appendChild(overlay);
        overlay.querySelector('#close-app-help').onclick = () => overlay.remove();
        overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    },

    clearAppData() {
        if (confirm('¿Has confirmado el borrado?')) {
            if (confirm('Se borrarán TODAS las citas, medicinas y constantes.\n\n¿Estás seguro?')) {
                try {
                    localStorage.clear();
                    alert('Datos borrados.');
                    window.location.href = window.location.pathname + '?v=' + Date.now();
                } catch (e) {
                    alert('ERROR: No se pudo borrar la memoria.');
                }
            }
        }
    },

    exportData() {
        try {
            const payload = window.storage.exportAll();
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const date = new Date().toISOString().slice(0, 10);
            a.href = url;
            a.download = `sana-mimo-copia-${date}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            this.showToast('Copia de seguridad descargada.', 'success');
        } catch (e) {
            console.error(e);
            this.showToast('No se pudo exportar la copia.', 'error');
        }
    },

    importDataFromFile(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const payload = JSON.parse(reader.result);
                this.showConfirm('Esto importará los datos de la copia. Tus datos actuales con las mismas claves se reemplazarán. ¿Continuar?', () => {
                    window.storage.importAll(payload);
                    this.showToast('Copia restaurada.', 'success');
                    setTimeout(() => window.location.hash = 'home', 400);
                    setTimeout(() => handleRoute(), 450);
                });
            } catch (e) {
                console.error(e);
                this.showToast('El archivo no es válido.', 'error');
            }
        };
        reader.readAsText(file);
    }
};

function renderSettings(container) {
    container.innerHTML = `
        <section class="screen active">
            <div class="section-header">
                <button class="back-btn" onclick="window.location.hash='home'">← Volver</button>
                <h2>Configuración</h2>
            </div>
            
            <div class="dashboard-card" style="margin-bottom:20px; text-align:left; cursor:default;">
                <h3 style="margin-top:0;">📲 Instalar en el móvil</h3>
                <p style="color:#666; font-size:0.9rem;">Para tener SANA & MIMO como una app en tu pantalla de inicio, ábrela desde una dirección web (https) y usa esta ayuda.</p>
                <button onclick="window.App.showInstallHelp()" class="btn-primary" style="margin-top:10px;">Ver cómo instalar</button>
            </div>

            <div class="dashboard-card" style="margin-bottom:20px; text-align:left; cursor:default;">
                <h3 style="margin-top:0;">💾 Copia de seguridad</h3>
                <p style="color:#666; font-size:0.9rem;">Tus datos se guardan solo en este dispositivo. Descarga una copia para no perderlos o para pasarlos a otro móvil.</p>
                <button onclick="window.App.exportData()" class="btn-primary" style="margin-top:10px; background:#607D8B;">Descargar copia</button>
                <label style="display:block; margin-top:10px;">
                    <span class="btn-secondary" style="display:inline-block; text-align:center; width:100%; cursor:pointer;">Restaurar una copia</span>
                    <input type="file" id="import-backup" accept="application/json" style="display:none" onchange="window.App.importDataFromFile(this.files[0])">
                </label>
            </div>

            <div class="dashboard-card" style="margin-bottom:20px; border: 1px solid #ffcdd2; background:#ffebee;">
                <h3 style="color:#c62828; margin-top:0;">Zona de peligro</h3>
                <p style="color:#666; font-size:0.9rem;">Si la app falla o quieres empezar de cero.</p>
                <button onclick="window.App.clearAppData()" style="background:#ef5350; color:white; border:none; padding:10px 20px; border-radius:8px; font-weight:bold; cursor:pointer; width:100%; margin-top:10px;">
                    🗑️ Borrar todos los datos
                </button>
            </div>
            
            <p style="text-align:center; color:#ccc; font-size:0.8rem; margin-top:30px;">Versión 2.0 (SANA & MIMO)</p>
        </section>
    `;
}
