// Always anchor PM2 to the stable `current` symlink (NEVER `__dirname`,
// because Node resolves `__dirname` to a versioned `releases/<id>` path that
// gets pruned on future deploys!).
const appDir = (process.env.VPS_APP_DIR || "/var/www/arnob-portfolio").replace(
  /\/+$/,
  ""
);
const currentDir = `${appDir}/current`;

module.exports = {
  apps: [
    {
      name: "arnob-portfolio",
      script: `${currentDir}/server.js`,
      cwd: currentDir,
      instances: 1,
      exec_mode: "fork",
      node_args: "--env-file-if-exists=.env",
      autorestart: true,
      watch: false,
      max_memory_restart: "380M",
      kill_timeout: 5000,
      env: {
        NODE_ENV: "production",
        HOSTNAME: "127.0.0.1",
        PORT: 3000,
      },
    },
  ],
};
