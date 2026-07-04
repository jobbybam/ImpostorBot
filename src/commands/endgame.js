const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { applyPhase } = require('../voiceManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('endgame')
    .setDescription('End the current game and bring everyone back together')
    .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

  async execute(interaction) {
    await interaction.deferReply();
    await applyPhase(interaction.client, 'ended');
    await interaction.editReply('Game ended. Everyone moved back to Living and unmuted.');
  }
};
