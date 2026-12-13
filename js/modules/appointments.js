// Storage is now global 'window.storage'

window.AppointmentsModule = {
    init() {
        this.cacheDOM();
        if (!this.initialized) {
            this.bindEvents();
            this.initialized = true;
        }
    },

    cacheDOM() {
        this.container = document.getElementById('content-area');
    },

    bindEvents() {
        // Events handled via inline onclick
    },

    saveAppointment() {
        try {
            const title = document.getElementById('appt-title').value;
            const date = document.getElementById('appt-date').value;
            const time = document.getElementById('appt-time').value;
            const doctorInput = document.getElementById('appt-doctor');
            const doctor = doctorInput ? doctorInput.value : '';
            const location = document.getElementById('appt-location').value;
            const notesInput = document.getElementById('appt-notes');
            const notes = notesInput ? notesInput.value : '';

            if (!title || !date) {
                window.App.showToast('El título y la fecha son obligatorios.', 'error');
                return;
            }

            const editId = document.getElementById('appt-id') ? document.getElementById('appt-id').value : null;
            const appointments = storage.load('appointments') || [];

            if (editId) {
                const index = appointments.findIndex(a => a.id === editId);
                if (index !== -1) {
                    appointments[index] = { ...appointments[index], title, date, time, doctor, location, notes };
                }
            } else {
                const newAppt = {
                    id: Date.now().toString(),
                    title, date, time, doctor, location, notes,
                    createdAt: new Date().toISOString()
                };
                appointments.push(newAppt);
            }

            if (storage.save('appointments', appointments)) {
                window.App.showToast('Cita guardada.', 'success');
                window.location.hash = 'appointments';
            }
        } catch (error) {
            console.error(error);
            window.App.showToast('Error al guardar: ' + error.message, 'error');
        }
    },

    deleteAppointment(id) {
        window.App.showConfirm('¿Seguro que quieres borrar esta cita?', () => {
            const appointments = storage.load('appointments') || [];
            const filtered = appointments.filter(a => a.id !== id);
            storage.save('appointments', filtered);
            window.location.hash = 'home';
            setTimeout(() => window.location.hash = 'appointments', 10);
        });
    },

    renderList(container) {
        const appointments = storage.load('appointments') || [];
        appointments.sort((a, b) => new Date(a.date + 'T' + (a.time || '00:00')) - new Date(b.date + 'T' + (b.time || '00:00')));

        container.innerHTML = `
            <section class="screen active">
                <div class="section-header">
                    <button class="back-btn" onclick="window.location.hash='home'">← Volver</button>
                    <h2>Citas médicas</h2>
                </div>
                <p style="text-align:center; color:#666; font-size:0.9rem; margin-bottom:20px; padding:0 10px;">
                    Guarda aquí tus visitas al médico para no olvidarlas.
                </p>
                
                <div class="list-container">
                    ${appointments.length === 0 ?
                `<div style="text-align:center; padding:20px;">
                            <p class="empty-state">No hay citas próximas.</p>
                            <p style="font-size:0.9rem; color:#888;">Pulsa el botón + para añadir una.</p>
                         </div>`
                : appointments.map(appt => this.createAppointmentCard(appt)).join('')}
                </div>

                <button class="fab-btn" onclick="window.location.hash='appointments/new'" aria-label="Añadir cita">+</button>
            </section>
        `;
    },

    createAppointmentCard(appt) {
        const dateObj = new Date(appt.date + 'T00:00:00');
        const day = dateObj.getDate();
        const month = dateObj.toLocaleString('es-ES', { month: 'short' }).toUpperCase().replace('.', '');

        return `
            <div class="appt-card">
                <div class="appt-left">
                    <div class="appt-date-box">
                        <span class="appt-day">${day}</span>
                        <span class="appt-month">${month}</span>
                    </div>
                    <div class="appt-time-badge">
                        ${appt.time || '--:--'}
                    </div>
                </div>
                
                <div class="appt-content">
                    <h3 class="appt-title">${appt.title}</h3>
                    ${appt.doctor ? `<div class="appt-doctor">Dr/a. ${appt.doctor}</div>` : ''}
                    
                    <div class="appt-location">
                        <span>📍</span> ${appt.location || 'Sin ubicación'}
                    </div>

                    ${appt.notes ? `<div class="appt-notes" style="margin-top:8px; border-top:1px dashed #eee; padding-top:5px;">
                        <em style="color:#666;">"${appt.notes}"</em>
                    </div>` : ''}

                    <div class="appt-actions" style="margin-top:10px; text-align:right; display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
                        <button onclick="window.App.shareWhatsApp('${(appt.title || '').replace(/'/g, "\\'")}', '${appt.date}', '${appt.time || ''}', '${(appt.location || '').replace(/'/g, "\\'")}')" 
                            style="background:#E8F5E9; border:none; font-size:0.9rem; cursor:pointer; color:#2E7D32; padding:5px 10px; border-radius:8px;">
                            WhatsApp
                        </button>
                        <button onclick="window.location.hash='appointments/edit/${appt.id}'" 
                            style="background:#F5F5F5; border:none; font-size:0.9rem; cursor:pointer; color:#1565C0; padding:5px 10px; border-radius:8px;">
                            Editar
                        </button>
                        <button onclick="window.AppointmentsModule.deleteAppointment('${appt.id}')" 
                            style="background:#FFEBEE; border:none; font-size:0.9rem; cursor:pointer; color:#c62828; padding:5px 10px; border-radius:8px;">
                            Borrar
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    renderForm(container, apptId = null) {
        let appt = { title: '', date: '', time: '', doctor: '', location: '', notes: '' };
        let isEdit = false;

        if (apptId) {
            const appointments = storage.load('appointments') || [];
            const found = appointments.find(a => a.id === apptId);
            if (found) {
                appt = found;
                isEdit = true;
            }
        }

        container.innerHTML = `
            <section class="screen active">
                <div class="section-header">
                    <button class="back-btn" onclick="window.location.hash='appointments'">← Cancelar</button>
                    <h2>${isEdit ? 'Editar cita' : 'Nueva cita'}</h2>
                </div>
                
                <div class="sana-form-container">
                    <p class="form-intro" style="text-align:center; color:#666; margin-bottom:20px; font-size:0.95rem;">
                        Rellena lo que sepas. Solo el título y la fecha son obligatorios.
                    </p>
                    <form id="add-appointment-form" onsubmit="event.preventDefault(); window.AppointmentsModule.saveAppointment();">
                        <input type="hidden" id="appt-id" value="${appt.id || ''}">
                        <div class="form-group">
                            <label for="appt-title">Título (Ej: Cardiólogo) *</label>
                            <input type="text" id="appt-title" class="big-input" required placeholder="Ej: Revisión vista" value="${appt.title}">
                        </div>
                        
                        <div class="form-row" style="align-items: flex-start;">
                            <div class="form-group">
                                <label for="appt-date">Día *</label>
                                <input type="date" id="appt-date" class="big-input" required value="${appt.date}" style="min-width: 0;">
                                <small style="color:#666; font-size:0.75rem; margin-top:4px; display:block;">Toca para elegir día</small>
                            </div>
                            <div class="form-group">
                                <label for="appt-time">Hora</label>
                                <input type="time" id="appt-time" class="big-input" value="${appt.time}" style="min-width: 0;">
                                <small style="color:#666; font-size:0.75rem; margin-top:4px; display:block;">Toca para elegir hora</small>
                            </div>
                        </div>

                        <div class="form-group">
                            <label for="appt-location">Lugar / Notas</label>
                            <textarea id="appt-location" rows="2" placeholder="Ej: Consulta 204, llevar análisis...">${appt.location || ''}${appt.location && appt.notes ? ' - ' : ''}${appt.notes || ''}</textarea>
                        </div>

                        <div class="form-actions" style="margin-top:20px; padding-bottom:40px;">
                            <button type="submit" class="btn-primary big-btn">${isEdit ? 'Guardar cambios' : 'Guardar cita'}</button>
                        </div>
                    </form>
                </div>
            </section>
        `;
    }
};
