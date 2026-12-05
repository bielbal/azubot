import {
  Declare,
  Command,
  type CommandContext,
  createUserOption,
  Options,
  createStringOption,
  createNumberOption,
  MessageFlags,
} from "seyfert";
import { userModel } from "../../database/schemas/_user.ts";

const options = {
  user: createUserOption({
    description: "Selecione um usuário.",
    required: true,
  }),
  type: createStringOption({
    description: "Qual tipo de operação?",
    required: true,
    choices: [
      { name: "Adicionar (Add)", value: "add" },
      { name: "Remover (Rmv)", value: "rmv" },
      { name: "Definir (Set)", value: "set" },
    ],
  }),
  coins: createNumberOption({
    description: "Quanto deseja modificar.",
    required: true,
    min_value: 1,
    max_value: 1_000_000_000,
  }),
};

@Declare({
  name: "setcoins",
  aliases: ["stc"],
  description: "Altere os coins de alguém.",
})
@Options(options)
export default class SetCoinsCommand extends Command {
  async run(ctx: CommandContext<typeof options>) {
    // 1. Validação de permissão (apenas dono)
    if (ctx.author.id !== "1534369975085568032") {
      return await ctx.write({
        content: "Em manutenção.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const usr = ctx.options.user;
    const type = ctx.options.type?.toLowerCase();
    const rawCoins = Number(ctx.options.coins);

    // 2. Validação se o usuário foi passado (previne erro no prefixo se faltar argumento)
    if (!usr) {
      return await ctx.write({
        content: "Você precisa mencionar um usuário válido. Ex: `!stc @usuário add 100`",
        flags: MessageFlags.Ephemeral,
      });
    }

    // 3. Validação contra bots
    if (usr.bot) {
      return await ctx.write({
        content: "Aplicações e bots não são suportados.",
        flags: MessageFlags.Ephemeral,
      });
    }

    // 4. Validação do tipo de operação
    const validTypes = ["add", "rmv", "set"];
    if (!type || !validTypes.includes(type)) {
      return await ctx.write({
        content: `Tipo inválido! Use **"add"**, **"set"** ou **"rmv"**.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    // 5. Validação do valor numérico (bloqueia NaN, Infinity, negativos, zero e decimais)
    if (!Number.isFinite(rawCoins) || !Number.isInteger(rawCoins) || rawCoins <= 0) {
      return await ctx.write({
        content: "Informe um número inteiro válido maior que **0**.",
        flags: MessageFlags.Ephemeral,
      });
    }

    // Limita o valor máximo em 10.000.000
    const coins = Math.min(rawCoins, 1_000_000_000);

    await ctx.deferReply();

    try {
      // Busca ou cria o usuário no banco
      let user = await userModel.findOne({ userId: String(usr.id) });
      if (!user) {
        user = new userModel({ userId: String(usr.id), coins: 0 });
      }

      if (type === "add") {
        // Evita ultrapassar o teto máximo na soma
        user.coins = Math.min(user.coins + coins, 1_000_000_000);
      } else if (type === "rmv") {
        // Evita que o saldo fique negativo
        if (user.coins <= 0) {
          return await ctx.editOrReply({
            content: `${usr} já possui **0** coins, não há nada para remover.`,
          });
        }
        user.coins = Math.max(0, user.coins - coins);
      } else if (type === "set") {
        user.coins = coins;
      }

      await user.save();

      return await ctx.editOrReply({
        content: `${usr} agora tem <:money:1576742261776060487> **${user.coins.toLocaleString("pt-BR")}** coins em sua carteira.`,
      });
    } catch (error) {
      console.error("Erro ao executar setcoins:", error);
      return await ctx.editOrReply({
        content: "Ocorreu um erro ao atualizar o banco de dados. Tente novamente.",
      });
    }
  }
}
