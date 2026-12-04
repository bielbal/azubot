import chalk from "chalk";
import { connect } from "mongoose";

export default async function mongo() {
  await connect(String(process.env.MONGO), {
    maxPoolSize: 1,
    minPoolSize: 0,
  })
    .then(() => {
      console.log(chalk.blue("> Banco de dados conectou com sucesso"));
    })
    .catch((e) => {
      console.log(
        chalk.yellow(
          `> Banco de dados retornou um erro: \n` + chalk.red(e.message),
        ),
      );
    });
}
