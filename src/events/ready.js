import { REST, Events, Routes } from 'discord.js';
import mongoose from 'mongoose';

const log = (e) => console.log(`\x1b[32m${e}\x1b[0m`);
const logErr = (e) => console.log(`\x1b[31m${e}\x1b[0m`);

export default {
  event: Events.ClientReady,
  once: true,
  run: async (client) => {
    client.app.get('/icon', async (req, res) => {
      let str = req.query.size ? `?size=${req.query.size}` : '';
      res.redirect(client.user.displayAvatarURL() + str);
    });

    client.app.get('/apidata', async (req, res) => {
      let data = {
        serverCount: client.guilds.cache.size,
        userCount: client.guilds.cache.reduce(
          (sum, g) => sum + (g.memberCount || 0),
          0
        ),
        commandCount: client.slashArray?.length || 0,
        uptime: client.uptime,
        ping: Math.round(client.ws.ping),
        ramMb: +(process.memoryUsage().rss / 1024 / 1024).toFixed(1),
        id: client.user.id,
      };
      res.json(data);
    });
    console.clear();
    log(`Bot is online!: ${client.user.tag}`);
    const CLIENT_ID = client.user.id;
    const rest = new REST({
      version: '10',
    }).setToken(process.env.TOKEN);
    const registerCommands = async () => {
      try {
        const data = await rest.put(Routes.applicationCommands(CLIENT_ID), {
          body: client.slashArray,
        });
        client.slashId = new Map(data.map((e) => [e.name, e.id]));
        rest
          .put(
            Routes.applicationGuildCommands(CLIENT_ID, process.env.GUILD_ID),
            { body: client.slashDevArray }
          )
          .then(() => {
            log('Successfully registered command locally');
          });
        log('Succesfully registered command globally');
      } catch (err) {
        if (err) console.log(err);
        logErr(
          'The provided server id is not valid, please invite the bot to the server'
        );
      }
    };

    const connectDatabase = async () => {
      if (!process.env.MONGO) {
        logErr('MONGO URI is not set in environment variables (.env)');
        return;
      }
      try {
        await mongoose.connect(process.env.MONGO);
        log('MongoDB Successfully Connected');
      } catch (err) {
        consoe.error(err);
        logErr('Faied to connect to MongoDB');
      }
    };

    await Promise.all([registerCommands(), connectDatabase()]);
  },
};
