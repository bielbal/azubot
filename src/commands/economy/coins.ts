import { Declare, Command, type CommandContext, IgnoreCommand } from "seyfert";
import { userModel } from "../../database/schemas/_user.ts";

@Declare({
  name: "coins",
  aliases: ["c"],
  description: "Veja quantos coins possui.",
  ignore: IgnoreCommand.Slash,
})
export default class CoinsCommand extends Command {
  async run(ctx: CommandContext) {
    await ctx.deferReply();

    const user = await userModel
      .findOne({ userId: String(ctx.author.id) })

    if (!user) {
      const newUser = new userModel({ userId: String(ctx.author.id) });
      await newUser.save();
      return await ctx.editOrReply({
        content: `${ctx.author} | Use o comando novamente.`,
      });
    }

    const extra = !user.lastDaily
      ? "\n-# <:chest:1578496153824006305> Resgate seu báu usando **adaily**."
      : `\n-# Sua posição no rank global é **${
          (await userModel.countDocuments({
            coins: {
              $gt: user.coins,
            },
          })) + 1
        }**.`;
    return await ctx.editOrReply({
      content: `Você tem <:money:1576742261776060487> ${user.coins.toLocaleString("pt-BR")} coins em sua carteira.${extra}`,
    });
  }
}
