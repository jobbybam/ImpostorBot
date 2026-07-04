const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { clearColors } = require('../state');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('clearcolors')
    .setDescription('Clear all color-to-member assignments')
    .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

  async execute(interaction) {
    clearColors();
    await interaction.reply('All color assignments cleared.');
  }
};
