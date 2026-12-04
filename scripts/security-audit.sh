
#!/usr/bin/env bash

# ==========================================
# TETRADKA — SECURITY AUDIT
# Static project / dependency / build checks
# ==========================================

set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

REPORT="security-audit-report.txt"
FAILED=0
WARNINGS=0

: > "$REPORT"

log() {
    echo "$1" | tee -a "$REPORT"
}

section() {
    log ""
    log "=========================================="
    log " $1"
    log "=========================================="
}

pass() {
    log "[PASS] $1"
}

warn() {
    log "[WARN] $1"
    ((WARNINGS+=1))
}

fail() {
    log "[FAIL] $1"
    ((FAILED+=1))
}

run_check() {
    local name="$1"
    shift

    log ""
    log "Running: $name"

    if "$@" >> "$REPORT" 2>&1; then
        pass "$name"
    else
        fail "$name"
    fi
}

log "TETRADKA SECURITY AUDIT"
log "Date: $(date)"
log "Project: $ROOT_DIR"

# ------------------------------------------
# 1. Project files
# ------------------------------------------

section "PROJECT STRUCTURE"

for file in package.json pnpm-lock.yaml \
    next.config.ts .gitignore .env.example \
    prisma/schema.prisma prisma7.config.ts; do

    if [[ -f "$file" ]]; then
        pass "$file exists"
    else
        warn "$file missing"
    fi
done

# ------------------------------------------
# 2. Environment checks
# ------------------------------------------

section "ENVIRONMENT SECURITY"

if [[ -f ".env" ]]; then
    pass ".env exists (contents not displayed)"
else
    warn ".env missing"
fi

if grep -Eq '^\s*\.env\*' .gitignore 2>/dev/null; then
    pass ".env files are ignored"
else
    fail ".env* missing from .gitignore"
fi

if grep -Fq '!.env.example' .gitignore 2>/dev/null; then
    pass ".env.example is explicitly allowed"
else
    warn ".env.example exception not found in .gitignore"
fi

if grep -RIlE \
    --exclude-dir=node_modules \
    --exclude-dir=.next \
    --exclude-dir=.git \
    --exclude-dir=generated \
    --exclude='.env*' \
    --exclude='pnpm-lock.yaml' \
    --exclude='package-lock.json' \
    'dangerouslySetInnerHTML|eval\(|new Function\(' \
    app components lib prisma 2>/dev/null; then
    warn "Potentially dangerous code patterns found (review filenames above)"
else
    pass "No common dangerous code patterns detected"
fi

if grep -Fq '"packageManager": "pnpm@' package.json 2>/dev/null; then
    pass "packageManager pins pnpm"
else
    warn "packageManager pnpm pin missing from package.json"
fi

# ------------------------------------------
# 3. Dependencies
# ------------------------------------------

section "DEPENDENCY AUDIT"

run_check "pnpm audit" pnpm audit

# ------------------------------------------
# 4. Static analysis
# ------------------------------------------

section "CODE QUALITY"

run_check "ESLint" pnpm lint
run_check "TypeScript" pnpm exec tsc --noEmit
run_check "Unit tests" pnpm test

# ------------------------------------------
# 5. API security indicators
# ------------------------------------------

section "API SECURITY REVIEW"

API_DIR="app/api"

if [[ -d "$API_DIR" ]]; then

    if grep -Rql 'isAdminRequest\|requireAdmin\|getSession\|getCurrentUser' \
        "$API_DIR" 2>/dev/null; then
        pass "Authentication-related checks found in API"
    else
        warn "No recognized authentication checks found"
    fi

    if grep -Rql 'verifyRequestOrigin' \
        "$API_DIR" 2>/dev/null; then
        pass "Request origin checks found"
    else
        warn "No request origin checks found"
    fi

    if grep -Rql 'readJsonObject\|request.json' \
        "$API_DIR" 2>/dev/null; then
        pass "Request body parsing found"
    else
        warn "No recognized request parsing found"
    fi

    if grep -Rql 'try {' "$API_DIR" 2>/dev/null; then
        pass "Error handling blocks found"
    else
        warn "No try/catch blocks found in API"
    fi

else
    warn "API directory not found"
fi

# ------------------------------------------
# 6. Authentication configuration
# ------------------------------------------

section "AUTHENTICATION CONFIGURATION"

if [[ -f "lib/auth-options.ts" ]]; then

    for pattern in \
        "disableSignUp" \
        "minPasswordLength" \
        "rateLimit" \
        "trustedOrigins" \
        "session"; do

        if grep -Fq "$pattern" lib/auth-options.ts; then
            pass "Auth configuration: $pattern"
        else
            warn "Auth configuration missing: $pattern"
        fi
    done

else
    warn "lib/auth-options.ts not found"
fi

# ------------------------------------------
# 7. Security headers
# ------------------------------------------

section "HTTP SECURITY HEADERS"

if [[ -f "next.config.ts" ]]; then

    for header in \
        "X-Content-Type-Options" \
        "X-Frame-Options" \
        "Referrer-Policy" \
        "Content-Security-Policy" \
        "Permissions-Policy"; do

        if grep -Fq "$header" next.config.ts; then
            pass "$header configured"
        else
            warn "$header not found"
        fi
    done

else
    warn "next.config.ts missing"
fi

# ------------------------------------------
# 8. Production build
# ------------------------------------------

section "PRODUCTION BUILD"

run_check "Next.js production build" pnpm build

# ------------------------------------------
# 9. Final report
# ------------------------------------------

section "FINAL RESULTS"

log "Failed checks: $FAILED"
log "Warnings: $WARNINGS"

if [[ "$FAILED" -eq 0 && "$WARNINGS" -eq 0 ]]; then
    log "RESULT: ALL AUTOMATED CHECKS PASSED"
elif [[ "$FAILED" -eq 0 ]]; then
    log "RESULT: PASSED WITH WARNINGS"
else
    log "RESULT: REVIEW REQUIRED"
fi

log ""
log "Full report saved to: $REPORT"

exit "$FAILED"
