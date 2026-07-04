const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { gameState, getColorAssignments } = require('../state');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Show the current game phase and who is dead'),

  async execute(interaction) {
    const assignments = getColorAssignments();
    const dead = [...gameState.deadColors];

    const embed = new EmbedBuilder()
      .setTitle('Game Status')
      .addFields(
        { name: 'Phase', value: gameState.phase, inline: true },
        { name: 'Dead colors', value: dead.length ? dead.join(', ') : 'None', inline: true },
        { name: 'Assigned colors', value: String(Object.keys(assignments).length), inline: true }
      )
      .setColor(0x3498db);

    await interaction.reply({ embeds: [embed] });
  }
};
