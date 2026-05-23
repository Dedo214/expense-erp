#!/bin/bash
# ============================================================
# ERP Expense Management System - Production Setup Helper
# ============================================================
# Run this once when deploying to a new server or PaaS.
# It generates secure secrets and prepares the environment.
# ============================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${CYAN}[INFO]${NC} $1"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }

if [ ! -f "backend/.env.production" ]; then
  log_info "Creating backend/.env.production with secure defaults..."
  cat > backend/.env.production << 'ENVEOF'
NODE_ENV=production
PORT=5000
HOST=0.0.0.0
DB_TYPE=postgresql
DB_HOST=localhost
DB_PORT=5432
DB_NAME=expense_erp
DB_USER=erp_user
DB_PASSWORD=change_me
DB_SSL=true
JWT_SECRET=change_me
JWT_REFRESH_SECRET=change_me
ENCRYPTION_KEY=change_me
JWT_EXPIRES_IN=8h
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=https://your-frontend-domain.com
LOG_LEVEL=warn
ENVEOF
fi

log_info "Generating secure secrets..."

if grep -q "change_me" backend/.env.production; then
  JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  JWT_REFRESH=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
  ENC_KEY=$(node -e "console.log(require('crypto').randomBytes(16).toString('hex'))")
  DB_PASS=$(node -e "console.log(require('crypto').randomBytes(12).toString('base64').replace(/[^a-zA-Z0-9]/g,''))")

  if [[ "$OSTYPE" == "darwin"* ]]; then
    sed -i '' "s/JWT_SECRET=change_me/JWT_SECRET=$JWT_SECRET/" backend/.env.production
    sed -i '' "s/JWT_REFRESH_SECRET=change_me/JWT_REFRESH_SECRET=$JWT_REFRESH/" backend/.env.production
    sed -i '' "s/ENCRYPTION_KEY=change_me/ENCRYPTION_KEY=$ENC_KEY/" backend/.env.production
    sed -i '' "s/DB_PASSWORD=change_me/DB_PASSWORD=$DB_PASS/" backend/.env.production
  else
    sed -i "s/JWT_SECRET=change_me/JWT_SECRET=$JWT_SECRET/" backend/.env.production
    sed -i "s/JWT_REFRESH_SECRET=change_me/JWT_REFRESH_SECRET=$JWT_REFRESH/" backend/.env.production
    sed -i "s/ENCRYPTION_KEY=change_me/ENCRYPTION_KEY=$ENC_KEY/" backend/.env.production
    sed -i "s/DB_PASSWORD=change_me/DB_PASSWORD=$DB_PASS/" backend/.env.production
  fi

  log_ok "Secure secrets generated and saved to backend/.env.production"
  log_warn "IMPORTANT: Keep this file secret! Never commit it to git."
else
  log_ok "Secrets already configured"
fi

log_info ""
log_info "═══════════════════════════════════════════════════"
log_ok "Setup complete!"
log_info ""
log_info "Next steps:"
log_info "  1. Update CORS_ORIGIN in backend/.env.production"
log_info "  2. Set up PostgreSQL database with the credentials above"
log_info "  3. Run: cd backend && npm ci --omit=dev && node src/server.js"
log_info ""
log_info "For Docker deployment:"
log_info "  docker-compose up -d"
log_info "═══════════════════════════════════════════════════"
