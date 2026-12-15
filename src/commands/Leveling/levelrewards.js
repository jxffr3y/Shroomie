import { SlashCommandBuilder, EmbedBuilder, MessageFlags } from 'discord.js';
import { getLevelingConfig, getUserLevelData } from '../../services/leveling.js';
import { MAX_LEVEL, xpForLevel } from '../../utils/levelCurve.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { handleInteractionError } from '../../utils/errorHandler.js';

const format = n => n.toLocaleString('en-GB');

export default {
  data: new SlashCommandBuilder()
    .setName('levelrewards')
    .setDescription('View level rewards, XP requirements and your progress')
    .setDMPermission(false),
  category: 'Leveling',
  async execute(interaction, config, client) {
    try {
      if (!await InteractionHelper.safeDefer(interaction, { flags: MessageFlags.Ephemeral })) return;
      const cfg = await getLevelingConfig(client, interaction.guildId);
      const entries = Object.entries(cfg.roleRewards ?? {})
        .map(([level, id]) => ({ level: Number(level), role: interaction.guild.roles.cache.get(id) }))
        .filter(r => Number.isInteger(r.level) && r.level >= 1 && r.level <= MAX_LEVEL && r.role)
        .sort((a, b) => a.level - b.level);
      if (!cfg.enabled || !entries.length) {
        return await InteractionHelper.safeEditReply(interaction, {
          content: !cfg.enabled ? 'The leveling system is disabled.' : 'No level rewards are configured yet.'
        });
      }
      const user = await getUserLevelData(client, interaction.guildId, interaction.user.id);
      const total = user.totalXp;
      const thresholds = [0];
      for (let i = 0; i < entries.at(-1).level; i++) thresholds.push(thresholds[i] + xpForLevel(i));
      const lines = entries.map(({ level, role }) => {
        const required = thresholds[level];
        const remaining = Math.max(0, required - total);
        return `${remaining === 0 ? '✅' : '🔒'} <@&${role.id}> — Level **${level}**\n${format(required)} XP total · ${remaining === 0 ? 'XP requirement met' : `${format(remaining)} XP left`}`;
      });
      const next = entries.find(r => thresholds[r.level] > total);
      const footer = next ? `Next reward: ${next.role.name} · ${Math.floor(total / thresholds[next.level] * 100)}%` : 'All configured XP requirements met!';
      // Keep within Discord's embed description limit even on unusually large configurations.
      const header = `Level **${user.level}** · **${format(total)}** lifetime XP\n\n`;
      let description = header;
      for (const line of lines) {
        if (description.length + line.length + 60 > 4096) { description += '\nAdditional rewards omitted.'; break; }
        description += line + '\n\n';
      }
      const embed = new EmbedBuilder().setTitle('🍄 Level Rewards').setColor('#2ecc71')
        .setDescription(description).setFooter({ text: footer.slice(0, 2048) });
      return await InteractionHelper.safeEditReply(interaction, { embeds: [embed], allowedMentions: { parse: [] } });
    } catch (error) {
      await handleInteractionError(interaction, error, { type: 'command', commandName: 'levelrewards' });
    }
  }
};
