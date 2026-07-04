const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { AMONG_US_COLORS, removeColor } = require('../state');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('removecolor')
    .setDescription('Remove a color assignment')
    .addStringOption(opt =>
      opt.setName('color')
        .setDescription('Among Us color to unassign')
        .setRequired(true)
        .addChoices(...AMONG_US_COLORS.map(c => ({ name: c, value: c })))
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

  async execute(interaction) {
    const color = interaction.options.getString('color');
    removeColor(color);
    await interaction.reply(`Removed assignment for **${color}**.`);
  }
};
