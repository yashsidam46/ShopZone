const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

function filePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

function readData(name) {
  const file = filePath(name);
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, '[]', 'utf-8');
  }
  const raw = fs.readFileSync(file, 'utf-8');
  return raw.trim() ? JSON.parse(raw) : [];
}

function writeData(name, data) {
  const file = filePath(name);
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

function nextId(collection) {
  return collection.length === 0
    ? 1
    : Math.max(...collection.map(item => item.id)) + 1;
}

module.exports = { readData, writeData, nextId, DATA_DIR };
