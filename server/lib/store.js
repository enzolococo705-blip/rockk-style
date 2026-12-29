// ROCKK STYLE - simple JSON file store (no dependencies)
const fs = require('node:fs');
const path = require('node:path');

class JsonStore {
  constructor(file, fallback) {
    this.file = file;
    this.fallback = fallback;
    this.data = null;
  }

  _load() {
    if (this.data) return this.data;
    try {
      this.data = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {
      this.data = structuredClone(this.fallback);
    }
    return this.data;
  }

  _save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }

  async read() {
    return this._load();
  }

  async write(mutator) {
    const data = this._load();
    const result = await mutator(data);
    this._save();
    return result;
  }
}

module.exports = { JsonStore };
