import { config } from "seyfert";

export default config.bot({
  token: process.env.TOKEN ?? "",
  locations: {
    base: "src",
    commands: "commands",
    // events: "events"
  },
  intents: ["Guilds", "GuildMembers", "GuildMessages", "MessageContent"],
});
