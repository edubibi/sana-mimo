// Storage is now global 'window.storage'

window.MedicationsModule = {
    init() {
        this.cacheDOM();
        // Router handles rendering now
        if (!this.initialized) {
            this.bindEvents();
            this.initialized = true;
        }
    },

    cacheDOM() {
        this.container = document.getElementById('content-area');
    },

    bindEvents() {
        // Events are now handled via inline onclick attributes to prevent duplicates
    },

    saveMedication() {
        const name = document.getElementById('med-name').value;
        const dose = document.getElementById('med-dose').value;
        const freq = document.getElementById('med-freq').value;

        if (!name) {
            window.App.showToast('⚠️ El nombre del medicamento es obligatorio.', 'error');
            return;
        }

        const newMed = {
            id: Date.now().toString(),
            name,
            dose,
            freq,
            lastTaken: null
        };

        const meds = storage.load('medications') || [];
        meds.push(newMed);

        if (storage.save('medications', meds)) {
            window.location.hash = 'medications';
        }
    },

    deleteMedication(id) {
        window.App.showConfirm('¿Quieres borrar este medicamento?', () => {
            let meds = storage.load('medications') || [];
            meds = meds.filter(m => m.id !== id);
            storage.save('medications', meds);
            this.render();
            window.App.showToast('Tratamiento eliminado', 'success');
        });
    },

    toggleCheck(id) {
        let meds = storage.load('medications') || [];
        const medIndex = meds.findIndex(m => m.id === id);
        if (medIndex === -1) return;

        const todayStr = new Date().toDateString();
        const lastTakenStr = meds[medIndex].lastTaken ? new Date(meds[medIndex].lastTaken).toDateString() : '';

        if (lastTakenStr === todayStr) {
            // Undo take
            meds[medIndex].lastTaken = null;
        } else {
            // Take
            meds[medIndex].lastTaken = new Date().toISOString();
        }

        storage.save('medications', meds);
        this.render();
    },

    render() {
        const meds = storage.load('medications') || [];
        const todayStr = new Date().toDateString();

        let html = `
            <div class="module-header">
                <h2>🍑 Tratamientos de MIMO</h2>
                <button onclick="window.location.hash='medications/new'" class="btn btn-secondary">+ Medicamento</button>
            </div>
            
            <div class="mimo-intro" style="text-align:center; margin-bottom:20px;">
                <img src="assets/images/mimo_character.jpg" style="width:200px; height:200px; border-radius:50%; margin:0 auto; object-fit:cover;" class="floating">
                <p style="color:var(--color-mimo-dark); font-weight:600;">"¡No olvides tu medicina!"</p>
            </div>

            <div class="medications-list">
        `;

        if (meds.length === 0) {
            html += `
                <div class="empty-state">
                    <p>No hay tratamientos activos.</p>
                </div>
            `;
        } else {
            meds.forEach(med => {
                const lastTakenStr = med.lastTaken ? new Date(med.lastTaken).toDateString() : '';
                const isTakenToday = lastTakenStr === todayStr;

                html += `
                    <div class="card med-card" style="border-left: 5px solid ${isTakenToday ? 'var(--color-success)' : 'var(--color-text-muted)'}">
                        <div class="med-info">
                            <h3>${med.name}</h3>
                            <p>${med.dose || ''} ${med.freq ? '• ' + med.freq : ''}</p>
                        </div>
                        <div class="med-actions" style="display:flex; align-items:center; gap:10px;">
                            <button class="check-med-btn" onclick="window.MedicationsModule.toggleCheck('${med.id}')" style="background:none; font-size:1.5rem; opacity:${isTakenToday ? 1 : 0.3}" title="${isTakenToday ? 'Tomado hoy' : 'Marcar como tomado'}">
                                ${isTakenToday ? '✅' : '⬜'}
                            </button>
                            <button class="delete-med-btn" onclick="window.MedicationsModule.deleteMedication('${med.id}')" style="background:none;" title="Eliminar tratamiento">🗑️</button>
                        </div>
                    </div>
                `;
            });
        }

        html += `</div>`;
        this.container.innerHTML = html;
        // Re-attach save listener manually for the form if it exists in this view (it doesn't, it's in add form)
    },

    renderAddForm() {
        this.container.innerHTML = `
            <div class="form-container fade-in">
                <h2>Nuevo Tratamiento</h2>
                <form id="add-med-form">
                    <div class="form-group">
                        <label>Medicamento *</label>
                        <input type="text" id="med-name" placeholder="Ej: Paracetamol" required>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Dosis / Info</label>
                            <input type="text" id="med-dose" placeholder="1 pastilla">
                        </div>
                        <div class="form-group">
                            <label>Frecuencia</label>
                            <input type="text" id="med-freq" placeholder="Cada 8 horas">
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="button" id="btn-cancel-med" class="btn btn-primary" style="background-color:#ccc;" onclick="window.location.hash='medications'">Cancelar</button>
                        <button type="button" id="btn-save-med" class="btn btn-secondary" onclick="window.MedicationsModule.saveMedication()">Guardar</button>
                    </div>
                </form>
            </div>
        `;
    },

    // Alias usados por el router
    renderList(container) {
        if (container) this.container = container;
        this.render();
    },

    renderForm(container) {
        if (container) this.container = container;
        this.renderAddForm();
    }
};
