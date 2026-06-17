class ResourceLoader {
    constructor() {
        this.cache = new Map();
        this.total = 0;
        this.loaded = 0;
        this.failed = [];
        this.isFileProtocol = location.protocol === 'file:';
    }

    async preloadAll(resources, onProgress) {
        this.total = resources.length;
        this.loaded = 0;
        this.failed = [];

        if (this.total === 0) {
            if (onProgress) onProgress(1, 0);
            return;
        }

        if (this.isFileProtocol) {
            resources.forEach(r => {
                this._store(r.src, r.src);
                this.loaded++;
                if (onProgress) onProgress(this.loaded, this.total);
            });
            return;
        }

        const batch = 6;
        for (let i = 0; i < resources.length; i += batch) {
            const chunk = resources.slice(i, i + batch);
            await Promise.all(chunk.map(r => this._loadOne(r, onProgress)));
        }
    }

    async _loadOne(resource, onProgress) {
        const src = resource.src;
        try {
            const resp = await fetch(src);
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const blob = await resp.blob();
            const url = URL.createObjectURL(blob);
            this._store(src, url);
        } catch (e) {
            console.warn('ResourceLoader: failed', src, e.message);
            this._store(src, src);
            this.failed.push(src);
        }
        this.loaded++;
        if (onProgress) onProgress(this.loaded, this.total);
    }

    _store(src, url) {
        this.cache.set(src, url);
        if (src.startsWith('/')) {
            this.cache.set(src.slice(1), url);
        } else {
            this.cache.set('/' + src, url);
        }
    }

    _isAbsoluteUrl(url) {
        return url.startsWith('blob:') || url.startsWith('data:') ||
               url.startsWith('file://') || url.startsWith('http://') ||
               url.startsWith('https://');
    }

    getUrl(path) {
        if (!path) return path;
        const cached = this.cache.get(path);
        let resolved = cached !== undefined ? cached : path;

        if (this.isFileProtocol) {
            if (resolved.startsWith('/')) {
                resolved = resolved.slice(1);
            }
            if (!this._isAbsoluteUrl(resolved)) {
                try {
                    return new URL(resolved, document.baseURI).href;
                } catch (e) {
                    return resolved;
                }
            }
        }

        return resolved;
    }

    isLoaded() {
        return this.loaded >= this.total;
    }
}
