const { SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');
const { setChannels } = require('../state');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure the Living and Ghost voice channels')
    .addChannelOption(opt =>
      opt.setName('living')
        .setDescription('Voice channel for living players')
        .addChannelTypes(ChannelType.GuildVoice)
        .setRequired(true)
    )
    .addChannelOption(opt =>
      opt.setName('ghost')
        .setDescription('Voice channel for dead players (ghosts)')
        .addChannelTypes(ChannelType.GuildVoice)
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    const living = interaction.options.getChannel('living');
    const ghost = interaction.options.getChannel('ghost');
    setChannels(living.id, ghost.id);
    await interaction.reply(`Living channel set to **${living.name}**, Ghost channel set to **${ghost.name}**.`);
  }
};
