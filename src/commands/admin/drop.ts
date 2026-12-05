import {
  Declare, Command, type CommandContext, Options,
  createNumberOption, createStringOption, createChannelOption, createBooleanOption,
  ActionRow, Button, Embed, MessageFlags, ChannelType,
  IgnoreCommand,
} from "seyfert";
import { ButtonStyle, PermissionFlagsBits } from "seyfert/lib/types";
import { userModel } from "../../database/schemas/_user.ts";

function parseTime(str: string): number | null {
  const m = str?.trim().toLowerCase().match(/^(\d+)(s|m|h)$/);
  if (!m) return null;
  const mult: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000 };
  return Number(m[1]) * mult[m[2]];
}

const USAGE_MSG = [
  "❌ **Uso incorreto do comando!**",
  "",
  "**Formato:** `!drop <quantidade> <tempo> <valor> [permitir_adm] [canal]`",
  "**Exemplos:**",
  "• `!drop 5 1m 500` *(5 ganhadores, 1 minuto, 500 coins cada)*",
  "• `!drop 3 30s 1000 true` *(permite ADMs)*",
  "• `!drop 2 5m 2500 false #geral` *(envia em outro canal)*",
  "",
  "-# **Limites:** Quantidade `1 a 50` • Tempo `10s a 24h` (`s`, `m`, `h`) • Valor `1 a 10.000.000`",
].join("\n");

const options = {
  quantidade: createNumberOption({ description: "Qtd de ganhadores sorteados (1-50).", required: true, min_value: 1, max_value: 50 }),
  tempo: createStringOption({ description: "Tempo (ex: 30s, 5m, 1h).", required: true }),
  valor: createNumberOption({ description: "Coins por ganhador.", required: true, min_value: 1, max_value: 10_000_000 }),
  permitir_adm: createBooleanOption({ description: "ADMs podem participar? (Padrão: Não)", required: false }),
  canal: createChannelOption({ description: "Canal do drop (opcional).", required: false, channel_types: [ChannelType.GuildText, ChannelType.GuildAnnouncement] }),
};

@Declare({ ignore: IgnoreCommand.Slash, name: "drop", aliases: ["sorteio"], description: "Crie um sorteio de coins por tempo." })
@Options(options)
export default class DropCommand extends Command {
  async onOptionsError(ctx: CommandContext<typeof options>) {
    return await ctx.write({
      content: USAGE_MSG,
      flags: MessageFlags.Ephemeral,
    });
  }

  async run(ctx: CommandContext<typeof options>) {
    if (!ctx.guildId) return;

    const qtd = Math.floor(Number(ctx.options.quantidade));
    const valor = Math.floor(Number(ctx.options.valor));
    const ms = parseTime(ctx.options.tempo);
    const allowAdm = ctx.options.permitir_adm ?? false;
    const channelId = ctx.options.canal?.id ?? ctx.channelId;

    if (
      !Number.isInteger(qtd) || qtd < 1 || qtd > 50 ||
      !Number.isInteger(valor) || valor < 1 ||
      !ms || ms < 10_000 || ms > 86_400_000
    ) {
      return await ctx.write({
        content: USAGE_MSG,
        flags: MessageFlags.Ephemeral,
      });
    }

    const total = qtd * valor;
    const author = await userModel.findOneAndUpdate(
      { userId: String(ctx.author.id), coins: { $gte: total } },
      { $inc: { coins: -total } }
    );
    if (!author) {
      return await ctx.write({ content: `Saldo insuficiente! Precisa de <:money:1576742261776060487> **${total.toLocaleString("pt-BR")}** coins.`, flags: MessageFlags.Ephemeral });
    }

    const participants = new Set<string>();
    const end = Math.floor((Date.now() + ms) / 1000);
    let closed = false;

    const getUI = (ended = false, winners: string[] = []) => {
      const embed = new Embed()
        .setTitle(ended ? "🎉 Drop Encerrado!" : "🎉 Drop de Coins!")
        .setColor(ended ? 0x95a5a6 : 0x2ecc71)
        .setDescription(`Criado por ${ctx.author} • Prêmio: <:money:1576742261776060487> **${valor.toLocaleString("pt-BR")}** coins/ganhador`)
        .addFields(
          { name: "Ganhadores", value: `**${qtd}**`, inline: true },
          { name: "Participantes", value: `**${participants.size}**`, inline: true },
          { name: "Encerra", value: ended ? "Finalizado" : `<t:${end}:R>`, inline: true },
          { name: "ADMs", value: allowAdm ? "✅ Liberado" : "❌ Bloqueado", inline: true }
        );

      if (ended) {
        const lista = winners.length ? winners.map((id, i) => `**${i + 1}.** <@${id}>`).join("\n") : "*Ninguém participou*";
        embed.addFields({ name: `🏆 Sorteados (${winners.length}/${qtd})`, value: lista, inline: false });
      }

      const row = new ActionRow<Button>().addComponents(
        new Button()
          .setCustomId("join_drop")
          .setLabel(`Participar (${participants.size})`)
          .setStyle(ended ? ButtonStyle.Secondary : ButtonStyle.Success)
          .setDisabled(ended)
      );
      return { embeds: [embed], components: [row] };
    };

    const msg = await ctx.client.messages.write(channelId, getUI(false)).catch(async () => {
      await userModel.findOneAndUpdate({ userId: String(ctx.author.id) }, { $inc: { coins: total } });
      return null;
    });
    if (!msg) return await ctx.write({ content: "Sem permissão para enviar no canal (coins devolvidos).", flags: MessageFlags.Ephemeral });

    // Se enviou em outro canal, apenas reage com ✅ na mensagem do comando em vez de mandar 2ª mensagem
    if (channelId !== ctx.channelId && ctx.message) {
      await ctx.message.react("✅").catch(() => {});
    }

    const collector = msg.createComponentCollector({
      timeout: ms,
      filter: (i) => i.customId === "join_drop",
      onStop: async () => {
        closed = true;
        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        const winners = shuffled.slice(0, qtd);

        for (const winnerId of winners) {
          await userModel.findOneAndUpdate(
            { userId: String(winnerId) },
            { $inc: { coins: valor } },
            { upsert: true }
          );
        }

        const sobra = qtd - winners.length;
        if (sobra > 0) {
          await userModel.findOneAndUpdate(
            { userId: String(ctx.author.id) },
            { $inc: { coins: sobra * valor } }
          );
        }

        // Apenas edita o embed original com os ganhadores (sem mandar nova mensagem)
        await msg.edit(getUI(true, winners)).catch(() => {});
      },
    });

    collector.run("join_drop", async (i) => {
      if (i.user.bot || closed) return;
      if (!allowAdm && i.user.id !== ctx.author.id && i.member?.permissions?.has(PermissionFlagsBits.Administrator)) {
        return await i.write({ content: "ADMs não podem participar deste drop!", flags: MessageFlags.Ephemeral });
      }
      if (participants.has(i.user.id)) {
        return await i.write({ content: "Você já está participando deste drop!", flags: MessageFlags.Ephemeral });
      }

      participants.add(i.user.id);
      // Apenas atualiza o botão e o embed (sem mandar followup)
      await i.update(getUI(false));
    });
  }
}

