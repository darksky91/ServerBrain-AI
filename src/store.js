
const fs = require("node:fs");
const path = require("node:path");

const storePath = path.join(__dirname, "..", "data", "store.json");

let store = { guilds: {}, suggestions: [] };

function loadStore() {
  try {
    if (fs.existsSync(storePath)) {
      const parsed = JSON.parse(fs.readFileSync(storePath, "utf8"));
      store = {
        guilds: parsed.guilds || {},
        suggestions: Array.isArray(parsed.suggestions)
          ? parsed.suggestions
          : []
      };
    }
  } catch (error) {
    console.error("Could not read store:", error.message);
  }
}

function saveStore() {
  try {
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    const tempPath = storePath + ".tmp";
    fs.writeFileSync(tempPath, JSON.stringify(store, null, 2));
    fs.renameSync(tempPath, storePath);
  } catch (error) {
    console.error("Could not save store:", error.message);
  }
}

function getGuildConfig(guildId) {
  if (!store.guilds[guildId]) {
    store.guilds[guildId] = {
      faqs: [],
      welcomeChannelId: null,
      welcomeMessage: null,
      suggestionsChannelId: null
    };
    saveStore();
  }

  const config = store.guilds[guildId];
  if (!Array.isArray(config.faqs)) config.faqs = [];
  return config;
}

function setGuildConfig(guildId, config) {
  store.guilds[guildId] = config;
  saveStore();
}

function addSuggestion(suggestion) {
  const record = {
    ...suggestion,
    id: (store.suggestions.at(-1)?.id || 0) + 1
  };

  store.suggestions.push(record);
  if (store.suggestions.length > 1000) {
    store.suggestions = store.suggestions.slice(-1000);
  }

  saveStore();
  return record;
}

module.exports = {
  loadStore,
  saveStore,
  getGuildConfig,
  setGuildConfig,
  addSuggestion
};
