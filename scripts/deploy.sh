#!/bin/bash
# ============================================================
# ERP Expense Management System - Production Deployment Script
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
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

check_command() {
  if ! command -v "$1" &> /dev/null; then
    log_error "$1 is not installed. Please install it first."
    exit 1
  fi
}

print_header() {
  echo ""
  echo "╔═══════════════════════════════════════════════╗"
  echo "║     ERP Expense Management System             ║"
  echo "║     Production Deployment Script              ║"
  echo "╚═══════════════════════════════════════════════╝"
  echo ""
}

print_header
log_info "Checking prerequisites..."
check_command node
check_command npm

NODE_VER=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VER" -lt 22 ]; then
  log_warn "Node.js 22+ recommended (current: $(node -v)). The app uses node:sqlite."
fi

log_ok "Prerequisites satisfied"

# ── Backend ──────────────────────────────────────────
log_info "Building backend..."
cd "$(dirname "$0")/../backend"
npm ci --omit=dev --ignore-scripts
log_ok "Backend dependencies installed"

# ── Frontend ─────────────────────────────────────────
log_info "Building frontend..."
cd "$(dirname "$0")/../frontend"
npm ci
npm run build
log_ok "Frontend built successfully (output: frontend/dist/)"

# ── Database ─────────────────────────────────────────
if [ "${DB_TYPE:-sqlite}" = "sqlite" ]; then
  cd "$(dirname "$0")/../backend"
  log_info "Initializing SQLite database..."
  node src/config/init.js
  log_ok "Database initialized"
else
  log_info "PostgreSQL mode — ensure your database is running and migrate schema manually"
fi

log_info ""
log_info "═══════════════════════════════════════════════════"
log_ok "Build complete!"
log_info ""
log_info "To start the backend server:"
log_info "  cd backend && NODE_ENV=production node src/server.js"
log_info ""
log_info "To serve the frontend:"
log_info "  Use nginx, serve the frontend/dist/ directory"
log_info "  See nginx.conf for a complete configuration"
log_info ""
log_info "Or deploy with Docker:"
log_info "  docker-compose up -d"
log_info "═══════════════════════════════════════════════════"
