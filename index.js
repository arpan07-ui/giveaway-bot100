require('dotenv').config();
const { 
    Client, 
    GatewayIntentBits, 
    Partials, 
    Events, 
    ModalBuilder, 
    TextInputBuilder, 
    TextInputStyle, 
    ActionRowBuilder, 
    ChannelSelectMenuBuilder, 
    ChannelType,
    RoleSelectMenuBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    MessageFlags
} = require('discord.js');
const { initDB, getGiveaways, addGiveaway, findGiveaway, updateGiveaway, saveGiveaways } = require('./src/utils/storage');
const { createGiveawayEmbed, createGiveawayButtons, createEndedEmbed } = require('./src/utils/embeds');
const { parseDuration } = require('./src/utils/time');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

const PREFIX = process.env.PREFIX || '!';

client.once(Events.ClientReady, async () => {
    console.log(`🚀 Giveaway Bot is online as ${client.user.tag}`);
    await initDB();
    
    // Start Giveaway Loop
    setInterval(checkEndedGiveaways, 15000); 
});

// --- CORE GIVEAWAY LOOP ---
async function checkEndedGiveaways() {
    const giveaways = await getGiveaways();
    const now = Date.now();
    let updated = false;

    for (const g of giveaways) {
        if (g.status === 'active' && g.endsAt <= now) {
            g.status = 'ended';
            updated = true;

            try {
                const channel = await client.channels.fetch(g.channelId);
                const message = await channel.messages.fetch(g.messageId);
                
                // Disable buttons only, DO NOT change the original embed
                const disabledButtons = createGiveawayButtons(true);
                await message.edit({ components: [disabledButtons] });

                // Automatic Winner Announcement
                if (g.pendingWinners && g.pendingWinners.length > 0) {
                    const winnersMentions = g.pendingWinners.map(id => `<@${id}>`);
                    const resultsEmbed = createEndedEmbed(g);
                    
                    await channel.send({
                        content: `${winnersMentions.join(' ')}`,
                        embeds: [resultsEmbed],
                        reply: { messageReference: g.messageId }
                    });
                }

                console.log(`✅ Giveaway ${g.messageId} ended and processed.`);
            } catch (err) {
                console.error(`❌ Could not update giveaway message ${g.messageId}:`, err.message);
            }
        }
    }

    if (updated) await saveGiveaways(giveaways);
}

// --- INTERACTION HANDLER ---
client.on(Events.InteractionCreate, async (interaction) => {
    // 1. Slash Commands
    if (interaction.isChatInputCommand()) {
        const { commandName } = interaction;

        if (commandName === 'giveaway') {
            const subcommand = interaction.options.getSubcommand();
            if (subcommand === 'create') {
                const prize = interaction.options.getString('prize');
                const durationRaw = interaction.options.getString('duration');
                const winnersCount = interaction.options.getInteger('winners');
                const channel = interaction.options.getChannel('channel');
                const description = interaction.options.getString('description');
                const terms = interaction.options.getString('terms');
                const requiredRole = interaction.options.getRole('required_role');
                const thumbnail = interaction.options.getString('thumbnail');
                const footer = interaction.options.getString('footer');

                const durationMs = parseDuration(durationRaw);
                if (!durationMs) {
                    return interaction.reply({ content: '❌ Invalid duration format! Use 1d, 8h, 30m, etc.', flags: MessageFlags.Ephemeral });
                }

                const endsAt = Date.now() + durationMs;
                
                const giveawayData = {
                    prize,
                    endsAt,
                    description,
                    terms,
                    footer,
                    thumbnail,
                    hostId: interaction.user.id,
                    participants: [],
                    participantsCount: 0,
                    status: 'active',
                    requiredRole: requiredRole?.id || null,
                    winnersCount,
                    channelId: channel.id
                };

                const embed = createGiveawayEmbed({
                    ...giveawayData,
                    hostedBy: `<@${interaction.user.id}>`
                });
                const buttons = createGiveawayButtons();

                const msg = await channel.send({ embeds: [embed], components: [buttons] });
                
                giveawayData.messageId = msg.id;
                await addGiveaway(giveawayData);

                await interaction.reply({ content: `✅ Giveaway for **${prize}** has been posted in ${channel}!`, flags: MessageFlags.Ephemeral });
            }
        }

        if (commandName === 'winners') {
            const msgId = interaction.options.getString('message_id');
            const winner1 = interaction.options.getUser('winner1');
            const winner2 = interaction.options.getUser('winner2');
            const winner3 = interaction.options.getUser('winner3');
            const winner4 = interaction.options.getUser('winner4');
            const winner5 = interaction.options.getUser('winner5');

            const giveaway = await findGiveaway(msgId);
            if (!giveaway) return interaction.reply({ content: '❌ Giveaway not found in database.', flags: MessageFlags.Ephemeral });

            const winnerIds = [winner1, winner2, winner3, winner4, winner5].filter(u => u !== null).map(u => u.id);

            // If giveaway is active, just pre-select
            if (giveaway.status === 'active') {
                await updateGiveaway(msgId, (g) => {
                    g.pendingWinners = winnerIds;
                    return g;
                });
                return interaction.reply({ content: `✅ Winners for **${giveaway.prize}** have been set! They will be announced automatically when the time ends.`, flags: MessageFlags.Ephemeral });
            }

            // If already ended, announce immediately
            const winnersMentions = winnerIds.map(id => `<@${id}>`);
            try {
                const resultsEmbed = createEndedEmbed(giveaway);
                const channel = await client.channels.fetch(giveaway.channelId);
                
                await channel.send({
                    content: `${winnersMentions.join(' ')}`,
                    embeds: [resultsEmbed],
                    reply: { messageReference: msgId }
                });

                await interaction.reply({ content: `🎉 Winners announced for **${giveaway.prize}**!`, flags: MessageFlags.Ephemeral });

                await updateGiveaway(msgId, (g) => {
                    g.status = 'completed';
                    g.winners = winnerIds;
                    return g;
                });
            } catch (err) {
                console.error(err);
                interaction.reply({ content: '❌ Error: Could not announce winners.', flags: MessageFlags.Ephemeral });
            }
        }
    }

    // 2. Buttons
    if (interaction.isButton()) {
        if (interaction.customId === 'giveaway_entry') {
            const giveaway = await findGiveaway(interaction.message.id);
            if (!giveaway) return interaction.reply({ content: '❌ Giveaway data not found.', flags: MessageFlags.Ephemeral });

            if (giveaway.status !== 'active') return interaction.reply({ content: '❌ This giveaway has ended.', flags: MessageFlags.Ephemeral });

            // Role check
            if (giveaway.requiredRole && !interaction.member.roles.cache.has(giveaway.requiredRole)) {
                return interaction.reply({ content: `❌ You need the <@&${giveaway.requiredRole}> role to participate!`, flags: MessageFlags.Ephemeral });
            }

            // Duplicate check
            if (giveaway.participants.includes(interaction.user.id)) {
                return interaction.reply({ content: '❌ You have already entered this giveaway!', flags: MessageFlags.Ephemeral });
            }

            // Add participant
            await updateGiveaway(interaction.message.id, (g) => {
                g.participants.push(interaction.user.id);
                g.participantsCount = g.participants.length;
                return g;
            });

            // Update Embed
            const updatedGiveaway = await findGiveaway(interaction.message.id);
            const embed = createGiveawayEmbed({
                ...updatedGiveaway,
                hostedBy: `<@${updatedGiveaway.hostId}>`
            });
            
            await interaction.update({ embeds: [embed] });
        }

        if (interaction.customId === 'giveaway_participants') {
            const giveaway = await findGiveaway(interaction.message.id);
            if (!giveaway) return interaction.reply({ content: '❌ Giveaway data not found.', flags: MessageFlags.Ephemeral });

            const list = giveaway.participants.length > 0 
                ? giveaway.participants.map(id => `<@${id}>`).join(', ') 
                : 'No participants yet.';

            return interaction.reply({ 
                content: `**Participants (${giveaway.participantsCount}):**\n${list.length > 1900 ? list.slice(0, 1900) + '...' : list}`, 
                flags: MessageFlags.Ephemeral 
            });
        }
    }
});

client.login(process.env.DISCORD_TOKEN);
