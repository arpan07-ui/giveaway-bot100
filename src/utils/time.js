const ms = require('ms');

function parseDuration(durationStr) {
    try {
        if (!durationStr) return null;
        // Basic check for common formats 1d, 1h, 1m, 1s
        const parsed = ms(durationStr);
        if (!parsed || isNaN(parsed)) return null;
        return parsed;
    } catch (e) {
        return null;
    }
}

function getDiscordTimestamp(msFromNow) {
    const futureDate = Date.now() + msFromNow;
    return Math.floor(futureDate / 1000);
}

module.exports = {
    parseDuration,
    getDiscordTimestamp
};
