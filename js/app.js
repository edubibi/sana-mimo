// Main App Entry Point
// Modules are now loaded globally via script tags

const ROUTES = {
    home: 'home',
    appointments: 'appointments',
    medications: 'medications',
    vitals: 'vitals',
    settings: 'settings'
};

const EMERGENCY_NUMBER = '112';
const EMERGENCY_NAME = 'Emergencias (112)';
const SOS_SECONDS = 5;

let sosTimer = null;

function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[character]));
}

function hasProfile() {
    return window.storage.getProfile().name.trim().length > 0;
}

function pad2(number) {
    return String(number).padStart(2, '0');
}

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
    }, 1500);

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

    const main = document.getElementById('content-area');
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));

    // First run: ask for the name before anything else (SOS always allowed).
    if (!hasProfile() && hash !== 'onboarding' && hash !== 'sos') {
        renderOnboarding(main);
        window.App.refreshQuickBar();
        return;
    }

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
        case ROUTES.settings:
            renderSettings(main);
            break;
        case 'onboarding':
            renderOnboarding(main);
            break;
        case 'sos':
            if (hasProfile()) {
                renderHome(main);
            } else {
                renderOnboarding(main);
            }
            setTimeout(() => window.App.openSOS(), 400);
            break;
        case 'familiar':
            if (hasProfile()) {
                renderHome(main);
                setTimeout(() => window.App.callFamily(), 400);
            } else {
                renderOnboarding(main);
            }
            break;
        default:
            if (hash.startsWith('appointments/edit/')) {
                const id = hash.split('/').pop();
                window.AppointmentsModule.init();
                window.AppointmentsModule.renderForm(main, id);
            } else if (hash.startsWith('stats_')) {
                window.VitalsModule.init();
                window.VitalsModule.renderSelection(main);
            } else {
                renderHome(main);
            }
    }

    window.App.refreshQuickBar();
}

function renderOnboarding(container) {
    const existing = document.getElementById('quick-help-bar');
    if (existing) existing.classList.add('is-hidden');

    container.innerHTML = `
        <section class="screen active onboarding">
            <img src="assets/images/splash_logo.jpg" alt="SANA & MIMO" class="onboarding-logo">
            <h2>¡Hola! ¿Cómo te llamas?</h2>
            <p class="onboarding-sub">Así podré saludarte por tu nombre.</p>
            <form id="onboarding-form" onsubmit="event.preventDefault(); window.App.saveOnboardingName();">
                <input type="text" id="onboarding-name" class="big-input onb-input"
                       placeholder="Escribe tu nombre" autocomplete="given-name"
                       autocapitalize="words" maxlength="30" required>
                <p class="onb-note">🔒 Tus datos se guardan <strong>solo en este móvil</strong>.</p>
                <button type="submit" class="btn-primary big-btn onb-submit">Empezar</button>
            </form>
        </section>
    `;

    const input = document.getElementById('onboarding-name');
    if (input) {
        setTimeout(() => {
            try { input.focus(); } catch (e) { /* ignore */ }
        }, 300);
    }
}

function renderHome(container) {
    const profile = window.storage.getProfile();
    const name = profile.name.trim();
    const appointments = window.storage.load('appointments') || [];
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

    const upcoming = appointments
        .filter(a => a.date >= todayStr)
        .sort((a, b) => new Date(a.date + 'T' + (a.time || '00:00')) - new Date(b.date + 'T' + (b.time || '00:00')));

    const nextAppt = upcoming.length > 0 ? upcoming[0] : null;
    const familyConfigured = Boolean((profile.contactPhone || '').trim());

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
                        <div style="font-weight:700; color:#333; font-size:1.1rem;">${escapeHtml(nextAppt.title)}</div>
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
            <div class="hero-container" style="margin-bottom: 14px;">
                <img src="assets/images/sana_character.jpg" alt="SANA" class="hero-image">
                <div class="speech-bubble">
                    <h2>¡Hola${name ? ', ' + escapeHtml(name.split(' ')[0]) : ''}!</h2>
                    <p>Estoy aquí para cuidar de ti.</p>
                </div>
            </div>

            ${!familyConfigured ? `
            <button type="button" class="family-hint" onclick="window.App.setupFamily()">
                <span aria-hidden="true">👪</span>
                <span>Añade un familiar de confianza para llamarle con un toque.<br>
                <em>Solo se guarda en este móvil.</em></span>
            </button>` : ''}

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

             <div style="margin-top: 10px; text-align: center; padding-bottom: 10px;">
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

    refreshQuickBar() {
        const bar = document.getElementById('quick-help-bar');
        if (!bar) return;

        const profile = window.storage.getProfile();
        const label = document.getElementById('quick-family-label');
        const configured = Boolean((profile.contactPhone || '').trim());

        if (label) {
            const shortName = (profile.contactName || '').trim().split(' ')[0];
            label.textContent = configured && shortName ? shortName : 'Familiar';
        }

        bar.classList.toggle('is-hidden', !hasProfile());
    },

    saveOnboardingName() {
        const input = document.getElementById('onboarding-name');
        const name = (input ? input.value : '').trim().replace(/\s+/g, ' ');

        if (name.length < 2) {
            this.showToast('Escribe tu nombre, por favor.', 'error');
            if (input) input.focus();
            return;
        }

        window.storage.saveProfile({ name });
        this.refreshQuickBar();
        this.showToast(`¡Encantada, ${escapeHtml(name.split(' ')[0])}!`, 'success');

        if (window.location.hash === '#home' || window.location.hash === '') {
            handleRoute();
        } else {
            window.location.hash = 'home';
        }
    },

    saveNameFromSettings() {
        const input = document.getElementById('settings-name');
        const name = (input ? input.value : '').trim().replace(/\s+/g, ' ');

        if (name.length < 2) {
            this.showToast('Escribe un nombre válido.', 'error');
            return;
        }

        window.storage.saveProfile({ name });
        this.refreshQuickBar();
        this.showToast('Nombre guardado.', 'success');
    },

    /** Muestra el dialogo para guardar el telefono del familiar (local). */
    setupFamily(options = {}) {
        const existing = document.getElementById('family-modal');
        if (existing) existing.remove();

        const profile = window.storage.getProfile();
        const overlay = document.createElement('div');
        overlay.id = 'family-modal';
        overlay.className = 'confirm-overlay';
        overlay.innerHTML = `
            <div class="confirm-box" role="dialog" aria-modal="true" aria-labelledby="family-title">
                <h3 id="family-title" style="margin-top:0; color:var(--color-primary);">👪 Familiar de confianza</h3>
                <p class="confirm-message" style="font-size:0.92rem;">
                    Pon el teléfono de la persona a la que quieres llamar con un toque.<br>
                    <strong>🔒 Solo se guarda en este móvil.</strong> No se envía a internet.
                </p>
                <div class="form-group">
                    <label for="fam-name">Nombre (opcional)</label>
                    <input type="text" id="fam-name" class="big-input" placeholder="Ej: Ana (mi hija)"
                           value="${escapeHtml(profile.contactName)}" maxlength="30">
                </div>
                <div class="form-group">
                    <label for="fam-phone">Teléfono *</label>
                    <input type="tel" id="fam-phone" class="big-input" inputmode="tel"
                           placeholder="Ej: 612 34 56 78" value="${escapeHtml(profile.contactPhone)}" maxlength="20">
                </div>
                <div class="confirm-actions" style="margin-top:12px;">
                    <button type="button" class="btn-secondary" id="fam-cancel">Cancelar</button>
                    <button type="button" class="btn-primary" id="fam-save" style="width:auto;">Guardar</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const close = () => overlay.remove();

        const save = () => {
            const nameInput = document.getElementById('fam-name');
            const phoneInput = document.getElementById('fam-phone');
            const contactName = (nameInput ? nameInput.value : '').trim();
            const contactPhone = (phoneInput ? phoneInput.value : '').trim();
            const digits = contactPhone.replace(/[^\d]/g, '');

            if (digits.length < 6) {
                this.showToast('Escribe un teléfono válido.', 'error');
                if (phoneInput) phoneInput.focus();
                return;
            }

            window.storage.saveProfile({ contactName, contactPhone });
            close();
            this.refreshQuickBar();
            this.showToast('Familiar guardado en este móvil.', 'success');

            if (window.location.hash === '#settings') {
                setTimeout(() => handleRoute(), 150);
            }

            if (options.callAfterSave) {
                setTimeout(() => this.callFamily(), 250);
            }
        };

        overlay.querySelector('#fam-save').onclick = save;
        overlay.querySelector('#fam-cancel').onclick = close;
        overlay.onclick = (e) => { if (e.target === overlay) close(); };
        overlay.querySelector('#fam-phone').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') save();
        });

        setTimeout(() => {
            const phoneInput = document.getElementById('fam-phone');
            if (phoneInput && !phoneInput.value) phoneInput.focus();
        }, 200);
    },

    /** Llama al familiar configurado. */
    callFamily() {
        const profile = window.storage.getProfile();
        const phone = (profile.contactPhone || '').trim();

        if (!phone) {
            this.setupFamily({ callAfterSave: true });
            return;
        }

        const dialable = phone.replace(/[^\d+]/g, '');
        window.location.href = 'tel:' + dialable;
    },

    /** SOS: cuenta atras y llamada al 112. */
    openSOS() {
        this.stopSOSTimer();
        const previous = document.getElementById('sos-overlay');
        if (previous) previous.remove();

        if (navigator.vibrate) {
            try { navigator.vibrate([250, 120, 250]); } catch (e) { /* ignore */ }
        }

        const overlay = document.createElement('div');
        overlay.id = 'sos-overlay';
        overlay.className = 'sos-overlay';
        overlay.setAttribute('role', 'alertdialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'sos-title');
        overlay.innerHTML = `
            <div class="sos-panel">
                <div class="sos-icon" aria-hidden="true">🚨</div>
                <h2 id="sos-title">¿Necesitas ayuda?</h2>
                <p>Se llamará al <strong>${EMERGENCY_NUMBER}</strong> en</p>
                <div class="sos-count" id="sos-count" aria-live="assertive">${SOS_SECONDS}</div>
                <p class="sos-hint">Si ha sido sin querer, pulsa <strong>Cancelar</strong>.</p>
                <button type="button" class="sos-cancel" onclick="window.App.cancelSOS()">CANCELAR</button>
                <a class="sos-call-now" href="tel:${EMERGENCY_NUMBER}" onclick="window.App.stopSOSTimer()">📞 Llamar ahora al ${EMERGENCY_NUMBER}</a>
            </div>
        `;

        document.body.appendChild(overlay);

        let remaining = SOS_SECONDS;
        window.sosTimer = setInterval(() => {
            const countEl = document.getElementById('sos-count');
            if (!countEl) {
                window.App.stopSOSTimer();
                return;
            }

            remaining -= 1;

            if (remaining <= 0) {
                window.App.startEmergencyCall();
                return;
            }

            countEl.textContent = String(remaining);
        }, 1000);

        sosTimer = window.sosTimer;
    },

    stopSOSTimer() {
        if (window.sosTimer) {
            clearInterval(window.sosTimer);
            window.sosTimer = null;
        }
        sosTimer = null;
    },

    cancelSOS() {
        this.stopSOSTimer();
        const overlay = document.getElementById('sos-overlay');
        if (overlay) overlay.remove();
        this.showToast('Llamada cancelada.', 'success');
    },

    closeSOS() {
        this.stopSOSTimer();
        const overlay = document.getElementById('sos-overlay');
        if (overlay) overlay.remove();
    },

    startEmergencyCall() {
        this.stopSOSTimer();

        const overlay = document.getElementById('sos-overlay');
        if (!overlay) return;

        const profile = window.storage.getProfile();
        const familyPhone = (profile.contactPhone || '').trim();

        overlay.innerHTML = `
            <div class="sos-panel">
                <div class="sos-icon" aria-hidden="true">📞</div>
                <h2 id="sos-title">Llamando al ${EMERGENCY_NUMBER}</h2>
                <p>Mantén la calma. Si el teléfono no se abre solo, pulsa el botón amarillo.</p>
                <a class="sos-call-now" href="tel:${EMERGENCY_NUMBER}">LLAMAR AL ${EMERGENCY_NUMBER}</a>
                ${familyPhone ? `
                <button type="button" class="sos-family" onclick="window.App.callFamily()">
                    👪 Avisar a ${escapeHtml(profile.contactName || 'mi familiar')}
                </button>` : ''}
                <button type="button" class="sos-cancel sos-close" onclick="window.App.closeSOS()">Cerrar</button>
            </div>
        `;

        // Intento de abrir el marcador automaticamente (puede requerir pulsar el boton).
        try {
            window.location.href = 'tel:' + EMERGENCY_NUMBER;
        } catch (e) {
            console.log('No se pudo abrir el telefono automaticamente', e);
        }
    },

    showConfirm(message, onConfirm, confirmLabel = 'Sí, borrar') {
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';
        overlay.innerHTML = `
            <div class="confirm-box">
                <p class="confirm-message">${message}</p>
                <div class="confirm-actions">
                    <button id="confirm-yes" class="btn-danger">${confirmLabel}</button>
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
                    <p style="margin-bottom:10px;"><strong>4. 🚨 SOS:</strong> El botón rojo de abajo llama al <strong>112</strong>. Tienes 5 segundos para cancelar si lo has pulsado sin querer.</p>
                    <p style="margin-bottom:10px;"><strong>5. 👪 Familiar:</strong> El botón verde llama a la persona de confianza que hayas guardado. Su teléfono se queda solo en este móvil.</p>
                    <hr style="border:0; border-top:1px solid #eee; margin:15px 0;">
                    <p style="font-size:0.9rem; color:#555;"><em>Consejo: instala la app en tu pantalla de inicio para tenerla siempre a mano.</em></p>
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
            if (confirm('Se borrarán TODAS las citas, medicinas, constantes y tu nombre.\n\n¿Estás seguro?')) {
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
                    try {
                        window.storage.importAll(payload);
                        this.refreshQuickBar();
                        this.showToast('Copia restaurada.', 'success');
                        setTimeout(() => {
                            window.location.hash = 'home';
                            handleRoute();
                        }, 400);
                    } catch (error) {
                        console.error(error);
                        this.showToast('El archivo no es válido.', 'error');
                    }
                }, 'Sí, restaurar');
            } catch (e) {
                console.error(e);
                this.showToast('El archivo no es válido.', 'error');
            }
        };
        reader.readAsText(file);
    }
};

function renderSettings(container) {
    const profile = window.storage.getProfile();
    const configured = Boolean((profile.contactPhone || '').trim());

    container.innerHTML = `
        <section class="screen active">
            <div class="section-header">
                <button class="back-btn" onclick="window.location.hash='home'">← Volver</button>
                <h2>Configuración</h2>
            </div>

            <div class="dashboard-card" style="margin-bottom:20px; text-align:left; cursor:default;">
                <h3 style="margin-top:0;">👤 Mi nombre</h3>
                <p style="color:#666; font-size:0.9rem;">Así te saluda la app al abrirla.</p>
                <div class="form-group" style="margin-top:10px;">
                    <input type="text" id="settings-name" class="big-input" maxlength="30"
                           value="${escapeHtml(profile.name)}" autocapitalize="words">
                </div>
                <button onclick="window.App.saveNameFromSettings()" class="btn-primary">Guardar nombre</button>
            </div>

            <div class="dashboard-card" style="margin-bottom:20px; text-align:left; cursor:default;">
                <h3 style="margin-top:0;">👪 Familiar de confianza</h3>
                <p style="color:#666; font-size:0.9rem;">
                    El botón verde llama directamente a esta persona.
                    <strong>🔒 El teléfono se guarda solo en este móvil</strong>, no se envía a internet.
                </p>
                ${configured ? `
                    <p style="margin-top:10px; font-size:1rem;">
                        <strong>${escapeHtml(profile.contactName || 'Familiar')}</strong><br>
                        <span style="color:#555;">${escapeHtml(profile.contactPhone)}</span>
                    </p>
                    <button onclick="window.App.callFamily()" class="btn-primary" style="background:#2e7d32;">📞 Llamar ahora</button>
                    <button onclick="window.App.setupFamily()" class="btn-secondary" style="margin-top:10px; width:100%;">Cambiar número</button>
                ` : `
                    <button onclick="window.App.setupFamily()" class="btn-primary" style="background:#2e7d32;">Añadir teléfono del familiar</button>
                `}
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

            <p style="text-align:center; color:#ccc; font-size:0.8rem; margin-top:30px;">Versión 3.0 (SANA & MIMO)</p>
        </section>
    `;

    window.App.refreshQuickBar();
}
