import {
  ParseClient,
  Client,
  Message,
  PresenceUpdateStatus,
  ActivityType,
  definePlugins,
} from "seyfert";
import mongo from "./database/mongo.ts";
import { Yuna } from "yunaforseyfert";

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
        name: `Um economia brilhante`,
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
  plugins: definePlugins(
        Yuna.plugin({
          parser: true
        })
    ),
});

client.start().then(() => {
  mongo();
  client.uploadCommands({ cachePath: "./commands.json" });

})