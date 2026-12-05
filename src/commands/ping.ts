import { Declare, Command, type CommandContext, IgnoreCommand } from "seyfert";

@Declare({
  name: "ping",
  description: "Veja minha velocidade.",
})
export default class PingCommand extends Command {
  async run(ctx: CommandContext) {
    await ctx.deferReply();
    // Average latency between existing connections
    let ping = ctx.client.gateway.latency || 0;
    await ctx.editOrReply({
      content: `Ping Pong (${ping} ms)`,
    });
  }
}
