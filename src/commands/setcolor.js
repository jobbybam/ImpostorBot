const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { AMONG_US_COLORS, setColor } = require('../state');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setcolor')
    .setDescription('Assign an Among Us color to a Discord member')
    .addStringOption(opt =>
      opt.setName('color')
        .setDescription('Among Us color')
        .setRequired(true)
        .addChoices(...AMONG_US_COLORS.map(c => ({ name: c, value: c })))
    )
    .addUserOption(opt =>
      opt.setName('user')
        .setDescription('Discord member to assign this color to')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

  async execute(interaction) {
    const color = interaction.options.getString('color');
    const user = interaction.options.getUser('user');
    setColor(color, user.id);
    await interaction.reply(`Assigned **${color}** to **${user.username}**.`);
  }
};
