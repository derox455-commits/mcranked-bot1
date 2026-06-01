require('dotenv').config();

console.log("=== DEBUG TOKEN ===");
console.log("Token chargé :", process.env.DISCORD_TOKEN ? "✅ OUI" : "❌ NON");
console.log("Longueur du token :", process.env.DISCORD_TOKEN ? process.env.DISCORD_TOKEN.length : 0);
console.log("====================\n");

// ── Keep-alive ─────────────────────────────────────────────────────────────
const http = require('http');
const https = require('https');
const server = http.createServer((req, res) => { res.writeHead(200); res.end('OK'); });
server.listen(process.env.PORT || 3000, () => {
  console.log(`🌐 Serveur keep-alive en écoute sur le port ${process.env.PORT || 3000}`);
});
if (process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL) {
  const pingUrl = process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_URL;
  setInterval(() => {
    const lib = pingUrl.startsWith('https') ? https : http;
    lib.get(pingUrl, (res) => {
      console.log(`✅ Keep-alive ping → ${res.statusCode}`);
    }).on('error', (err) => {
      console.warn(`⚠️ Keep-alive ping échoué : ${err.message}`);
    });
  }, 5 * 60 * 1000);
}
// ──────────────────────────────────────────────────────────────────────────

const {
  Client, GatewayIntentBits, REST, Routes,
  SlashCommandBuilder, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
  PermissionsBitField
} = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
});

const MODES = [
  { label: '⚔️ Sword',     value: 'Sword'    },
  { label: '🍶 Potion',    value: 'Potion'   },
  { label: '🏔️ Vanilla',  value: 'Vanilla'  },
  { label: '💎 Dia SMP',   value: 'DiaSMP'   },
  { label: '🪓 Axe',       value: 'Axe'      },
  { label: '🔥 Neth OP',   value: 'NethOP'   },
  { label: '☀️ UHC',       value: 'UHC'      },
  { label: '🔨 Mace',      value: 'Mace'     },
  { label: '🗡️ SpeaMace', value: 'SpeaMace' },
];

const RANKS = {
  Sword:    { unranked:'', lt5:'1510955738305007707', ht5:'1510955808685297705', lt4:'1510009891501248692', ht4:'1510009881720000603', lt3:'1510010524606267422', ht3:'1510010531329605683', lt2:'1510730810641350809', ht2:'1510368697212997632', lt1:'1510370981091217571', ht1:'1510732240785768610' },
  Potion:   { unranked:'', lt5:'1510009897398440057', ht5:'1510009893086695564', lt4:'1510955454262546472', ht4:'1510009885171912704', lt3:'1510010525214445799', ht3:'1510955662325059594', lt2:'1510730691564798123', ht2:'1510370671354708088', lt1:'1510371493433835744', ht1:'1510731544916918433' },
  Vanilla:  { unranked:'', lt5:'1510009900552683682', ht5:'1510009892612866321', lt4:'1510009887114002673', ht4:'1510009880843522208', lt3:'1510010512627335348', ht3:'1510010531187003402', lt2:'1510730865536405665', ht2:'1510368820026544249', lt1:'1510370102543908884', ht1:'1510731548142604448' },
  DiaSMP:   { unranked:'', lt5:'1510979052322685130', ht5:'1510009895011877126', lt4:'1510979258913263729', ht4:'1510979338819080305', lt3:'1510979407521775676', ht3:'1510979474777309244', lt2:'1510979535745581166', ht2:'1510979587083862169', lt1:'1510979651546120312', ht1:'1510979722379661403' },
  Axe:      { unranked:'', lt5:'1510956390083203132', ht5:'1510009894407770336', lt4:'1510009887768314109', ht4:'1510009883054047364', lt3:'1510010526011359404', ht3:'1510010533183488062', lt2:'1510731547240562870', ht2:'1510370555189137561', lt1:'1510370421365674064', ht1:'1510633562649399538' },
  NethOP:   { unranked:'', lt5:'1510009896710438952', ht5:'1510009891799040000', lt4:'1510009889894957087', ht4:'1510009884496761012', lt3:'1510372572208955513', ht3:'1510984474198806599', lt2:'1510730687752175728', ht2:'1510369825900200097', lt1:'1510371246720680149', ht1:'1510731545382748192' },
  UHC:      { unranked:'', lt5:'1510009900107960621', ht5:'1510009896635203655', lt4:'1510009891006447666', ht4:'1510009885872488629', lt3:'1510010526649024572', ht3:'1510010530323103945', lt2:'1510377497642930277', ht2:'1510369531120586953', lt1:'1510371874780086352', ht1:'1510731542933274665' },
  Mace:     { unranked:'', lt5:'1510009899004854342', ht5:'1510009895544557752', lt4:'1510957242793463869', ht4:'1510009882051481782', lt3:'1510010522982945109', ht3:'1510010530323103945', lt2:'1510730691040510052', ht2:'1510368507823526041', lt1:'1510370102988771358', ht1:'1510633596581318767' },
  SpeaMace: { unranked:'', lt5:'1510009899797450943', ht5:'1510957443168075857', lt4:'1510009886530867231', ht4:'1510009882785611877', lt3:'1510010523943440577', ht3:'1510957505587445832', lt2:'1510729172107137164', ht2:'1510369011446055103', lt1:'1510370094348238989', ht1:'1510957577234813029' },
};

const RANG_LABELS = { unranked:'Unranked', lt5:'LT5', ht5:'HT5', lt4:'LT4', ht4:'HT4', lt3:'LT3', ht3:'HT3', lt2:'LT2', ht2:'HT2', lt1:'LT1', ht1:'HT1' };
const RANG_ORDER  = ['unranked','lt5','ht5','lt4','ht4','lt3','ht3','lt2','ht2','lt1','ht1'];

const SALON_RESULTATS = '1508503724559958086';
const COOLDOWN_MS     = 5 * 24 * 60 * 60 * 1000; // 5 jours

const files     = new Map(); // messageId → data
const cooldowns = new Map(); // userId   → Map<mode, expiration>

// ── Fonctions cooldown ─────────────────────────────────────────────────────
function setCooldown(userId, mode) {
  if (!cooldowns.has(userId)) cooldowns.set(userId, new Map());
  cooldowns.get(userId).set(mode, Date.now() + COOLDOWN_MS);
}
function getCooldown(userId, mode) {
  if (!cooldowns.has(userId)) return null;
  const exp = cooldowns.get(userId).get(mode);
  if (!exp) return null;
  if (Date.now() > exp) { cooldowns.get(userId).delete(mode); return null; }
  return exp;
}
function removeCooldown(userId, mode) {
  if (!cooldowns.has(userId)) return false;
  if (mode) return cooldowns.get(userId).delete(mode);
  cooldowns.delete(userId);
  return true;
}
function getAllCooldowns(userId) {
  if (!cooldowns.has(userId)) return [];
  const result = [];
  for (const [mode, exp] of cooldowns.get(userId).entries()) {
    if (Date.now() > exp) { cooldowns.get(userId).delete(mode); continue; }
    result.push({ mode, expiration: exp });
  }
  return result;
}
function formatTempsRestant(exp) {
  const ms      = exp - Date.now();
  const jours   = Math.floor(ms / (1000 * 60 * 60 * 24));
  const heures  = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (jours  > 0) return `${jours}j ${heures}h ${minutes}min`;
  if (heures > 0) return `${heures}h ${minutes}min`;
  return `${minutes}min`;
}

// ── Helpers UI ─────────────────────────────────────────────────────────────
function getModeLabel(value) {
  return MODES.find(m => m.value === value)?.label || value;
}

function buildEmbed(data) {
  const modesLabel = data.modes.map(getModeLabel).join(', ');
  const joueurs    = data.players.length > 0
    ? data.players.map((p, i) => `${i + 1}. <@${p}>`).join('\n')
    : "*Personne pour l'instant*";
  return new EmbedBuilder()
    .setColor(0x8B5CF6)
    .setTitle('File de test ouverte')
    .addFields(
      { name: 'Mode(s) testé(s)',              value: modesLabel },
      { name: `Joueurs dans la file (${data.players.length})`, value: joueurs },
      { name: 'Testeur principal',             value: `<@${data.hostId}>` }
    )
    .setFooter({ text: `McRanked | ${new Date().getFullYear()}` })
    .setTimestamp();
}

function buildButtons(fermee = false) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('join') .setLabel('Rejoindre')    .setStyle(ButtonStyle.Success)   .setDisabled(fermee),
    new ButtonBuilder().setCustomId('leave').setLabel('Quitter')      .setStyle(ButtonStyle.Secondary) .setDisabled(fermee),
    new ButtonBuilder().setCustomId('close').setLabel('Fermer la file').setStyle(ButtonStyle.Danger)   .setDisabled(fermee),
  );
}

// ── Ready ──────────────────────────────────────────────────────────────────
client.once('ready', async () => {
  console.log(`✅ Bot connecté : ${client.user.tag}`);

  // /tierlist
  const tierlist = new SlashCommandBuilder()
    .setName('tierlist')
    .setDescription('Ouvre une file de test (un ou plusieurs modes)');
  for (let i = 0; i < MODES.length; i++) {
    tierlist.addStringOption(opt => {
      const base = opt
        .setName(`mode${i + 1}`)
        .setDescription(`Mode ${i + 1} à inclure dans la file`)
        .addChoices(...MODES.map(m => ({ name: m.label, value: m.value })));
      if (i === 0) base.setRequired(true);
      return base;
    });
  }

  // /resultat
  const resultat = new SlashCommandBuilder()
    .setName('resultat')
    .setDescription('Donne le résultat du test à un joueur')
    .addUserOption(opt   => opt.setName('joueur')     .setDescription('Le joueur testé')             .setRequired(true))
    .addStringOption(opt => opt.setName('mode')       .setDescription('Le mode testé')               .setRequired(true).addChoices(...MODES.map(m => ({ name: m.label, value: m.value }))))
    .addStringOption(opt => opt.setName('rang_avant') .setDescription('Rang avant le test')          .setRequired(true).addChoices(...RANG_ORDER.map(r => ({ name: RANG_LABELS[r], value: r }))))
    .addStringOption(opt => opt.setName('rang_obtenu').setDescription('Rang obtenu après le test')   .setRequired(true).addChoices(...RANG_ORDER.map(r => ({ name: RANG_LABELS[r], value: r }))));

  // /cooldown
  const cooldownCmd = new SlashCommandBuilder()
    .setName('cooldown')
    .setDescription('Gérer les cooldowns des joueurs')
    .addSubcommand(sub =>
      sub.setName('voir').setDescription("Voir tous les cooldowns actifs d'un joueur")
        .addUserOption(opt => opt.setName('joueur').setDescription('Le joueur à vérifier').setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('retirer').setDescription("Retirer le cooldown d'un joueur (admin seulement)")
        .addUserOption(opt => opt.setName('joueur').setDescription('Le joueur').setRequired(true))
        .addStringOption(opt => opt.setName('mode').setDescription('Le mode (laisser vide = tous les modes)')
          .addChoices(...MODES.map(m => ({ name: m.label, value: m.value })))
        )
    );

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  for (const guild of client.guilds.cache.values()) {
    await rest.put(Routes.applicationGuildCommands(client.application.id, guild.id), {
      body: [tierlist.toJSON(), resultat.toJSON(), cooldownCmd.toJSON()]
    });
    console.log(`✅ Commandes enregistrées dans : ${guild.name}`);
  }
});

// ── Interactions ───────────────────────────────────────────────────────────
client.on('interactionCreate', async interaction => {

  // ── /tierlist ────────────────────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === 'tierlist') {
    const modesSet = new Set();
    for (let i = 1; i <= MODES.length; i++) {
      const val = interaction.options.getString(`mode${i}`);
      if (val) modesSet.add(val);
    }
    const modes = [...modesSet];
    const salon = process.env.QUEUE_CHANNEL_ID
      ? await client.channels.fetch(process.env.QUEUE_CHANNEL_ID).catch(() => interaction.channel)
      : interaction.channel;

    const data = { modes, players: [], hostId: interaction.user.id };
    const msg  = await salon.send({
      content: '<@&1510010532621582546>',
      embeds: [buildEmbed(data)],
      components: [buildButtons()]
    });
    data.messageId = msg.id;
    data.channelId = msg.channel.id;
    files.set(msg.id, data);

    return interaction.reply({ content: `✅ File **${modes.map(getModeLabel).join(', ')}** ouverte !`, ephemeral: true });
  }

  // ── /resultat ────────────────────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === 'resultat') {
    // Seuls les admins / testeurs peuvent utiliser cette commande
    if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
      return interaction.reply({ content: '❌ Tu n\'as pas la permission d\'utiliser cette commande.', ephemeral: true });
    }

    const joueur    = interaction.options.getUser('joueur');
    const mode      = interaction.options.getString('mode');
    const rangAvant = interaction.options.getString('rang_avant');
    const rangObt   = interaction.options.getString('rang_obtenu');
    const member    = await interaction.guild.members.fetch(joueur.id).catch(() => null);

    if (!member) return interaction.reply({ content: '❌ Joueur introuvable dans le serveur.', ephemeral: true });

    // Retire l'ancien rôle de rang pour ce mode, attribue le nouveau
    const modeRanks = RANKS[mode];
    if (modeRanks) {
      for (const [key, roleId] of Object.entries(modeRanks)) {
        if (roleId && member.roles.cache.has(roleId)) {
          await member.roles.remove(roleId).catch(() => {});
        }
      }
      const newRoleId = modeRanks[rangObt];
      if (newRoleId) await member.roles.add(newRoleId).catch(() => {});
    }

    // Pose le cooldown
    setCooldown(joueur.id, mode);

    // Message dans le salon résultats
    const salonResultats = await client.channels.fetch(SALON_RESULTATS).catch(() => null);
    const labelAvant = RANG_LABELS[rangAvant] ?? rangAvant;
    const labelObt   = RANG_LABELS[rangObt]   ?? rangObt;
    const modeLabel  = getModeLabel(mode);

    const embed = new EmbedBuilder()
      .setColor(0x8B5CF6)
      .setTitle('📋 Résultat de test')
      .addFields(
        { name: 'Joueur',      value: `<@${joueur.id}>`,           inline: true },
        { name: 'Mode',        value: modeLabel,                    inline: true },
        { name: 'Rang avant',  value: labelAvant,                   inline: true },
        { name: 'Rang obtenu', value: labelObt,                     inline: true },
        { name: 'Testeur',     value: `<@${interaction.user.id}>`,  inline: true },
      )
      .setTimestamp();

    if (salonResultats) await salonResultats.send({ embeds: [embed] });

    return interaction.reply({ content: `✅ Résultat enregistré pour <@${joueur.id}> en **${modeLabel}** : **${labelAvant}** → **${labelObt}**`, ephemeral: true });
  }

  // ── /cooldown ────────────────────────────────────────────────────────────
  if (interaction.isChatInputCommand() && interaction.commandName === 'cooldown') {
    const sub    = interaction.options.getSubcommand();
    const joueur = interaction.options.getUser('joueur');

    if (sub === 'voir') {
      const actifs = getAllCooldowns(joueur.id);
      if (actifs.length === 0) {
        return interaction.reply({ content: `✅ <@${joueur.id}> n'a aucun cooldown actif.`, ephemeral: true });
      }
      const lignes = actifs.map(c => `• **${getModeLabel(c.mode)}** — encore ${formatTempsRestant(c.expiration)}`).join('\n');
      return interaction.reply({ content: `⏳ Cooldowns de <@${joueur.id}> :\n${lignes}`, ephemeral: true });
    }

    if (sub === 'retirer') {
      if (!interaction.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        return interaction.reply({ content: '❌ Seuls les administrateurs peuvent retirer un cooldown.', ephemeral: true });
      }
      const mode = interaction.options.getString('mode') || null;
      const ok   = removeCooldown(joueur.id, mode);
      if (!ok) return interaction.reply({ content: `ℹ️ Aucun cooldown à retirer pour <@${joueur.id}>${mode ? ` en **${getModeLabel(mode)}**` : ''}.`, ephemeral: true });
      return interaction.reply({ content: `✅ Cooldown retiré pour <@${joueur.id}>${mode ? ` en **${getModeLabel(mode)}**` : ' (tous les modes)'}.`, ephemeral: true });
    }
  }

  // ── Boutons : join / leave / close ────────────────────────────────────────
  if (interaction.isButton()) {
    const messageId = interaction.message.id;
    const data      = files.get(messageId);

    if (!data) {
      return interaction.reply({ content: '❌ File introuvable (le bot a peut-être redémarré).', ephemeral: true });
    }

    // ── JOIN ────────────────────────────────────────────────────────────────
    if (interaction.customId === 'join') {
      const userId = interaction.user.id;

      // Vérifie cooldown sur tous les modes de la file
      const cdActif = data.modes.find(m => getCooldown(userId, m));
      if (cdActif) {
        const exp = getCooldown(userId, cdActif);
        return interaction.reply({
          content: `⏳ Tu es en cooldown pour **${getModeLabel(cdActif)}** — encore **${formatTempsRestant(exp)}**.`,
          ephemeral: true
        });
      }

      if (data.players.includes(userId)) {
        return interaction.reply({ content: '⚠️ Tu es déjà dans la file !', ephemeral: true });
      }

      data.players.push(userId);
      await interaction.message.edit({ embeds: [buildEmbed(data)], components: [buildButtons()] });
      return interaction.reply({ content: '✅ Tu as rejoint la file !', ephemeral: true });
    }

    // ── LEAVE ───────────────────────────────────────────────────────────────
    if (interaction.customId === 'leave') {
      const userId = interaction.user.id;
      const idx    = data.players.indexOf(userId);

      if (idx === -1) {
        return interaction.reply({ content: '⚠️ Tu n\'es pas dans la file.', ephemeral: true });
      }

      data.players.splice(idx, 1);
      await interaction.message.edit({ embeds: [buildEmbed(data)], components: [buildButtons()] });
      return interaction.reply({ content: '✅ Tu as quitté la file.', ephemeral: true });
    }

    // ── CLOSE ───────────────────────────────────────────────────────────────
    if (interaction.customId === 'close') {
      const isHost  = interaction.user.id === data.hostId;
      const isAdmin = interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles);

      if (!isHost && !isAdmin) {
        return interaction.reply({ content: '❌ Seul le testeur principal ou un admin peut fermer la file.', ephemeral: true });
      }

      await interaction.message.edit({ embeds: [buildEmbed(data)], components: [buildButtons(true)] });
      files.delete(messageId);
      return interaction.reply({ content: '🔒 File fermée.', ephemeral: true });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);