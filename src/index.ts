import {
  ParseClient,
  Client,
  Message,
  PresenceUpdateStatus,
  ActivityType,
} from "seyfert";
import mongo from "./database/mongo.ts";

declare module "seyfert" {
  interface SeyfertRegistry {
    client: ParseClient<Client<true>>; // Gateway
    // client: ParseClient<HttpClient>;         // HTTP
    // client: ParseClient<WorkerClient<true>>; // Worker
  }
}

const client = new Client({
  presence: (shardId) => ({
    status: PresenceUpdateStatus.Online,
    activities: [
      {
        name: "Apostando com amigos",
        type: ActivityType.Competing,
      },
      {
        name: "Gerando drop super-ricos",
        type: ActivityType.Playing,
      },
      {
        name: `Pegando coins `,
        type: ActivityType.Competing,
      },
    ],
    since: Date.now(),
    afk: false,
  }),
  commands: {
    prefix: () => {
      return ["a"];
    },
    reply: (ctx) => true,
    deferReplyResponse: (ctx) => ({
      content: "<:loading:1578488249314443438> Carregando...",
    }),
  },
});

client.start().then(() => {
  mongo();
  client.uploadCommands({ cachePath: "./commands.json" });
});
