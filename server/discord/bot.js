import { Client, GatewayIntentBits, EmbedBuilder, REST, Routes } from 'discord.js';
import database from '../database.js';
import { commands, handleCommand } from './commands.js';

let broadcastFn = null;

export async function initDiscordBot(broadcast) {
  broadcastFn = broadcast;

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages
    ]
  });

  // Register slash commands
  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  try {
    console.log('Registering Discord slash commands...');

    const commandData = commands.map(cmd => cmd.data);

    if (process.env.DISCORD_GUILD_ID) {
      // Guild-specific commands (instant update)
      await rest.put(
        Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_GUILD_ID),
        { body: commandData }
      );
      console.log('Slash commands registered for guild');
    } else {
      // Global commands (can take up to an hour to propagate)
      await rest.put(
        Routes.applicationCommands(process.env.DISCORD_CLIENT_ID),
        { body: commandData }
      );
      console.log('Slash commands registered globally');
    }
  } catch (error) {
    console.error('Error registering slash commands:', error);
  }

  client.once('ready', () => {
    console.log(`Discord bot logged in as ${client.user.tag}`);
  });

  // Handle slash command interactions
  client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    try {
      await handleCommand(interaction, client);
    } catch (error) {
      console.error('Error handling command:', error);

      const errorMessage = { content: 'An error occurred while processing the command.', ephemeral: true };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorMessage);
      } else {
        await interaction.reply(errorMessage);
      }
    }
  });

  await client.login(process.env.DISCORD_TOKEN);

  return client;
}

// Announce a new donation to the configured channel
export async function announceDonation(client, donation, completedMilestones = []) {
  const channelId = process.env.ANNOUNCEMENT_CHANNEL_ID;
  if (!channelId) return;

  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel) return;

    const donorName = donation.donor_name || 'Anonymous';
    const amount = donation.amount.toFixed(2);

    const embed = new EmbedBuilder()
      .setColor(0x00ff00)
      .setTitle('New Donation!')
      .setDescription(`**${donorName}** donated **$${amount}**`)
      .setTimestamp();

    if (donation.message) {
      embed.addFields({ name: 'Message', value: donation.message });
    }

    // Add current totals
    const stats = database.getStats();
    embed.addFields(
      { name: 'Total This Month', value: `$${stats.total_this_month.toFixed(2)}`, inline: true },
      { name: 'All Time Total', value: `$${stats.total_all_time.toFixed(2)}`, inline: true }
    );

    await channel.send({ embeds: [embed] });

    // Announce milestone completions
    for (const milestoneName of completedMilestones) {
      const celebrationEmbed = new EmbedBuilder()
        .setColor(0xffd700)
        .setTitle('Milestone Reached!')
        .setDescription(`**${milestoneName}** has been achieved!`)
        .setTimestamp();

      await channel.send({ embeds: [celebrationEmbed] });
    }
  } catch (error) {
    console.error('Error announcing donation:', error);
  }
}

// Send monthly summary
export async function sendMonthlySummary(client) {
  const channelId = process.env.ANNOUNCEMENT_CHANNEL_ID;
  if (!channelId) return;

  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel) return;

    const stats = database.getStats();
    const donations = database.getDonationsThisMonth();

    const embed = new EmbedBuilder()
      .setColor(0x0099ff)
      .setTitle('Monthly Donation Summary')
      .setDescription(`Here's how we did this month!`)
      .addFields(
        { name: 'Total Raised', value: `$${stats.total_this_month.toFixed(2)}`, inline: true },
        { name: 'Number of Donations', value: `${donations.length}`, inline: true }
      )
      .setTimestamp();

    // Add milestone progress
    const milestoneProgress = stats.milestones
      .filter(m => m.is_recurring)
      .map(m => `${m.name}: ${m.progress_percent.toFixed(1)}%`)
      .join('\n');

    if (milestoneProgress) {
      embed.addFields({ name: 'Monthly Goal Progress', value: milestoneProgress });
    }

    await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error('Error sending monthly summary:', error);
  }
}

export { broadcastFn };
