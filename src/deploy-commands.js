const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
require('dotenv').config();

const commands = [
    new SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('Giveaway management system')
        .addSubcommand(sub => 
            sub.setName('create')
            .setDescription('Create a new giveaway')
            .addStringOption(opt => opt.setName('prize').setDescription('What are you giving away?').setRequired(true))
            .addStringOption(opt => opt.setName('duration').setDescription('How long? (e.g. 10m, 1h, 1d)').setRequired(true))
            .addIntegerOption(opt => opt.setName('winners').setDescription('Number of winners').setRequired(true).setMinValue(1).setMaxValue(5))
            .addChannelOption(opt => opt.setName('channel').setDescription('Channel to post in').setRequired(true).addChannelTypes(ChannelType.GuildText))
            .addStringOption(opt => opt.setName('description').setDescription('Extra text for the embed body').setRequired(false))
            .addStringOption(opt => opt.setName('terms').setDescription('Custom terms for the giveaway (Optional)').setRequired(false))
            .addRoleOption(opt => opt.setName('required_role').setDescription('Role required to participate').setRequired(false))
            .addStringOption(opt => opt.setName('thumbnail').setDescription('Thumbnail URL (Optional)').setRequired(false))
            .addStringOption(opt => opt.setName('footer').setDescription('Footer text (Optional)').setRequired(false))
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    new SlashCommandBuilder()
        .setName('winners')
        .setDescription('Announce winners for a giveaway')
        .addStringOption(opt => opt.setName('message_id').setDescription('The Message ID of the giveaway').setRequired(true))
        .addUserOption(opt => opt.setName('winner1').setDescription('Select winner 1').setRequired(true))
        .addUserOption(opt => opt.setName('winner2').setDescription('Select winner 2').setRequired(false))
        .addUserOption(opt => opt.setName('winner3').setDescription('Select winner 3').setRequired(false))
        .addUserOption(opt => opt.setName('winner4').setDescription('Select winner 4').setRequired(false))
        .addUserOption(opt => opt.setName('winner5').setDescription('Select winner 5').setRequired(false))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
].map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log(`⏳ Started refreshing ${commands.length} application (/) commands.`);

        const data = await rest.put(
            process.env.GUILD_ID 
                ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
                : Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log(`✅ Successfully reloaded ${data.length} application (/) commands.`);
    } catch (error) {
        console.error('❌ Error registering commands:', error);
    }
})();
