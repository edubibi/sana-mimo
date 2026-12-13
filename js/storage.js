class StorageService {
    constructor(prefix = 'sana_app_') {
        this.prefix = prefix;
    }

    save(key, data) {
        try {
            const serialized = JSON.stringify(data);
            localStorage.setItem(this.prefix + key, serialized);
            return true;
        } catch (e) {
            console.error('Storage Save Error:', e);
            return false;
        }
    }

    load(key) {
        try {
            const serialized = localStorage.getItem(this.prefix + key);
            return serialized ? JSON.parse(serialized) : null;
        } catch (e) {
            console.error('Storage Load Error:', e);
            return null;
        }
    }

    remove(key) {
        localStorage.removeItem(this.prefix + key);
    }

    clearAll() {
        // Only clear items with our prefix
        Object.keys(localStorage).forEach(key => {
            if (key.startsWith(this.prefix)) {
                localStorage.removeItem(this.prefix + key);
            }
        });
    }

    /**
     * Perfil de la persona que usa la app.
     * Todo se queda en este dispositivo (localStorage).
     */
    getProfile() {
        const profile = this.load('profile');
        return {
            name: (profile && profile.name) || '',
            contactName: (profile && profile.contactName) || '',
            contactPhone: (profile && profile.contactPhone) || ''
        };
    }

    saveProfile(changes) {
        const current = this.getProfile();
        return this.save('profile', { ...current, ...(changes || {}) });
    }

    /** Copia de seguridad: devuelve todos los datos de la app. */
    exportAll() {
        const data = {};
        Object.keys(localStorage).forEach(fullKey => {
            if (!fullKey.startsWith(this.prefix)) return;
            const key = fullKey.slice(this.prefix.length);
            try {
                data[key] = JSON.parse(localStorage.getItem(fullKey));
            } catch (e) {
                data[key] = localStorage.getItem(fullKey);
            }
        });
        return {
            app: 'sana-mimo',
            version: 1,
            exportedAt: new Date().toISOString(),
            data
        };
    }

    /** Restaura una copia de seguridad creada con exportAll(). */
    importAll(payload) {
        if (!payload || typeof payload !== 'object') {
            throw new Error('Formato no válido');
        }
        const data = payload.data && typeof payload.data === 'object' ? payload.data : payload;
        const keys = Object.keys(data).filter(k => k !== 'app' && k !== 'version' && k !== 'exportedAt');
        if (keys.length === 0) {
            throw new Error('La copia está vacía');
        }
        keys.forEach(key => this.save(key, data[key]));
        return true;
    }
}

window.storage = new StorageService();
