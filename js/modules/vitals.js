// Storage is now global 'window.storage'

window.VitalsModule = {
    init() {
        this.cacheDOM();
        // Router handles rendering
        if (!this.initialized) {
            this.bindEvents();
            this.initialized = true;
        }
    },

    cacheDOM() {
        this.container = document.getElementById('content-area');
    },

    bindEvents() {
        if (!this.container) return;
        this.container.removeEventListener('click', this.handleClick);
        this.handleClick = (e) => {
            if (e.target.closest('#btn-save-vital')) {
                e.preventDefault();
                this.saveVital();
            } else if (e.target.closest('.delete-vital-btn')) {
                const btn = e.target.closest('.delete-vital-btn');
                this.deleteVital(btn.dataset.id);
            }
        };
        this.container.addEventListener('click', this.handleClick);
    },

    // New helper to pre-select type
    goToAdd(type) {
        this.selectedType = type; // Store temporarily
        window.location.hash = 'vitals/new';
    },

    saveVital() {
        const type = document.getElementById('vital-type').value;
        const value1 = document.getElementById('vital-val1').value;
        const value2 = document.getElementById('vital-val2').value; // Optional (e.g. Diastolic)
        const value3El = document.getElementById('vital-val3');
        const value3 = value3El ? value3El.value : ''; // Optional Heart Rate
        const date = document.getElementById('vital-date').value;
        const time = document.getElementById('vital-time').value;

        if (!value1 || !date) {
            window.App.showToast('⚠️ El valor y la fecha son obligatorios', 'error');
            return;
        }

        const newVital = {
            id: Date.now().toString(),
            type,
            value1,
            value2,
            value3,
            date,
            time,
            createdAt: new Date().toISOString()
        };

        const vitals = window.storage.load('vitals') || [];
        vitals.push(newVital);
        // Sort newest first
        vitals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        window.storage.save('vitals', vitals);
        window.location.hash = 'vitals';
        window.App.showToast('Dato guardado correctamente', 'success');
    },

    deleteVital(id) {
        window.App.showConfirm('¿Borrar este registro?', () => {
            let vitals = window.storage.load('vitals') || [];
            vitals = vitals.filter(v => v.id !== id);
            window.storage.save('vitals', vitals);
            this.render();
            window.App.showToast('Registro eliminado', 'success');
        });
    },

    printReport() {
        const vitals = window.storage.load('vitals') || [];
        if (vitals.length === 0) {
            window.App.showToast('No hay datos para imprimir', 'error');
            return;
        }

        // Create a printable section
        const printArea = document.createElement('div');
        printArea.id = 'print-area';
        printArea.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
            background: white; z-index: 9999; padding: 40px; 
            font-family: Arial, sans-serif; overflow-y: auto;
        `;

        let tableHtml = `
            <div style="text-align:center; margin-bottom:30px;">
                <h1>Informe de Salud - SANA</h1>
                <p>Generado el: ${new Date().toLocaleDateString('es-ES')}</p>
            </div>
            <table style="width:100%; border-collapse:collapse;">
                <thead>
                    <tr style="border-bottom:2px solid #333; text-align:left;">
                        <th style="padding:10px;">Fecha</th>
                        <th style="padding:10px;">Tipo</th>
                        <th style="padding:10px;">Valor</th>
                        <th style="padding:10px;">Notas</th>
                    </tr>
                </thead>
                <tbody>
        `;

        vitals.forEach(v => {
            const dateStr = new Date(v.date).toLocaleDateString();
            const typeLabel = this.getVitalLabel(v.type);
            let valStr = `${v.value1}${v.value2 ? '/' + v.value2 : ''} ${this.getVitalUnit(v.type)}`;
            if (v.type === 'bp' && v.value3) valStr += ` (Pulso: ${v.value3})`;

            tableHtml += `
                <tr style="border-bottom:1px solid #ccc;">
                    <td style="padding:10px;">${dateStr} ${v.time || ''}</td>
                    <td style="padding:10px;">${typeLabel}</td>
                    <td style="padding:10px; font-weight:bold;">${valStr}</td>
                    <td style="padding:10px;">-</td>
                </tr>
            `;
        });

        tableHtml += `</tbody></table>
            <div style="margin-top:40px; text-align:center; font-size:0.8rem; color:#666;">
                Este documento es un registro personal generado por la app SANA.
            </div>
            <div style="margin-top:20px; text-align:center;" class="no-print">
                <button onclick="window.print()" style="padding:10px 20px; font-size:1.2rem; cursor:pointer;">🖨️ Imprimir ahora</button>
                <button onclick="document.body.removeChild(document.getElementById('print-area')); document.getElementById('app').style.display='block';" style="padding:10px 20px; font-size:1.2rem; cursor:pointer; margin-left:10px;">Cerrar</button>
            </div>
            <style>
                @media print {
                    .no-print { display: none; }
                }
            </style>
        `;

        printArea.innerHTML = tableHtml;

        // Append
        document.body.appendChild(printArea);

        // Hide main app
        const app = document.getElementById('app');
        if (app) app.style.display = 'none';

        // Note: we let the user click "Print now" instead of auto-print to avoid blocking UI confusion
    },

    getVitalLabel(type) {
        const labels = {
            'bp': 'Tensión Arterial',
            'spo2': 'Saturación O2',
            'weight': 'Peso'
        };
        return labels[type] || type;
    },

    getVitalUnit(type) {
        const units = {
            'bp': 'mmHg',
            'spo2': '%',
            'weight': 'kg'
        };
        return units[type] || '';
    },

    render() {
        const vitals = window.storage.load('vitals') || [];

        let html = `
            <div class="module-header">
                <h2>📈 Mis Datos Clínicos</h2>
                <div style="display:flex; gap:10px;">
                     <button onclick="window.VitalsModule.printReport()" class="btn btn-secondary" title="Imprimir Informe" style="font-size:0.9rem;">🖨️ Informe</button>
                     <button onclick="window.VitalsModule.goToAdd('bp')" class="btn btn-accent">+ Registrar</button>
                </div>
            </div>
            
            <p style="margin-bottom:10px; font-size:0.9rem; color:#666;">Pulsa en una tarjeta para añadir un nuevo dato:</p>

            <div class="vitals-dashboard" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 10px; margin-bottom: 20px;">
                <!-- Mini Stats (Last Values) - Now Clickable -->
                ${this.renderMiniStat(vitals, 'bp', 'Tensión', '❤️')}
                ${this.renderMiniStat(vitals, 'spo2', 'Oxígeno', '🌬️')}
                ${this.renderMiniStat(vitals, 'weight', 'Peso', '⚖️')}
            </div>

            <h3>Historial Reciente</h3>
            <div class="vitals-list">
        `;

        if (vitals.length === 0) {
            html += `
                <div class="empty-state">
                    <p>No hay registros aún.</p>
                </div>
            `;
        } else {
            vitals.forEach(vital => {
                const dateObj = new Date(vital.date);
                let valueDisplay = `${vital.value1}${vital.value2 ? '/' + vital.value2 : ''}`;

                // Special display for BP with Heart Rate
                if (vital.type === 'bp' && vital.value3) {
                    valueDisplay += ` <span style="font-size:0.9rem; color:#e91e63;">(❤️ ${vital.value3})</span>`;
                }

                html += `
                    <div class="card vital-card" style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <p style="font-weight:600; color:var(--color-primary);">${this.getVitalLabel(vital.type)}</p>
                            <p style="font-size:0.9rem; color:var(--color-text-muted);">
                                ${dateObj.toLocaleDateString()} ${vital.time || ''}
                            </p>
                        </div>
                        <div style="text-align:right;">
                            <p style="font-size:1.2rem; font-weight:bold;">
                                ${valueDisplay}
                                <span style="font-size:0.8rem; font-weight:normal;">${this.getVitalUnit(vital.type)}</span>
                            </p>
                        </div>
                        <button class="delete-vital-btn" onclick="window.VitalsModule.deleteVital('${vital.id}')" style="background:none; margin-left:10px; opacity:0.5;" title="Borrar registro">🗑️</button>
                    </div>
                `;
            });
        }

        html += `</div>`;
        this.container.innerHTML = html;
    },

    renderMiniStat(allVitals, type, label, icon) {
        const latest = allVitals.find(v => v.type === type);
        const value = latest ? `${latest.value1}${latest.value2 ? '/' + latest.value2 : ''}` : '--';

        // Add onclick to card
        return `
            <div class="card mini-stat" 
                 onclick="window.VitalsModule.goToAdd('${type}')"
                 style="text-align:center; padding: 15px; cursor:pointer; active:scale(0.95); transition:transform 0.1s; border:2px solid transparent; hover:border-color:var(--color-primary);">
                <div style="font-size:2rem; margin-bottom:5px;">${icon}</div>
                <div style="font-weight:bold; font-size:1.1rem; color:var(--color-text-main);">${value}</div>
                <div style="font-size:0.8rem; color:var(--color-text-muted); font-weight:600;">${label}</div>
            </div>
        `;
    },

    renderAddForm() {
        this.container.innerHTML = `
            <div class="form-container fade-in">
                <h2>Registrar Constante</h2>
                <form id="add-vital-form">
                    <div class="form-group">
                        <label>Tipo de Dato</label>
                        <select id="vital-type" onchange="window.VitalsModule.toggleFields(this.value)" style="font-size:1.1rem; padding:10px;">
                            <option value="bp">Tensión Arterial</option>
                            <option value="spo2">Saturación de Oxígeno (SpO2)</option>
                            <option value="weight">Peso Corporal</option>
                        </select>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Valor Principal</label>
                            <input type="number" id="vital-val1" placeholder="Ej: 120 o 98" step="any" required style="font-size:1.2rem; padding:15px;">
                        </div>
                        <div class="form-group" id="sc-val2" style="display:block;">
                            <label>Valor Secundario (Baja)</label>
                            <input type="number" id="vital-val2" placeholder="Ej: 80" style="font-size:1.2rem; padding:15px;">
                        </div>
                    </div>
                    
                    <!-- Heart Rate Field (Only for BP) -->
                    <div class="form-group" id="sc-val3" style="display:block;">
                        <label>❤️ Pulsaciones</label>
                        <input type="number" id="vital-val3" placeholder="Ej: 70 ppm" style="font-size:1.2rem; padding:15px;">
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label>Fecha</label>
                            <input type="date" id="vital-date" required>
                        </div>
                        <div class="form-group">
                            <label>Hora</label>
                            <input type="time" id="vital-time">
                        </div>
                    </div>

                    <div class="form-actions">
                        <button type="button" id="btn-cancel-vital" class="btn btn-secondary" style="background-color:#ccc;" onclick="window.history.back()">Cancelar</button>
                        <button type="submit" id="btn-save-vital" class="btn btn-accent">Guardar</button>
                    </div>
                </form>
            </div>
        `;

        // Helper to toggle visibility (Attached to window module for global access from onchange)
        this.toggleFields = (type) => {
            const isBP = type === 'bp';
            const val2 = document.getElementById('sc-val2');
            const val3 = document.getElementById('sc-val3');
            if (val2) val2.style.display = isBP ? 'block' : 'none';
            if (val3) val3.style.display = isBP ? 'block' : 'none';
        };

        // Auto-Fill Logic with Pre-selection
        const dateInput = document.getElementById('vital-date');
        const timeInput = document.getElementById('vital-time');
        const typeSelect = document.getElementById('vital-type');

        dateInput.valueAsDate = new Date();
        timeInput.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        // Apply pre-selection if exists
        if (this.selectedType) {
            typeSelect.value = this.selectedType;
            this.selectedType = null;
        }

        // Initialize visibility
        this.toggleFields(typeSelect.value);
    },

    // Alias usados por el router
    renderSelection(container) {
        if (container) this.container = container;
        this.render();
    },

    renderForm(container) {
        if (container) this.container = container;
        this.renderAddForm();
    }
};
