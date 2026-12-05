import {
  Declare,
  Command,
  type CommandContext,
  IgnoreCommand,
  Embed,
} from "seyfert";
import { userModel } from "../../database/schemas/_user.ts";

@Declare({
  name: "cooldown",
  aliases: ["cd"],
  description: "Verifique seu cooldown.",
  ignore: IgnoreCommand.Slash,
})
export default class CooldownCommand extends Command {
  async run(ctx: CommandContext) {
    await ctx.deferReply();

    const user = await userModel.findOne({ userId: String(ctx.author.id) });

    if (!user) {
      const newUser = new userModel({ userId: String(ctx.author.id) });
      await newUser.save();
      return await ctx.editOrReply({
        content: `${ctx.author} | Use o comando novamente.`,
      });
    }

    const lastDaily = user.lastDaily || 0;
    const now = Date.now();

    const lastDailyTimestamp = new Date(lastDaily).getTime();
    const miliseconds = 24 * 60 * 60 * 1000;
    const DailyTimestamp = now - lastDailyTimestamp < miliseconds;

    const embed = new Embed({
      title: "Cooldown",
      description: `- ${DailyTimestamp ? "<:uncheck:1578505724269559968>" : "<a:check:1578505298648498268>"} Diário: ${DailyTimestamp ? "{time}".replace("{time}", `<t:${String(Math.floor((lastDailyTimestamp + miliseconds) / 1000))}:R>`) : "disponível."}`,
      color: parseInt(DailyTimestamp ? "eb3734" : "6beb34", 16),
    });
    return await ctx.editOrReply({
      embeds: [embed],
    });
  }
}
