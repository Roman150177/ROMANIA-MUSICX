import {
  SlashCommandBuilder,
  PermissionFlagsBits
} from "discord.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play a YouTube track or resolve a Spotify track link")
    .addStringOption(o => o.setName("song").setDescription("Song name or supported link").setRequired(true)),
  new SlashCommandBuilder().setName("skip").setDescription("Skip the current track"),
  new SlashCommandBuilder().setName("pause").setDescription("Pause the current track"),
  new SlashCommandBuilder().setName("resume").setDescription("Resume playback"),
  new SlashCommandBuilder().setName("stop").setDescription("Stop music and clear the player"),
  new SlashCommandBuilder().setName("queue").setDescription("Show the upcoming queue"),
  new SlashCommandBuilder().setName("nowplaying").setDescription("Show the current track"),
  new SlashCommandBuilder()
    .setName("volume")
    .setDescription("Set music volume")
    .addIntegerOption(o => o.setName("level").setDescription("Volume from 1 to 100").setMinValue(1).setMaxValue(100).setRequired(true))
].map(c => c.toJSON());
