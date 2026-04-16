const fs = require('fs-extra');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../data/giveaways.json');

// Ensure database file exists
async function initDB() {
    await fs.ensureDir(path.dirname(DB_PATH));
    if (!await fs.pathExists(DB_PATH)) {
        await fs.writeJson(DB_PATH, []);
    }
}

async function getGiveaways() {
    return await fs.readJson(DB_PATH);
}

async function saveGiveaways(data) {
    await fs.writeJson(DB_PATH, data, { spaces: 4 });
}

async function findGiveaway(msgId) {
    const giveaways = await getGiveaways();
    return giveaways.find(g => g.messageId === msgId);
}

async function addGiveaway(data) {
    const giveaways = await getGiveaways();
    giveaways.push(data);
    await saveGiveaways(giveaways);
}

async function updateGiveaway(msgId, updateFn) {
    let giveaways = await getGiveaways();
    const index = giveaways.findIndex(g => g.messageId === msgId);
    if (index !== -1) {
        giveaways[index] = updateFn(giveaways[index]);
        await saveGiveaways(giveaways);
    }
}

module.exports = {
    initDB,
    getGiveaways,
    saveGiveaways,
    findGiveaway,
    addGiveaway,
    updateGiveaway
};
