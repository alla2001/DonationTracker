import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import database from '../database.js';
import { announceDonation } from './bot.js';

// Check if user has admin role
function isAdmin(interaction) {
  const adminRoleId = process.env.ADMIN_ROLE_ID;
  if (!adminRoleId) {
    // If no admin role configured, check for manage server permission
    return interaction.member.permissions.has(PermissionFlagsBits.ManageGuild);
  }
  return interaction.member.roles.cache.has(adminRoleId);
}

// Command definitions
export const commands = [
  // Public: Show donation progress
  {
    data: new SlashCommandBuilder()
      .setName('progress')
      .setDescription('Show current donation progress'),
    async execute(interaction, client) {
      const stats = database.getStats();

      const embed = new EmbedBuilder()
        .setColor(0x0099ff)
        .setTitle('Donation Progress')
        .addFields(
          { name: 'This Month', value: `$${stats.total_this_month.toFixed(2)}`, inline: true },
          { name: 'All Time', value: `$${stats.total_all_time.toFixed(2)}`, inline: true },
          { name: 'Total Donations', value: `${stats.donation_count}`, inline: true }
        )
        .setTimestamp();

      // Add milestone progress bars
      for (const milestone of stats.milestones) {
        const progressBar = createProgressBar(milestone.progress_percent);
        const type = milestone.is_recurring ? '(Monthly)' : '(One-time)';
        embed.addFields({
          name: `${milestone.name} ${type}`,
          value: `${progressBar} ${milestone.progress_percent.toFixed(1)}%\n$${milestone.current_amount.toFixed(2)} / $${milestone.target_amount.toFixed(2)}`
        });
      }

      await interaction.reply({ embeds: [embed] });
    }
  },

  // Public: List active milestones
  {
    data: new SlashCommandBuilder()
      .setName('goals')
      .setDescription('List all active donation milestones'),
    async execute(interaction, client) {
      const milestones = database.getAllMilestones();

      if (milestones.length === 0) {
        await interaction.reply('No milestones have been set up yet.');
        return;
      }

      const embed = new EmbedBuilder()
        .setColor(0x0099ff)
        .setTitle('Donation Goals')
        .setDescription('Here are our current fundraising goals:')
        .setTimestamp();

      for (const milestone of milestones) {
        const type = milestone.is_recurring ? 'Monthly' : 'One-time';
        let description = `Target: $${milestone.target_amount.toFixed(2)} (${type})`;
        if (milestone.description) {
          description += `\n${milestone.description}`;
        }
        embed.addFields({ name: milestone.name, value: description });
      }

      await interaction.reply({ embeds: [embed] });
    }
  },

  // Admin: Add donation
  {
    data: new SlashCommandBuilder()
      .setName('donate')
      .setDescription('Add a donation (Admin only)')
      .addSubcommand(subcommand =>
        subcommand
          .setName('add')
          .setDescription('Add a new donation')
          .addNumberOption(option =>
            option.setName('amount')
              .setDescription('Donation amount')
              .setRequired(true)
              .setMinValue(0.01))
          .addStringOption(option =>
            option.setName('donor')
              .setDescription('Donor name (optional)'))
          .addStringOption(option =>
            option.setName('message')
              .setDescription('Donation message (optional)'))),
    async execute(interaction, client) {
      if (!isAdmin(interaction)) {
        await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
        return;
      }

      const subcommand = interaction.options.getSubcommand();

      if (subcommand === 'add') {
        const amount = interaction.options.getNumber('amount');
        const donor = interaction.options.getString('donor');
        const message = interaction.options.getString('message');

        // Get previous totals to check for milestone completions
        const prevStats = database.getStats();
        const prevCompleted = new Set(prevStats.milestones.filter(m => m.progress_percent >= 100).map(m => m.id));

        const donation = database.addDonation({
          amount,
          donor_name: donor,
          message,
          added_by: `Discord: ${interaction.user.tag}`
        });

        // Check for newly completed milestones
        const newStats = database.getStats();
        const newlyCompleted = newStats.milestones
          .filter(m => m.progress_percent >= 100 && !prevCompleted.has(m.id))
          .map(m => m.name);

        // Announce the donation
        await announceDonation(client, donation, newlyCompleted);

        const embed = new EmbedBuilder()
          .setColor(0x00ff00)
          .setTitle('Donation Added')
          .addFields(
            { name: 'Amount', value: `$${amount.toFixed(2)}`, inline: true },
            { name: 'Donor', value: donor || 'Anonymous', inline: true }
          )
          .setTimestamp();

        if (message) {
          embed.addFields({ name: 'Message', value: message });
        }

        if (newlyCompleted.length > 0) {
          embed.addFields({ name: 'Milestones Reached!', value: newlyCompleted.join(', ') });
        }

        await interaction.reply({ embeds: [embed] });
      }
    }
  },

  // Admin: Manage milestones
  {
    data: new SlashCommandBuilder()
      .setName('milestone')
      .setDescription('Manage milestones (Admin only)')
      .addSubcommand(subcommand =>
        subcommand
          .setName('create')
          .setDescription('Create a new milestone')
          .addStringOption(option =>
            option.setName('name')
              .setDescription('Milestone name')
              .setRequired(true))
          .addNumberOption(option =>
            option.setName('target')
              .setDescription('Target amount in dollars')
              .setRequired(true)
              .setMinValue(1))
          .addBooleanOption(option =>
            option.setName('recurring')
              .setDescription('Is this a monthly recurring goal?'))
          .addStringOption(option =>
            option.setName('description')
              .setDescription('Milestone description')))
      .addSubcommand(subcommand =>
        subcommand
          .setName('list')
          .setDescription('List all milestones'))
      .addSubcommand(subcommand =>
        subcommand
          .setName('delete')
          .setDescription('Delete a milestone')
          .addIntegerOption(option =>
            option.setName('id')
              .setDescription('Milestone ID to delete')
              .setRequired(true))),
    async execute(interaction, client) {
      const subcommand = interaction.options.getSubcommand();

      // List is public, others require admin
      if (subcommand !== 'list' && !isAdmin(interaction)) {
        await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
        return;
      }

      switch (subcommand) {
        case 'create': {
          const name = interaction.options.getString('name');
          const target = interaction.options.getNumber('target');
          const recurring = interaction.options.getBoolean('recurring') || false;
          const description = interaction.options.getString('description');

          const milestone = database.createMilestone({
            name,
            description,
            target_amount: target,
            is_recurring: recurring
          });

          const embed = new EmbedBuilder()
            .setColor(0x00ff00)
            .setTitle('Milestone Created')
            .addFields(
              { name: 'Name', value: name, inline: true },
              { name: 'Target', value: `$${target.toFixed(2)}`, inline: true },
              { name: 'Type', value: recurring ? 'Monthly' : 'One-time', inline: true }
            )
            .setTimestamp();

          if (description) {
            embed.addFields({ name: 'Description', value: description });
          }

          await interaction.reply({ embeds: [embed] });
          break;
        }

        case 'list': {
          const milestones = database.getAllMilestones();
          const stats = database.getStats();

          if (milestones.length === 0) {
            await interaction.reply('No milestones configured.');
            return;
          }

          const embed = new EmbedBuilder()
            .setColor(0x0099ff)
            .setTitle('All Milestones')
            .setTimestamp();

          for (const m of stats.milestones) {
            const type = m.is_recurring ? 'Monthly' : 'One-time';
            const status = m.progress_percent >= 100 ? 'COMPLETE' : `${m.progress_percent.toFixed(1)}%`;
            embed.addFields({
              name: `#${m.id}: ${m.name}`,
              value: `Target: $${m.target_amount.toFixed(2)} (${type})\nProgress: ${status}\nCurrent: $${m.current_amount.toFixed(2)}`
            });
          }

          await interaction.reply({ embeds: [embed] });
          break;
        }

        case 'delete': {
          const id = interaction.options.getInteger('id');
          const milestone = database.getMilestoneById(id);

          if (!milestone) {
            await interaction.reply({ content: `Milestone #${id} not found.`, ephemeral: true });
            return;
          }

          database.deleteMilestone(id);

          await interaction.reply({ content: `Milestone "${milestone.name}" has been deleted.`, ephemeral: true });
          break;
        }
      }
    }
  },

  // Admin: Show stats
  {
    data: new SlashCommandBuilder()
      .setName('stats')
      .setDescription('Show detailed donation statistics (Admin only)'),
    async execute(interaction, client) {
      if (!isAdmin(interaction)) {
        await interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
        return;
      }

      const stats = database.getStats();
      const recentDonations = database.getRecentDonations(5);

      const embed = new EmbedBuilder()
        .setColor(0x0099ff)
        .setTitle('Donation Statistics')
        .addFields(
          { name: 'This Month', value: `$${stats.total_this_month.toFixed(2)}`, inline: true },
          { name: 'All Time', value: `$${stats.total_all_time.toFixed(2)}`, inline: true },
          { name: 'Total Donations', value: `${stats.donation_count}`, inline: true }
        )
        .setTimestamp();

      // Milestone summary
      const milestonesSummary = stats.milestones.map(m => {
        const status = m.progress_percent >= 100 ? 'COMPLETE' : `${m.progress_percent.toFixed(1)}%`;
        return `${m.name}: ${status}`;
      }).join('\n');

      if (milestonesSummary) {
        embed.addFields({ name: 'Milestones', value: milestonesSummary });
      }

      // Recent donations
      if (recentDonations.length > 0) {
        const recentList = recentDonations.map(d => {
          const name = d.donor_name || 'Anonymous';
          return `$${d.amount.toFixed(2)} from ${name}`;
        }).join('\n');
        embed.addFields({ name: 'Recent Donations', value: recentList });
      }

      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }
];

// Helper function to create ASCII progress bar
function createProgressBar(percent, length = 10) {
  const filled = Math.round((percent / 100) * length);
  const empty = length - filled;
  return '[' + '█'.repeat(filled) + '░'.repeat(empty) + ']';
}

// Command handler
export async function handleCommand(interaction, client) {
  const command = commands.find(cmd => cmd.data.name === interaction.commandName);

  if (!command) {
    await interaction.reply({ content: 'Unknown command.', ephemeral: true });
    return;
  }

  await command.execute(interaction, client);
}
