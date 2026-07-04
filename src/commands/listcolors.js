const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getColorAssignments } = require('../state');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('listcolors')
    .setDescription('Show current color-to-member assignments'),

  async execute(interaction) {
    const assignments = getColorAssignments();
    const entries = Object.entries(assignments);

    if (entries.length === 0) {
      await interaction.reply('No colors assigned yet. Use `/setcolor` to add some.');
      return;
    }

    const lines = await Promise.all(entries.map(async ([color, userId]) => {
      const user = await interaction.client.users.fetch(userId).catch(() => null);
      return `**${color}** -> ${user ? user.username : `Unknown user (${userId})`}`;
    }));

    const embed = new EmbedBuilder()
      .setTitle('Among Us Color Assignments')
      .setDescription(lines.join('\n'))
      .setColor(0x2ecc71);

    await interaction.reply({ embeds: [embed] });
  }
};
