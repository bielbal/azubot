import { Declare, Command, type CommandContext, IgnoreCommand } from "seyfert";

@Declare({
  name: "ping",
  description: "Show latency with Discord",
})
export default class PingCommand extends Command {
  async run(ctx: CommandContext) {
    await ctx.deferReply();
    // Average latency between existing connections
    let ping = ctx.client.gateway.latency;

    if (isFinite(ping) == true) {
      await ctx.editOrReply({
        content: `The latency is \`${(ping = 0)}\``,
      });
    } else {
      await ctx.editOrReply({
        content: `The latency is \`${Number(ping)}\``,
      });
    }
  }
}
