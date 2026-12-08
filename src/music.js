import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder
} from "discord.js";
import { spotifyTrackToSearchQuery } from "./spotify.js";

const PURPLE = 0x8B5CF6;

export function getPlayer(client, guildId) {
  return client.lavalink.getPlayer(guildId);
}

export async function requireVoice(interaction) {
  const voice = interaction.member?.voice?.channel;
  if (!voice) throw new Error("Join a voice channel first.");
  const botVoice = interaction.guild.members.me?.voice?.channel;
  if (botVoice && botVoice.id !== voice.id) {
    throw new Error("I'm already playing in another voice channel.");
  }
  return voice;
}

export async function playInput(client, interaction, rawInput) {
  const voice = await requireVoice(interaction);
  if (!client.lavalink.useable) throw new Error("The audio server is not connected yet. Please try again in a moment.");

  let query = rawInput.trim();
  let source = undefined;

  if (/open\.spotify\.com\/track\//i.test(query)) {
    const metadataQuery = await spotifyTrackToSearchQuery(query);
    query = `ytmsearch:${metadataQuery}`;
  } else if (/open\.spotify\.com\/(album|playlist)\//i.test(query)) {
    throw new Error("Spotify album/playlist links are not enabled in this starter build. Use a Spotify track link.");
  } else if (!/^https?:\/\//i.test(query)) {
    query = `ytmsearch:${query}`;
  } else if (/youtu\.be|youtube\.com/i.test(query)) {
    source = "youtube";
  } else {
    throw new Error("Use a YouTube link, a song search, or a Spotify track link.");
  }

  let player = getPlayer(client, interaction.guildId);
  if (!player) {
    player = await client.lavalink.createPlayer({
      guildId: interaction.guildId,
      voiceChannelId: voice.id,
      textChannelId: interaction.channelId,
      selfDeaf: true,
      volume: 75
    });
  }

  if (player.voiceChannelId !== voice.id) {
    player.voiceChannelId = voice.id;
  }
  await player.connect();

  const result = await player.search(
    source ? { query, source } : { query },
    interaction.user
  );

  if (!result?.tracks?.length) throw new Error("No playable result found. Try another title or link.");

  const tracks = result.loadType === "playlist" ? result.tracks : [result.tracks[0]];
  await player.queue.add(tracks);

  if (!player.playing) await player.play();

  return { player, track: tracks[0], count: tracks.length };
}

export function createPlayerPanel(track, requester) {
  const info = track.info || {};
  const duration = info.isStream ? "LIVE" : formatDuration(info.length);
  const embed = new EmbedBuilder()
    .setColor(PURPLE)
    .setAuthor({ name: "ROMANIA MUSIC • NEON PLAYER" })
    .setTitle(info.title || "Unknown track")
    .setDescription(`**Artist:** ${info.author || "Unknown"}\\n**Duration:** ${duration}\\n**Requested by:** ${requester}`)
    .setFooter({ text: "NEON GAMING • Your server, your vibe" });

  if (info.uri) embed.setURL(info.uri);
  if (info.artworkUrl) embed.setThumbnail(info.artworkUrl);

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("music_pause").setLabel("Pause").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("music_resume").setLabel("Resume").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId("music_skip").setLabel("Skip").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("music_stop").setLabel("Stop").setStyle(ButtonStyle.Danger)
  );

  return { embeds: [embed], components: [row] };
}

export function formatDuration(ms = 0) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}
