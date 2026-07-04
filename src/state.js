const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const COLORS_FILE = path.join(DATA_DIR, 'colors.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function loadJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function saveJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// The 12 standard Among Us colors.
const AMONG_US_COLORS = [
  'red', 'blue', 'green', 'pink', 'orange', 'yellow',
  'black', 'white', 'purple', 'brown', 'cyan', 'lime',
  'maroon', 'rose', 'banana', 'gray', 'tan', 'coral'
];

// color -> discord user id
let colorAssignments = loadJSON(COLORS_FILE, {});

// { livingChannelId, ghostChannelId }
let guildConfig = loadJSON(CONFIG_FILE, {});

// In-memory, not persisted (reset naturally when a new game starts).
const gameState = {
  phase: 'lobby', // 'lobby' | 'tasks' | 'meeting' | 'ended'
  deadColors: new Set()
};

function setColor(color, userId) {
  colorAssignments[color] = userId;
  saveJSON(COLORS_FILE, colorAssignments);
}

function removeColor(color) {
  delete colorAssignments[color];
  saveJSON(COLORS_FILE, colorAssignments);
}

function clearColors() {
  colorAssignments = {};
  saveJSON(COLORS_FILE, colorAssignments);
}

function getColorAssignments() {
  return colorAssignments;
}

function setChannels(livingChannelId, ghostChannelId) {
  guildConfig.livingChannelId = livingChannelId;
  guildConfig.ghostChannelId = ghostChannelId;
  saveJSON(CONFIG_FILE, guildConfig);
}

function getChannels() {
  return guildConfig;
}

module.exports = {
  AMONG_US_COLORS,
  setColor,
  removeColor,
  clearColors,
  getColorAssignments,
  setChannels,
  getChannels,
  gameState
};
