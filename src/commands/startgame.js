const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { getChannels, getColorAssignments, gameState } = require('../state');
const { moveMember, setMuted } = require('../voiceManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('startgame')
    .setDescription('Start tracking a new Among Us game')
    .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

  async execute(interaction) {
    const { livingChannelId } = getChannels();

    if (!livingChannelId) {
      await interaction.reply({ content: 'Run `/setup` first to configure voice channels.', ephemeral: true });
      return;
    }

    await interaction.deferReply();

    const assignments = getColorAssignments();
    gameState.deadColors.clear();
    gameState.phase = 'lobby';

    await Promise.all(Object.values(assignments).map(async (userId) => {
      await moveMember(interaction.client, userId, livingChannelId);
      await setMuted(interaction.client, userId, false);
    }));

    await interaction.editReply('Game started. Everyone moved to the Living channel and unmuted.');
  }
};
