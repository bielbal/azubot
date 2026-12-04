import { Declare, Command, type CommandContext, IgnoreCommand } from "seyfert";
import { userModel } from "../../database/schemas/_user.ts";
@Declare({
  name: "daily",
  aliases: ['d'],
  description: "Resgate seu báu diário.",
  ignore: IgnoreCommand.Slash,
})
export default class DailyCommand extends Command {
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

    if (now - lastDailyTimestamp < miliseconds) {
      const nextDailyTimestamp = Math.floor(
        (lastDailyTimestamp + miliseconds) / 1000,
      );

      return await ctx.editOrReply({
        content: `<:chest3:1578502657713242328> Você já resgatou seu diário hoje! Retorne <t:${nextDailyTimestamp}:R>`,
      });
    }

    const dailyReward = Math.floor(Math.random() * 10000) + 9999;
    user.coins += dailyReward;
    user.lastDaily = new Date();

    await user.save();

    return await ctx.editOrReply({
      content: `<:chest2:1578502518567084213> Você resgatou <:money:1576742261776060487> ${dailyReward.toLocaleString("pt-BR")} coins.`,
    });
  }
}
