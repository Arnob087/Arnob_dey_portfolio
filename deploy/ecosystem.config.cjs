module.exports = {
  apps: [
    {
      name: "arnob-portfolio",
      script: "server.js",
      cwd: __dirname,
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
