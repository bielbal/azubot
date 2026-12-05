import {
  ParseClient,
  Client,
  Message,
  PresenceUpdateStatus,
  ActivityType,
  definePlugins,
} from "seyfert";
import mongo from "./database/mongo.ts";
import { userModel } from "./database/schemas/_user.ts";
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
            // ...
            resolver: {
              useFallbackSubCommand: true,
              /**
               * Event to be emitted each time the commands are prepared.
              */
              afterPrepare: (metadata) => {
                  client.logger.debug(`Ready to use ${metadata.commands.length} commands !`);
              },
            }, // or simply resolver: true to enable it with default settings,
        }),
    ),
});

client.start().then(() => {
  mongo();
  client.uploadCommands({ cachePath: "./commands.json" });
  Yuna.commands.prepare(client /* your bot's client */)
})