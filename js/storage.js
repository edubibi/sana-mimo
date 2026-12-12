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
                localStorage.removeItem(key);
            }
        });
    }
}

window.storage = new StorageService();
