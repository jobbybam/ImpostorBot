const { getColorAssignments, getChannels, gameState } = require('./state');

async function getGuild(client) {
  const guildId = process.env.GUILD_ID;
  return client.guilds.cache.get(guildId) || client.guilds.fetch(guildId);
}

async function moveMember(client, userId, channelId) {
  if (!channelId) return;
  try {
    const guild = await getGuild(client);
    const member = await guild.members.fetch(userId);
    if (!member.voice.channelId) return; // not currently in any voice channel
    if (member.voice.channelId === channelId) return; // already there
    await member.voice.setChannel(channelId);
  } catch (err) {
    console.error(`[voiceManager] Failed to move user ${userId}:`, err.message);
  }
}

async function setMuted(client, userId, muted) {
  try {
    const guild = await getGuild(client);
    const member = await guild.members.fetch(userId);
    if (!member.voice.channelId) return; // not connected, nothing to mute
    if (member.voice.serverMute === muted) return;
    await member.voice.setMute(muted, 'Among Us voice bot phase update');
  } catch (err) {
    console.error(`[voiceManager] Failed to set mute for user ${userId}:`, err.message);
  }
}

/**
 * Applies a game phase to all assigned, living players.
 * - 'tasks'   -> living players muted (can't discuss during tasks)
 * - 'meeting' -> living players unmuted (free discussion)
 * - 'lobby' / 'ended' -> full reset: everyone moved back to Living, unmuted, deaths cleared
 */
async function applyPhase(client, phase) {
  gameState.phase = phase;
  const assignments = getColorAssignments();
  const { livingChannelId } = getChannels();
  const aliveColors = Object.keys(assignments).filter(c => !gameState.deadColors.has(c));

  if (phase === 'tasks') {
    await Promise.all(aliveColors.map(color => setMuted(client, assignments[color], true)));
  } else if (phase === 'meeting') {
    await Promise.all(aliveColors.map(color => setMuted(client, assignments[color], false)));
  } else if (phase === 'lobby' || phase === 'ended') {
    const allColors = Object.keys(assignments);
    await Promise.all(allColors.map(async (color) => {
      const userId = assignments[color];
      await setMuted(client, userId, false);
      if (livingChannelId) await moveMember(client, userId, livingChannelId);
    }));
    gameState.deadColors.clear();
  }
}

/**
 * Handles a single player's death: moves them to the Ghost channel and
 * lets them talk freely there (channel isolation keeps living players
 * from hearing them - no need to mute).
 */
async function handleDeath(client, color) {
  const assignments = getColorAssignments();
  const { ghostChannelId } = getChannels();
  const userId = assignments[color];

  if (!userId) {
    console.warn(`[voiceManager] Death event for unassigned color "${color}", ignoring.`);
    return;
  }

  gameState.deadColors.add(color);

  if (ghostChannelId) await moveMember(client, userId, ghostChannelId);
  await setMuted(client, userId, false);
}

module.exports = {
  moveMember,
  setMuted,
  applyPhase,
  handleDeath
};
