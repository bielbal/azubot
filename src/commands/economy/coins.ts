import { Declare, Command, type CommandContext, IgnoreCommand, createUserOption, Options } from "seyfert";
import { userModel } from "../../database/schemas/_user.ts";

const options = {
    user: createUserOption({
        description: 'Seleione um usuário.',
        required: false
    })
};

@Declare({
  name: "coins",
  aliases: ["c"],
  description: "Veja quantos coins possui.",
})
@Options(options)
export default class CoinsCommand extends Command {
  async run(ctx: CommandContext<typeof options>) {
    let usr = ctx.options.user??ctx.author
    await ctx.deferReply();

    if (usr.bot) {
      return await ctx.editOrReply({
        content: `Aplicações não são suportadas.`
      })
    }
    const user = await userModel
      .findOne({ userId: String(usr.id) })


    if (!user) {
      const newUser = new userModel({ userId: String(usr.id) });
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
      const pronoun = usr.id === ctx.author.id ? 'Você' : usr.username
    return await ctx.editOrReply({
      content: `${pronoun} tem <:money:1576742261776060487> ${user.coins.toLocaleString("pt-BR")} coins em sua carteira.${extra}`,
    });
  }
}


