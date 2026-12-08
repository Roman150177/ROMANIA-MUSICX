import "dotenv/config";
import express from "express";
import {
  Client,
  Events,
  GatewayIntentBits,
  EmbedBuilder
} from "discord.js";
import { LavalinkManager } from "lavalink-client";
import { commands } from "./commands.js";
import {
  createPlayerPanel,
  formatDuration,
  getPlayer,
  playInput,
  requireVoice
} from "./music.js";

const required = ["DISCORD_TOKEN", "CLIENT_ID", "LAVALINK_HOST", "LAVALINK_PASSWORD"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const app = express();
app.get("/", (_req, res) => res.status(200).send("ROMANIA MUSIC • online"));
app.get("/health", (_req, res) => res.json({ ok: true, service: "ROMANIA MUSIC" }));
const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`Health server listening on ${port}`));

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates]
});

client.lavalink = new LavalinkManager({
  nodes: [{
    id: "romania-main",
    host: process.env.LAVALINK_HOST,
    port: Number(process.env.LAVALINK_PORT || 2333),
    authorization: process.env.LAVALINK_PASSWORD,
    secure: String(process.env.LAVALINK_SECURE).toLowerCase() === "true"
  }],
  sendToShard: (guildId, payload) => {
    client.guilds.cache.get(guildId)?.shard?.send(payload);
  },
  client: {
    id: process.env.CLIENT_ID,
    username: "ROMANIA MUSIC"
  },
  autoSkip: true,
  playerOptions: {
    defaultSearchPlatform: "ytmsearch",
    clientBasedPositionUpdateInterval: 150,
    onDisconnect: { autoReconnect: true, destroyPlayer: false },
    onEmptyQueue: { destroyAfterMs: 30_000 }
  },
  queueOptions: { maxPreviousTracks: 10 }
});

client.on("raw", packet => client.lavalink.sendRawData(packet));

client.once(Events.ClientReady, async readyClient => {
  console.log(`Logged in as ${readyClient.user.tag}`);
  await client.lavalink.init({
    id: readyClient.user.id,
    username: readyClient.user.username
  });
  console.log("Lavalink manager initialized.");
});

client.lavalink.on("trackStart", async (player, track) => {
  const channel = await client.channels.fetch(player.textChannelId).catch(() => null);
  if (!channel?.isTextBased()) return;
  const requester = track.requester?.username || "ROMANIA member";
  await channel.send(createPlayerPanel(track, requester)).catch(() => {});
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isButton()) {
    const player = getPlayer(client, interaction.guildId);
    if (!player) {
      await interaction.reply({ content: "No active player in this server.", ephemeral: true });
      return;
    }
    try {
      await requireVoice(interaction);
      if (interaction.customId === "music_pause") await player.pause();
      else if (interaction.customId === "music_resume") await player.resume();
      else if (interaction.customId === "music_skip") await player.skip();
      else if (interaction.customId === "music_stop") {
        await player.destroy();
        client.lavalink.deletePlayer(interaction.guildId);
      }
      await interaction.reply({ content: "Neon player updated ✨", ephemeral: true });
    } catch (error) {
      await interaction.reply({ content: error.message || "That action failed.", ephemeral: true }).catch(() => {});
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  const name = interaction.commandName;

  try {
    if (name === "play") {
      await interaction.deferReply();
      const input = interaction.options.getString("song", true);
      const { track, count } = await playInput(client, interaction, input);
      const title = track.info?.title || "Track";
      await interaction.editReply({
        embeds: [new EmbedBuilder()
          .setColor(0x8B5CF6)
          .setTitle("Added to the neon queue")
          .setDescription(`**${title}**\n${count > 1 ? `${count} tracks added.` : "Your track is queued / playing."}`)
          .setFooter({ text: "ROMANIA MUSIC • NEON GAMING" })]
      });
      return;
    }

    const player = getPlayer(client, interaction.guildId);
    if (!player) throw new Error("There is no active music player in this server.");

    if (name !== "queue" && name !== "nowplaying") await requireVoice(interaction);

    if (name === "skip") {
      await player.skip();
      await interaction.reply("⏭️ Skipped.");
    } else if (name === "pause") {
      await player.pause();
      await interaction.reply("⏸️ Paused.");
    } else if (name === "resume") {
      await player.resume();
      await interaction.reply("▶️ Resumed.");
    } else if (name === "stop") {
      await player.destroy();
      client.lavalink.deletePlayer(interaction.guildId);
      await interaction.reply("⏹️ Playback stopped and player disconnected.");
    } else if (name === "volume") {
      const level = interaction.options.getInteger("level", true);
      await player.setVolume(level);
      await interaction.reply(`🔊 Volume set to **${level}%**.`);
    } else if (name === "nowplaying") {
      const track = player.queue.current;
      if (!track) throw new Error("Nothing is playing right now.");
      await interaction.reply({ ...createPlayerPanel(track, track.requester?.username || "ROMANIA member") });
    } else if (name === "queue") {
      const current = player.queue.current;
      const upcoming = player.queue.tracks || [];
      const lines = upcoming.slice(0, 10).map((t, i) =>
        `**${i + 1}.** ${t.info?.title || "Unknown"} • ${formatDuration(t.info?.length || 0)}`
      );
      const description = [
        current ? `**Now:** ${current.info?.title || "Unknown"}` : "**Nothing playing**",
        "",
        ...lines
      ].join("\n");
      await interaction.reply({
        embeds: [new EmbedBuilder().setColor(0x8B5CF6).setTitle("🎶 ROMANIA Queue").setDescription(description.slice(0, 4000))]
      });
    }
  } catch (error) {
    const message = `⚠️ ${error.message || "Something went wrong."}`;
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content: message, ephemeral: true }).catch(() => {});
    } else {
      await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    }
  }
});

client.on("error", error => console.error("Discord client error:", error));
process.on("unhandledRejection", error => console.error("Unhandled rejection:", error));

client.login(process.env.DISCORD_TOKEN);
