/**
 * ABOLILA STORE - PM2 Configuration
 * 
 * PM2 process manager configuration for production deployment.
 * 
 * Features:
 * - Cluster mode for multi-core utilization
 * - Auto-restart on crashes
 * - Memory limits
 * - Log rotation
 * - Environment variables
 * 
 * Usage:
 *   pm2 start ecosystem.config.js
 *   pm2 start ecosystem.config.js --env production
 *   pm2 restart abolila
 *   pm2 reload abolila (zero-downtime)
 *   pm2 stop abolila
 *   pm2 delete abolila
 */

module.exports = {
  apps: [
    {
      // Application name
      name: 'abolila',

      // Start script
      script: 'node_modules/next/dist/bin/next',
      args: 'start',

      // Working directory
      cwd: '/var/www/abolila-store',

      // Cluster mode - use all available CPUs
      // For small VPS, set to 2 or 'max'
      instances: 'max',
      exec_mode: 'cluster',

      // Auto-restart settings
      autorestart: true,
      watch: false,
      max_restarts: 10,
      restart_delay: 1000,

      // Memory limit per instance (restart if exceeded)
      max_memory_restart: '500M',

      // Environment variables
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },

      // Logging
      log_file: '/home/abolila/.pm2/logs/abolila-combined.log',
      out_file: '/home/abolila/.pm2/logs/abolila-out.log',
      error_file: '/home/abolila/.pm2/logs/abolila-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      // Log rotation
      log_type: 'json',

      // Graceful shutdown
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,

      // Health check endpoint
      // PM2 Plus feature (optional)
      // health_check: {
      //   endpoint: '/api/health',
      //   interval: 30000,
      //   timeout: 5000,
      // },

      // Source map support (for better error traces)
      source_map_support: true,

      // Node.js arguments
      node_args: [
        '--max-old-space-size=512',
      ],
    },
  ],

  // Deployment configuration (optional)
  // Use: pm2 deploy ecosystem.config.js production
  deploy: {
    production: {
      // SSH user
      user: 'abolila',

      // Server(s) to deploy to
      host: ['YOUR_SERVER_IP'],

      // Git reference to deploy
      ref: 'origin/main',

      // Git repository
      repo: 'git@github.com:Abolila/estore-clothes-abolila-test.git',

      // Deployment directory on server
      path: '/var/www/abolila-store',

      // SSH options
      ssh_options: ['StrictHostKeyChecking=no'],

      // Pre-deployment commands (local)
      'pre-deploy-local': '',

      // Post-deployment commands (remote)
      'post-deploy': [
        'pnpm install --frozen-lockfile',
        'pnpm build',
        'npx prisma migrate deploy',
        'pm2 reload ecosystem.config.js --env production',
      ].join(' && '),

      // Pre-setup commands (first time only)
      'pre-setup': '',
    },
  },
};
