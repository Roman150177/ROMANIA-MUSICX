import "dotenv/config";
import { REST, Routes } from "discord.js";
import { commands } from "./commands.js";

if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) {
  throw new Error("Set DISCORD_TOKEN and CLIENT_ID first.");
}

const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);

if (process.env.GUILD_ID) {
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log("ROMANIA MUSIC guild commands registered.");
} else {
  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID),
    { body: commands }
  );
  console.log("Global commands registered. They may take time to appear.");
}
