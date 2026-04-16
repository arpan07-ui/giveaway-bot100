const { EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');

const PRIMARY_COLOR = '#FF0000'; // Red theme

function createGiveawayEmbed(data) {
    const { title, prize, endsAt, winnersCount, description, terms, footer, thumbnail } = data;
    
    // Format description mimicking the photo but omitting the prize as requested
    const descText = description || 'Click on the button below to participate!';
    const termsText = terms || 'Free to enter, no purchase necessary. All winners are randomly picked by the bot.';
    const embedText = `${descText}\n\n**Winners:** ${winnersCount || 1}\n**Ends:** <t:${Math.floor(endsAt / 1000)}:R> (<t:${Math.floor(endsAt / 1000)}:f>)\n**Terms:** ${termsText}`;

    const embed = new EmbedBuilder()
        .setTitle(`🎉 ${title || prize} 🎉`)
        .setColor(PRIMARY_COLOR)
        .setDescription(embedText)
        .setTimestamp();

    if (thumbnail) embed.setThumbnail(thumbnail);
    if (footer) embed.setFooter({ text: footer, iconURL: 'https://pbs.twimg.com/profile_images/2013238223430914048/_7DnX8mL_400x400.jpg' });
    else embed.setFooter({ text: 'Giveaway System • Premium Edition', iconURL: 'https://pbs.twimg.com/profile_images/2013238223430914048/_7DnX8mL_400x400.jpg' });

    return embed;
}

function createEndedEmbed(data, winners = []) {
    const { prize, participantsCount, thumbnail } = data;
    
    const embed = new EmbedBuilder()
        .setTitle(`🎉 New giveaway 🎉 [RESULTS]`)
        .setColor('#00BFFF') // Cyan/Light Blue
        .setDescription(`The winners of this giveaway are tagged above! Congratulations 🎉\n\n**Prize**\n${prize}`)
        .setFooter({ text: `Giveaway Ended • Total Participants: ${participantsCount}`, iconURL: 'https://pbs.twimg.com/profile_images/2013238223430914048/_7DnX8mL_400x400.jpg' })
        .setTimestamp();

    if (thumbnail) embed.setThumbnail(thumbnail);
    
    return embed;
}

function createGiveawayButtons(isEnded = false) {
    const entryBtn = new ButtonBuilder()
        .setCustomId('giveaway_entry')
        .setLabel('🎉 Entry')
        .setStyle(ButtonStyle.Danger) // Red button
        .setDisabled(isEnded);

    const participantsBtn = new ButtonBuilder()
        .setCustomId('giveaway_participants')
        .setLabel('👥 Participants')
        .setStyle(ButtonStyle.Secondary);

    return new ActionRowBuilder().addComponents(entryBtn, participantsBtn);
}

module.exports = {
    createGiveawayEmbed,
    createEndedEmbed,
    createGiveawayButtons
};
